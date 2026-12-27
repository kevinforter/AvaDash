"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ChevronUp, FileText, Snowflake, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setNavDirection } from "@/lib/navDirection";
import { getLastSectionPath } from "@/lib/lastSection";
import { fetchAccidents, fetchUnlockState } from "@/lib/accidents";
import { onlySwitzerland } from "@/lib/regions";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UnlockButton } from "@/components/dashboard/UnlockButton";
import { isoDate } from "@/lib/liveConditions";
import { isCanton, placeKey, placeNames, regionCodes } from "@/lib/regions";
import dynamic from "next/dynamic";
const Map = dynamic(() => import("@/components/dashboard/mapLeaflet"), { ssr: false });
import BeeswarmChart from "@/components/dashboard/beeswarm";
import BarChart from "@/components/dashboard/barChart";
import TreeMapChart, {
  type PlaceView,
} from "@/components/dashboard/treeMapChart";
import StackedBarChart from "@/components/dashboard/stackedBarChart";
import DonutChart from "@/components/dashboard/donutChart";
import {
  ALL_COUNTRIES,
  DEFAULT_FILTERS,
  type MapFilters,
} from "@/components/dashboard/mapFilterPanel";

function MouseFollowTooltip({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  return (
    <div
      onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}
      onMouseLeave={() => setPos(null)}
    >
      {children}
      {pos &&
        typeof document !== "undefined" &&
        createPortal(
          <span
            aria-hidden
            className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded bg-black px-2 py-1 text-xs font-medium text-white"
            style={{ left: pos.x + 28, top: pos.y }}
          >
            {label}
          </span>,
          document.body,
        )}
    </div>
  );
}

// New snow in the 3 days before the accident (Open-Meteo), in cm
const NEW_SNOW_BINS = [
  { label: "0–10", max: 10 },
  { label: "10–30", max: 30 },
  { label: "30–50", max: 50 },
  { label: "50–80", max: 80 },
  { label: "80+", max: Infinity },
];

function newSnowSeries(rows: any[]) {
  const counts = NEW_SNOW_BINS.map(() => 0);
  let withWeather = 0;
  for (const r of rows) {
    const v = parseFloat(r["weather.snowfall.3d.cm"] ?? "");
    if (isNaN(v)) continue;
    withWeather++;
    counts[NEW_SNOW_BINS.findIndex((b) => v < b.max)]++;
  }
  return {
    series: NEW_SNOW_BINS.map((b, i) => ({ category: b.label, value: counts[i] })),
    withWeather,
  };
}

function filterData(rows: any[], f: MapFilters) {
  const places = new Set(f.municipalities.map(placeKey));
  return rows.filter((r) => {
    if (f.countries.length && !f.countries.includes(r.country)) return false;
    if (f.cantons.length && !regionCodes(r).some((c) => f.cantons.includes(c)))
      return false;
    if (places.size && !placeNames(r).some((p) => places.has(placeKey(p))))
      return false;
    if (
      f.activities.length &&
      !f.activities.some((a) => r.activity?.includes(a))
    )
      return false;
    if (f.dangerLevels.length) {
      const dl = parseInt(r["forecasted.dangerlevel.rating1"] || "0", 10);
      if (!f.dangerLevels.includes(dl)) return false;
    }
    // Compare calendar days as YYYY-MM-DD: "2020-01-15" parsed as a Date is
    // midnight UTC, which is after midnight of the picked (local) day, so a
    // Date comparison dropped the To day itself (and a single day entirely)
    if (f.dateFrom || f.dateTo) {
      const day = typeof r.date === "string" ? r.date.slice(0, 10) : "";
      if (!day) return false;
      if (f.dateFrom && day < isoDate(f.dateFrom)) return false;
      if (f.dateTo && day > isoDate(f.dateTo)) return false;
    }
    return true;
  });
}

/**
 * First year of each selected country other than Switzerland, for the marks in
 * the accident timeline. Taken from the loaded rows, as the start differs
 * between the open and the unlocked data. Uses the unfiltered rows: a filter by
 * activity or date must not move the start.
 */
function countryStartYears(rows: Record<string, string>[], countries: string[]) {
  return ALL_COUNTRIES.flatMap(({ code, label }) => {
    if (code === "CH" || (countries.length && !countries.includes(code))) return [];
    let year = Infinity;
    for (const r of rows) {
      if (r.country !== code) continue;
      const y = parseInt(r.date, 10);
      if (y < year) year = y;
    }
    return year === Infinity ? [] : [{ label, year }];
  });
}

export default function Dashboard() {
  const router = useRouter();

  const [treeMapView, setTreeMapView] = useState<PlaceView>("municipality");
  const [barView, setBarView] = useState<"activity" | "newSnow">("activity");
  const [filters, setFilters] = useState<MapFilters>(DEFAULT_FILTERS);
  const [rawData, setRawData] = useState<any[]>([]);

  // Openly licensed data by default; everything once this browser is unlocked
  // (OTP to a registered address, see components/dashboard/UnlockButton.tsx)
  const [unlock, setUnlock] = useState<{ unlocked: boolean; email: string | null }>({
    unlocked: false,
    email: null,
  });
  useEffect(() => {
    fetchUnlockState().then(setUnlock);
  }, []);
  // Unlocking is about seeing the other countries: show all of them then,
  // and go back to Switzerland when locked again
  useEffect(() => {
    setFilters((f) =>
      unlock.unlocked
        ? { ...f, countries: ["CH", "AT", "FR"] }
        : {
            ...f,
            countries: ["CH"],
            cantons: f.cantons.filter(isCanton),
            municipalities: [],
          },
    );
  }, [unlock.unlocked]);
  useEffect(() => {
    fetchAccidents({ scope: unlock.unlocked ? "all" : "public" })
      .then(setRawData)
      .catch((err) => {
        console.error(err);
        if (unlock.unlocked) setUnlock({ unlocked: false, email: null });
      });
  }, [unlock.unlocked]);

  const filteredData = React.useMemo(() => {
    return filterData(rawData, filters);
  }, [rawData, filters]);

  // While the map timeline runs, the charts show only the accidents up to
  // its current month; the map itself gets all filtered data and handles the
  // timeline on its own
  const [timelineEnd, setTimelineEnd] = useState<number | null>(null);
  const chartData = React.useMemo(() => {
    if (timelineEnd === null) return filteredData;
    return filteredData.filter((r) => {
      const t = r.date ? Date.parse(r.date) : NaN;
      return t < timelineEnd;
    });
  }, [filteredData, timelineEnd]);

  const countryStarts = React.useMemo(
    () => countryStartYears(rawData, filters.countries),
    [rawData, filters.countries],
  );

  const newSnow = React.useMemo(() => newSnowSeries(chartData), [chartData]);

  const stats = React.useMemo(() => {
    let caught = 0;
    let buried = 0;
    let dead = 0;

    chartData.forEach((row) => {
      caught += parseInt(row["number.caught"] || "0", 10) || 0;
      buried += parseInt(row["number.fully.buried"] || "0", 10) || 0;
      dead += parseInt(row["number.dead"] || "0", 10) || 0;
    });

    return {
      totalCaught: caught,
      totalBuried: buried,
      totalDead: dead,
      buriedPercentage: caught > 0 ? (buried / caught) * 100 : 0,
      deadPercentage: caught > 0 ? (dead / caught) * 100 : 0,
    };
  }, [chartData]);

  return (
    <div className="relative bg-gray-50 dark:bg-gray-900 py-6 px-6 md:h-screen md:w-screen md:overflow-hidden md:py-6 md:px-44">
      {/* Home button – vertically centered on the left edge */}
      <div className="absolute left-4 top-1/2 -translate-y-1/2 z-10 -rotate-90">
        <MouseFollowTooltip label="Home">
          <button
            type="button"
            aria-label="Go to home"
            onClick={() => {
              setNavDirection("back");
              router.push(getLastSectionPath());
            }}
            className="group relative flex w-36 aspect-[476/236] text-sm font-medium text-white"
          >
            <span
              aria-hidden
              className="absolute inset-0 bg-[url('/merged-shape_black.svg')] bg-contain bg-center bg-no-repeat"
            />
            <span className="relative flex h-full w-full">
              <span className="flex flex-[4] translate-x-2 items-center justify-center transition-colors group-hover:text-black">
                Home
              </span>
              <span className="flex flex-[3] -translate-x-1 items-center justify-center transition-colors group-hover:text-black">
                <ChevronUp className="h-4 w-4" />
              </span>
            </span>
          </button>
        </MouseFollowTooltip>
      </div>

      {/* Report button – vertically centered on the right edge */}
      <div className="absolute right-4 top-1/2 -translate-y-1/2 z-10 rotate-90">
        <MouseFollowTooltip label="Report">
          <button
            type="button"
            aria-label="Open report"
            onClick={() => router.push("/report")}
            className="group relative flex w-36 aspect-[476/236] text-sm font-medium text-white"
          >
            <span
              aria-hidden
              className="absolute inset-0 bg-[url('/merged-shape_black.svg')] bg-contain bg-center bg-no-repeat"
            />
            <span className="relative flex h-full w-full">
              <span className="flex flex-[4] translate-x-2 items-center justify-center transition-colors group-hover:text-black">
                Report
              </span>
              <span className="flex flex-[3] -translate-x-1 items-center justify-center transition-colors group-hover:text-black">
                <FileText className="h-4 w-4" />
              </span>
            </span>
          </button>
        </MouseFollowTooltip>
      </div>
      {/* Full width: md:px-44 (176px) leaves the same gap between dashboard and
          the Home/Report buttons as between the buttons and the window edge:
          the rotated 144×71px buttons sit 52px from the edge, 52 + 71 + 52 ≈ 176 */}
      <div className="h-full w-full flex flex-col">
        {/* Bento grid: 6 cols × 5 rows
              col 1-2 → left panel (cell 1)
              col 3-6 → right section (4 equal cols split into 2+2 for cells 7 & 8) */}
        <div className="grid grid-cols-12 grid-rows-[1fr_80px_0.02fr_5.5fr_3fr] gap-4 flex-1 min-h-0">
          {/* Cell 1 – left tall panel (cols 1-6, rows 1-4) — 50% width */}
          {/* isolate: contains Leaflet's internal pane z-indexes (up to 700) so they can't
              stack above page-level elements like the Home/Report buttons */}
          <div className="relative col-span-6 row-span-4 isolate">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <Map
                filters={filters}
                onFiltersChange={setFilters}
                data={filteredData}
                allData={rawData}
                onTimelineEndChange={setTimelineEnd}
                extraControls={
                  <UnlockButton
                    unlocked={unlock.unlocked}
                    email={unlock.email}
                    onChange={(unlocked) =>
                      unlocked
                        ? fetchUnlockState().then(setUnlock)
                        : setUnlock({ unlocked: false, email: null })
                    }
                  />
                }
              />
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 3 – Total caught people (cols 7-8, row 1) */}
          <div className="relative col-span-2 col-start-7 row-start-1">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <p className="shrink-0 px-3 pt-3 text-lg font-medium tracking-tight text-gray-950 dark:text-white sm:px-4 sm:pt-2">
                Total caught people
              </p>
              <div className="flex flex-1 items-center justify-center pb-3">
                <span className="text-4xl font-bold tracking-tight text-gray-950 dark:text-white">
                  {rawData.length > 0
                    ? stats.totalCaught
                        .toString()
                        .replace(/\B(?=(\d{3})+(?!\d))/g, "'")
                    : "..."}
                </span>
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 4 – Buried % (cols 9-10, row 1) */}
          <div className="relative col-span-2 col-start-9 row-start-1">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <div className="px-3 pt-3 sm:px-4 sm:pt-2">
                <p className="text-lg font-medium tracking-tight text-gray-950 dark:text-white">
                  Buried %
                </p>
              </div>
              <div className="flex flex-1 items-center justify-center w-full pb-4">
                <DonutChart
                  percentage={stats.buriedPercentage}
                  color="#3a7aad"
                />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 5 – Deaths % (cols 11-12, row 1) */}
          <div className="relative col-span-2 col-start-11 row-start-1">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <div className="px-3 pt-3 sm:px-4 sm:pt-2">
                <p className="text-lg font-medium tracking-tight text-gray-950 dark:text-white">
                  Deaths %
                </p>
              </div>
              <div className="flex flex-1 items-center justify-center w-full pb-4">
                <DonutChart percentage={stats.deadPercentage} color="#4a8fb5" />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 6 – Danger level distribution (cols 7-12, row 2) */}
          <div className="relative col-span-6 col-start-7 row-start-2 min-h-0">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col rounded-[calc(var(--radius-lg)+1px)]">
              {/* Title row — takes its natural height, pushes chart below */}
              <p className="shrink-0 px-3 pt-2 text-sm font-medium tracking-tight text-gray-950 dark:text-white sm:px-4 sm:pt-3">
                Danger level distribution
              </p>
              {/* overflow-visible lets tooltip float above the bar without clipping */}
              <div className="flex flex-1 items-center overflow-visible w-full px-3">
                <StackedBarChart data={chartData} />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 7 – Vertical Bar Chart (cols 7-9, rows 3-4) – equal width with cell 8 */}
          <div className="relative col-span-3 col-start-7 row-span-2 row-start-3">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <div className="flex justify-between items-start px-2 pt-2 pb-3 sm:px-4 sm:pt-4 sm:pb-0 z-10 w-full relative">
                <div className="pointer-events-none">
                  <p className="text-lg font-medium tracking-tight text-gray-950 dark:text-white">
                    {barView === "activity"
                      ? "Accidents by activity"
                      : "New snow 3 days before"}
                  </p>
                  {barView === "newSnow" && (
                    <p className="text-[10px] text-gray-500 dark:text-gray-400">
                      Accidents by new snow (cm) ·{" "}
                      {newSnow.withWeather.toLocaleString("en-GB")} with weather
                      · Source: Open-Meteo (ERA5)
                    </p>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-sm shrink-0 -mt-1 -mr-1"
                  onClick={() =>
                    setBarView((v) => (v === "activity" ? "newSnow" : "activity"))
                  }
                  title={
                    barView === "activity"
                      ? "Switch to new snow before accident"
                      : "Switch to activity"
                  }
                  disabled={barView === "activity" && newSnow.withWeather === 0}
                >
                  {barView === "activity" ? (
                    <Snowflake className="h-4 w-4 text-gray-500" />
                  ) : (
                    <Users className="h-4 w-4 text-gray-500" />
                  )}
                </Button>
              </div>
              <div className="relative w-full grow flex items-center justify-center">
                <BarChart
                  data={chartData}
                  series={barView === "newSnow" ? newSnow.series : undefined}
                />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 8 – Accidents by municipality, region/canton or country (cols 10-12, rows 3-4) – equal width with cell 7 */}
          <div className="relative col-span-3 col-start-10 row-span-2 row-start-3">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(var(--radius-lg)+1px)]">
              <div className="flex flex-wrap items-center gap-x-1.5 px-2 pt-2 pb-3 sm:px-4 sm:pt-4 sm:pb-0 z-10 w-full relative text-lg font-medium tracking-tight text-gray-950 dark:text-white">
                <span className="pointer-events-none">Accidents by</span>
                <Select
                  value={treeMapView}
                  onValueChange={(v) => setTreeMapView(v as PlaceView)}
                >
                  <SelectTrigger
                    aria-label="Group accidents by"
                    className="-ml-1 -mr-3 gap-0.5 border-0 px-1 py-0 text-lg font-medium shadow-none focus-visible:ring-2 hover:bg-accent data-[size=default]:h-7 dark:bg-transparent"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent position="popper">
                    <SelectItem value="municipality">municipality</SelectItem>
                    <SelectItem value="region">
                      {onlySwitzerland(filters.countries)
                        ? "cantons"
                        : "regions / cantons"}
                    </SelectItem>
                    <SelectItem value="country">country</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="relative w-full grow flex items-center justify-center p-2">
                <TreeMapChart viewType={treeMapView} data={chartData} />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>

          {/* Cell 2 – Timeline of accidents (cols 1-12, row 5) */}
          <div className="relative col-span-12 row-start-5">
            <div className="absolute inset-px rounded-lg bg-white dark:bg-gray-800" />
            <div className="relative flex h-full flex-col overflow-visible rounded-[calc(var(--radius-lg)+1px)]">
              <div className="px-2 pt-4 sm:px-4">
                <div className="flex flex-row items-center justify-between">
                  <div className="flex flex-col space-y-1">
                    <p className="text-lg font-medium tracking-tight text-gray-950 dark:text-white">
                      Timeline of accidents
                    </p>
                  </div>

                  {/* Beeswarm Chart Legend */}
                  <div className="flex items-center gap-4 text-[10px] text-gray-500 dark:text-gray-400">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: "#F43F5E" }}
                      />
                      <span>High Mortality (≥75%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: "#F7AC36" }}
                      />
                      <span>Med Mortality (≥50%)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: "#7AAACE" }}
                      />
                      <span>Low Mortality (&lt;50%)</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex-1 min-h-0 px-4">
                <BeeswarmChart data={chartData} countryStarts={countryStarts} />
              </div>
            </div>
            <div className="pointer-events-none absolute inset-px rounded-lg shadow-sm outline outline-black/5 dark:outline-white/15" />
          </div>
        </div>
      </div>
    </div>
  );
}
