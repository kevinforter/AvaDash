"use client";

import * as React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MaptilerLayer } from "@maptiler/leaflet-maptilersdk";
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudHail,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudRainWind,
  CloudSnow,
  CloudSun,
  Flame,
  History,
  Moon,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Snowflake,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  LIVE_BOUNDS,
  loadCloudFrames,
  loadSnowMap,
  type CloudFrame,
  type SnowMap,
  type SnowMapKind,
} from "@/components/dashboard/liveOverlays";
import {
  fetchLiveConditions,
  WEATHER_LABEL,
  weatherKind,
  type LiveConditions,
  type SnowStation,
  type WeatherKind,
  type WeatherPoint,
} from "@/lib/liveConditions";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@/components/ui/drawer";
import { useMediaQuery } from "@/hooks/use-media-query";
import {
  MapFilterPanel,
  type MapFilters,
} from "@/components/dashboard/mapFilterPanel";

const DANGER_COLORS = [
  "#9ca3af",
  "#C8E8A9",
  "#FEFF91",
  "#FDE091",
  "#FC7F90",
  "#66001a",
];

function buildFeatures(rawData: any[]): GeoJSON.Feature[] {
  const out: GeoJSON.Feature[] = [];
  for (const r of rawData) {
    const lat = parseFloat(r["start.zone.coordinates.latitude"] || "");
    const lng = parseFloat(r["start.zone.coordinates.longitude"] || "");
    if (isNaN(lat) || isNaN(lng) || lng === 0 || lat === 0) continue;
    out.push({
      type: "Feature",
      geometry: { type: "Point", coordinates: [lng, lat] },
      properties: {
        time: r["date"] ? Date.parse(r["date"]) : NaN,
        dangerLevel:
          parseInt(r["forecasted.dangerlevel.rating1"] || "0", 10) || 0,
        date: r["date"] || "Unknown date",
        canton: r["canton"] || "",
        municipality: r["municipality"] || "Unknown location",
        activity: r["activity"] || "",
        newSnow3d: r["weather.snowfall.3d.cm"] || "",
        newSnowD0: r["weather.snowfall.d0.cm"] || "",
        warming: r["weather.warming.c"] || "",
        gust: r["weather.wind.gust.max.kmh"] || "",
      },
    });
  }
  return out;
}

function buildPopupHtml(props: {
  date: string;
  dangerLevel: number | string;
  municipality: string;
  canton: string;
  activity: string;
  newSnow3d?: string;
  newSnowD0?: string;
  warming?: string;
  gust?: string;
}): string {
  const dangerLevel =
    typeof props.dangerLevel === "number"
      ? props.dangerLevel
      : parseInt(props.dangerLevel || "0", 10);
  const badgeColor = DANGER_COLORS[dangerLevel] || "#6b7280";
  const dangerBadgeText =
    dangerLevel === 0 ? "NONE" : `DANGER LEVEL ${dangerLevel}`;

  return `
    <div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
      <span class="truncate">${props.date}</span>
      <span class="px-2 py-0.5 rounded border border-gray-600/50 text-[10px] font-medium whitespace-nowrap" style="color: ${badgeColor}; background: rgba(255,255,255,0.05);">${dangerBadgeText}</span>
    </div>
    <div class="flex items-center justify-between gap-6 mb-1">
      <span class="text-gray-400">Location:</span>
      <strong class="text-gray-100">${props.municipality}${props.canton ? `, ${props.canton}` : ""}</strong>
    </div>
    ${
      props.activity && props.activity !== "Unknown"
        ? `
    <div class="flex items-center justify-between gap-6">
      <span class="text-gray-400">Activity:</span>
      <strong class="text-gray-100">${props.activity}</strong>
    </div>
    `
        : ""
    }
    ${props.newSnow3d ? buildWeatherHtml(props) : ""}
  `;
}

function weatherRow(label: string, value: string): string {
  return `
    <div class="flex items-center justify-between gap-6">
      <span class="text-gray-400">${label}</span>
      <strong class="text-gray-100">${value}</strong>
    </div>`;
}

/** Weather before the accident (Open-Meteo reanalysis), shown below the location. */
function buildWeatherHtml(p: {
  newSnow3d?: string;
  newSnowD0?: string;
  warming?: string;
  gust?: string;
}): string {
  const num = (v?: string) => (v ? parseFloat(v) : NaN);
  const warming = num(p.warming);
  const rows = [
    weatherRow("New snow 3 days before:", `${Math.round(num(p.newSnow3d))} cm`),
  ];
  if (!isNaN(num(p.newSnowD0)))
    rows.push(weatherRow("New snow on the day:", `${Math.round(num(p.newSnowD0))} cm`));
  if (!isNaN(warming))
    rows.push(
      weatherRow(
        "Temp. vs. 3 days before:",
        `${warming > 0 ? "+" : ""}${warming.toFixed(1)} °C`,
      ),
    );
  if (!isNaN(num(p.gust)))
    rows.push(weatherRow("Max. gust:", `${Math.round(num(p.gust))} km/h`));
  return `
    <div class="mt-2 border-t border-gray-600/50 pt-2">
      ${rows.join("")}
      <div class="mt-1 text-[10px] text-gray-500">Weather: Open-Meteo (ERA5)</div>
    </div>`;
}

// ─── Map view ─────────────────────────────────────────────────────────────────

const INITIAL_CENTER: L.LatLngTuple = [46.800663464, 8.222665776];
const INITIAL_ZOOM = 7.5;
/** Closest zoom when flying to a selected canton or municipality. */
const PLACE_MAX_ZOOM = 11;
const FLY_DURATION = 1.2;

// ─── Live conditions ──────────────────────────────────────────────────────────

const LIVE_REFRESH_MS = 30 * 60 * 1000;

const WEATHER_ICON: Record<WeatherKind, { day: LucideIcon; night: LucideIcon; color: string }> = {
  clear: { day: Sun, night: Moon, color: "#f59e0b" },
  partly: { day: CloudSun, night: CloudMoon, color: "#64748b" },
  cloudy: { day: Cloud, night: Cloud, color: "#64748b" },
  fog: { day: CloudFog, night: CloudFog, color: "#94a3b8" },
  drizzle: { day: CloudDrizzle, night: CloudDrizzle, color: "#3b82f6" },
  rain: { day: CloudRain, night: CloudRain, color: "#2563eb" },
  freezing: { day: CloudHail, night: CloudHail, color: "#0891b2" },
  snow: { day: Snowflake, night: Snowflake, color: "#0ea5e9" },
  showers: { day: CloudRainWind, night: CloudRainWind, color: "#2563eb" },
  snowShowers: { day: CloudSnow, night: CloudSnow, color: "#0ea5e9" },
  thunder: { day: CloudLightning, night: CloudLightning, color: "#7c3aed" },
};

const iconSvgCache = new globalThis.Map<string, string>();
function iconSvg(icon: LucideIcon, color: string): string {
  const key = `${icon.displayName}-${color}`;
  let svg = iconSvgCache.get(key);
  if (!svg) {
    svg = renderToStaticMarkup(createElement(icon, { size: 13, color, strokeWidth: 2.25 }));
    iconSvgCache.set(key, svg);
  }
  return svg;
}

function weatherDivIcon(w: WeatherPoint): L.DivIcon {
  const kind = weatherKind(w.weatherCode);
  const def = WEATHER_ICON[kind];
  const svg = iconSvg(w.isDay ? def.day : def.night, def.color);
  return L.divIcon({
    className: "",
    iconSize: [28, 36],
    iconAnchor: [14, 11],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;gap:1px;pointer-events:auto;cursor:default">
        <div style="display:flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:9999px;background:rgba(255,255,255,.92);box-shadow:0 1px 3px rgba(0,0,0,.25)">${svg}</div>
        <span style="font-size:10px;font-weight:600;line-height:1;color:#111827;background:rgba(255,255,255,.8);border-radius:4px;padding:1px 3px">${Math.round(w.temperature)}°</span>
      </div>`,
  });
}

function formatTime(iso: string, utc: boolean): string {
  const d = new Date(utc && !iso.endsWith("Z") ? `${iso}Z` : iso);
  return d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });
}

function buildSnowHtml(s: SnowStation): string {
  return `
    <div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
      <span class="truncate">${s.label} (${s.code})</span>
      <span class="text-[10px] font-medium text-gray-400">${Math.round(s.elevation)} m</span>
    </div>
    ${weatherRow("Snow depth:", `${s.hs} cm`)}
    ${s.hn1d != null ? weatherRow("New snow (1 day):", `${Math.round(s.hn1d)} cm`) : ""}
    ${s.ta != null ? weatherRow("Air temperature:", `${s.ta.toFixed(1)} °C`) : ""}
    <div class="mt-1 text-[10px] text-gray-500">SLF IMIS · ${formatTime(s.measuredAt, true)}</div>`;
}

function buildWeatherPointHtml(w: WeatherPoint): string {
  const kind = weatherKind(w.weatherCode);
  return `
    <div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
      <span class="truncate">${w.name}</span>
      <span class="text-[10px] font-medium text-gray-400">${WEATHER_LABEL[kind]}</span>
    </div>
    ${weatherRow("Temperature:", `${w.temperature.toFixed(1)} °C`)}
    ${w.snowfall > 0 ? weatherRow("Snowfall:", `${w.snowfall.toFixed(1)} cm/h`) : ""}
    ${w.precipitation > 0 ? weatherRow("Precipitation:", `${w.precipitation.toFixed(1)} mm/h`) : ""}
    ${weatherRow("Wind:", `${Math.round(w.windSpeed)} km/h`)}
    <div class="mt-1 text-[10px] text-gray-500">MeteoSwiss ICON-CH1 via Open-Meteo · ${w.time.slice(11, 16)}</div>`;
}

const SNOW_MAP_TITLE: Record<SnowMapKind, string> = {
  depth: "Snow depth",
  relative: "Relative to normal",
};

function LiveLegend({
  live,
  error,
  cloudTime,
  snowMap,
  snowKind,
  onSnowKind,
}: {
  live: LiveConditions | null;
  error: boolean;
  cloudTime: Date | null;
  snowMap: SnowMap | null;
  snowKind: SnowMapKind;
  onSnowKind: (k: SnowMapKind) => void;
}) {
  const steps = snowMap?.kind === snowKind ? snowMap.scale.steps : [];
  const unit = snowMap?.kind === snowKind ? snowMap.scale.unit : "";
  const clock = (d: Date) =>
    d.toLocaleString("de-CH", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });
  return (
    <div className="absolute bottom-3 left-3 z-[1001] w-[250px] rounded-md border border-black/10 bg-white/90 px-3 py-2 text-[10px] text-gray-600 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-gray-800/90 dark:text-gray-300">
      <div className="mb-1.5 flex rounded-md bg-black/5 p-0.5 dark:bg-white/10">
        {(["depth", "relative"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => onSnowKind(k)}
            aria-pressed={snowKind === k}
            className={`flex-1 whitespace-nowrap rounded px-1.5 py-0.5 font-medium transition-colors ${
              snowKind === k
                ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50"
                : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-50"
            }`}
          >
            {SNOW_MAP_TITLE[k]}
          </button>
        ))}
      </div>
      {steps.length > 0 ? (
        <>
          <div className="flex h-2 w-full overflow-hidden rounded-full">
            {steps.map((st) => (
              <span key={st.start} className="flex-1" style={{ background: st.color }} />
            ))}
          </div>
          <div className="mt-0.5 flex tabular-nums">
            {steps.map((st) => (
              <span key={st.start} className="flex-1">
                {st.start}
              </span>
            ))}
            <span>{unit}</span>
          </div>
        </>
      ) : (
        <div className="h-[22px]">Loading snow map…</div>
      )}
      <div className="mt-1.5 leading-tight">
        {snowMap?.validAt && <>Snow map {clock(snowMap.validAt)} · </>}
        {error
          ? "Live data unavailable."
          : live
            ? `${live.snow.length} SLF stations`
            : "Loading live data…"}
        {cloudTime && (
          <>
            <br />
            Clouds {cloudTime.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" })}{" "}
            (last 3 h)
          </>
        )}
        <br />
        Snow: SLF · Weather: MeteoSwiss via Open-Meteo · Clouds: © EUMETSAT
      </div>
    </div>
  );
}

// ─── Timeline helpers ─────────────────────────────────────────────────────────

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
});
/** Milliseconds per month step at 1× speed. */
const STEP_MS = 60;
const SPEEDS = [1, 2, 4, 8];
/** Accidents within this many months before the cursor are highlighted. */
const RECENT_MONTHS = 12;

const DOT_STYLE = { radius: 5, fillColor: "#355872", fillOpacity: 0.75 };
const RECENT_STYLE = { radius: 6, fillColor: "#e11d48", fillOpacity: 0.9 };
const PAST_STYLE = { radius: 4, fillColor: "#355872", fillOpacity: 0.35 };

/** First day of each month from the month of `fromTime` up to the current month. */
function buildMonths(fromTime: number): number[] {
  const start = new Date(fromTime);
  const now = new Date();
  const out: number[] = [];
  let y = start.getFullYear();
  let m = start.getMonth();
  while (y < now.getFullYear() || (y === now.getFullYear() && m <= now.getMonth())) {
    out.push(new Date(y, m, 1).getTime());
    m += 1;
    if (m === 12) {
      m = 0;
      y += 1;
    }
  }
  return out;
}

/** End (exclusive) of the month that starts at `monthStart`. */
function monthEnd(monthStart: number): number {
  const d = new Date(monthStart);
  return new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
}

function TimelineBar({
  months,
  cursor,
  onCursorChange,
  playing,
  onPlayingChange,
  speed,
  onSpeedChange,
  shownCount,
  onClose,
}: {
  months: number[];
  cursor: number;
  onCursorChange: (i: number) => void;
  playing: boolean;
  onPlayingChange: (p: boolean) => void;
  speed: number;
  onSpeedChange: (s: number) => void;
  shownCount: number;
  onClose: () => void;
}) {
  const atEnd = cursor >= months.length - 1;
  const trackRef = useRef<HTMLDivElement>(null);
  const progress = months.length > 1 ? cursor / (months.length - 1) : 1;

  // Click or drag on the bar to jump to a month
  const seek = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const { left, width } = el.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - left) / width));
    onCursorChange(Math.round(ratio * (months.length - 1)));
  };

  return (
    <div className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md border border-black/10 bg-white/90 pl-1 pr-1 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-gray-800/90">
      <Button
        size="icon-xs"
        variant="ghost"
        aria-label={playing ? "Pause timeline" : atEnd ? "Replay timeline" : "Play timeline"}
        title={playing ? "Pause" : atEnd ? "Replay" : "Play"}
        onClick={() => {
          if (playing) {
            onPlayingChange(false);
          } else {
            if (atEnd) onCursorChange(0);
            onPlayingChange(true);
          }
        }}
      >
        {playing ? <Pause /> : atEnd ? <RotateCcw /> : <Play />}
      </Button>

      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Timeline position"
        aria-valuemin={0}
        aria-valuemax={months.length - 1}
        aria-valuenow={cursor}
        aria-valuetext={MONTH_LABEL.format(months[cursor])}
        className="relative h-1.5 min-w-16 flex-1 cursor-pointer touch-none overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          onPlayingChange(false);
          seek(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) seek(e.clientX);
        }}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 12 : 1;
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            onPlayingChange(false);
            const next = cursor + (e.key === "ArrowRight" ? step : -step);
            onCursorChange(Math.min(months.length - 1, Math.max(0, next)));
          }
        }}
      >
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-[#355872]"
          style={{ width: `${progress * 100}%` }}
        />
      </div>

      <span className="whitespace-nowrap text-xs tabular-nums text-gray-900 dark:text-gray-50">
        <span className="font-semibold">{MONTH_LABEL.format(months[cursor])}</span>
        <span className="text-gray-500 dark:text-gray-400">
          {" "}
          · {shownCount.toLocaleString("en-GB")}
        </span>
      </span>

      <Button
        size="xs"
        variant="ghost"
        className="w-8 tabular-nums"
        title="Playback speed"
        onClick={() =>
          onSpeedChange(SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length])
        }
      >
        {speed}×
      </Button>
      <Button
        size="icon-xs"
        variant="ghost"
        aria-label="Close timeline"
        title="Close timeline"
        onClick={onClose}
      >
        <X />
      </Button>
    </div>
  );
}

// ─── Filter trigger (responsive dialog / drawer) ──────────────────────────────

function FilterTrigger({
  filters,
  onFiltersChange,
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
}) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const activeCount =
    filters.cantons.length +
    filters.municipalities.length +
    filters.activities.length +
    filters.dangerLevels.length +
    (filters.dateFrom ? 1 : 0) +
    (filters.dateTo ? 1 : 0);

  const trigger = (
    <Button
      size="sm"
      variant="secondary"
      className="shadow-md gap-1.5 backdrop-blur-sm bg-white/90 dark:bg-gray-800/90 border border-black/10 dark:border-white/10 hover:bg-white dark:hover:bg-gray-800"
    >
      <SlidersHorizontal className="size-3.5" />
      Filter
      {activeCount > 0 && (
        <span className="ml-0.5 flex size-4 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
          {activeCount}
        </span>
      )}
    </Button>
  );

  const content = (
    <MapFilterPanel
      filters={filters}
      onChange={onFiltersChange}
      className="px-1"
    />
  );

  if (isDesktop) {
    return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        {/* align="end": right edge of the panel lines up with the Filter button */}
        <PopoverContent
          align="end"
          sideOffset={8}
          collisionPadding={12}
          className="w-[480px] max-w-[calc(100vw-24px)] max-h-[calc(var(--radix-popover-content-available-height)-12px)] overflow-y-auto"
        >
          <PopoverHeader className="mb-4">
            <PopoverTitle className="text-lg font-semibold leading-none">
              Filter avalanches
            </PopoverTitle>
          </PopoverHeader>
          {content}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent className="max-h-[90svh]">
        <DrawerHeader className="text-left">
          <DrawerTitle>Filter avalanches</DrawerTitle>
        </DrawerHeader>
        <div className="overflow-y-auto px-4">{content}</div>
        <DrawerFooter className="pt-2">
          <DrawerClose asChild>
            <Button variant="outline">Close</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// ─── Map component ────────────────────────────────────────────────────────────

type ViewMode = "dots" | "heatmap";

export default function Map({
  filters,
  onFiltersChange,
  data: rawData = [],
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
  data?: any[];
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const mtLayerRef = useRef<any>(null);
  const sdkMapRef = useRef<any>(null);
  const dotLayerRef = useRef<L.LayerGroup | null>(null);
  const tooltipElRef = useRef<HTMLDivElement | null>(null);

  const markersRef = useRef<{ marker: L.CircleMarker; time: number }[]>([]);
  const liveLayerRef = useRef<L.LayerGroup | null>(null);

  // Live snow depth (SLF) and current weather (MeteoSwiss model)
  const [liveOn, setLiveOn] = useState(false);
  const [live, setLive] = useState<LiveConditions | null>(null);
  const [liveError, setLiveError] = useState(false);
  const [cloudFrames, setCloudFrames] = useState<CloudFrame[]>([]);
  const [snowKind, setSnowKind] = useState<SnowMapKind>("depth");
  const [snowMap, setSnowMap] = useState<SnowMap | null>(null);
  const snowOverlayRef = useRef<L.ImageOverlay | null>(null);
  const [cloudIndex, setCloudIndex] = useState(0);
  const cloudOverlaysRef = useRef<L.ImageOverlay[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>("dots");
  const [sdkReady, setSdkReady] = useState(false);

  // Timeline: steps month by month from the earliest accident to today
  const [timelineOn, setTimelineOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [speed, setSpeed] = useState(1);

  const features = useMemo(() => buildFeatures(rawData), [rawData]);
  const months = useMemo(() => {
    let min = Infinity;
    for (const f of features) {
      const t = (f.properties as { time: number }).time;
      if (t < min) min = t;
    }
    return Number.isFinite(min) ? buildMonths(min) : [];
  }, [features]);

  // Advance the timeline while playing
  useEffect(() => {
    if (!timelineOn || !playing) return;
    const id = window.setInterval(() => {
      setCursor((c) => {
        if (c >= months.length - 1) {
          setPlaying(false);
          return c;
        }
        return c + 1;
      });
    }, STEP_MS / speed);
    return () => window.clearInterval(id);
  }, [timelineOn, playing, speed, months.length]);

  // Visible window: everything up to the end of the cursor month
  const timeWindow = useMemo(() => {
    if (!timelineOn || months.length === 0) return null;
    const i = Math.min(cursor, months.length - 1);
    const end = monthEnd(months[i]);
    const recentStart = months[Math.max(0, i - RECENT_MONTHS + 1)];
    return { end, recentStart };
  }, [timelineOn, cursor, months]);

  const shownCount = useMemo(() => {
    if (!timeWindow) return features.length;
    return features.filter(
      (f) => (f.properties as { time: number }).time < timeWindow.end,
    ).length;
  }, [features, timeWindow]);

  // Initial map setup
  useEffect(() => {
    if (!mapContainerRef.current || leafletMapRef.current) return;

    let mounted = true;

    const lmap = L.map(mapContainerRef.current, {
      center: INITIAL_CENTER,
      zoom: INITIAL_ZOOM,
      zoomSnap: 0,
      zoomControl: false,
    });
    leafletMapRef.current = lmap;

    L.control.zoom({ position: "bottomright" }).addTo(lmap);

    // Custom tooltip div — inline dark styles, bypasses Leaflet's white popup CSS
    const tooltipEl = document.createElement("div");
    tooltipEl.style.cssText =
      "position:absolute;pointer-events:none;opacity:0;" +
      "background:#1e293b;color:#f1f5f9;border-radius:8px;" +
      "padding:10px 14px;font-size:12px;line-height:1.6;white-space:nowrap;" +
      "z-index:2000;backdrop-filter:blur(4px);" +
      "box-shadow:0 4px 6px -1px rgb(0 0 0/.1),0 2px 4px -2px rgb(0 0 0/.1);" +
      "transition:opacity .15s ease";
    outerRef.current!.appendChild(tooltipEl);
    tooltipElRef.current = tooltipEl;

    const dotLayer = L.layerGroup().addTo(lmap);

    // Snow and clouds sit between the base map (tilePane 200, also holds the
    // accident heatmap) and the accident dots (overlayPane 400); the weather
    // icons sit above the dots so they stay easy to see
    lmap.createPane("liveSnow").style.zIndex = "250";
    lmap.createPane("liveClouds").style.zIndex = "260";
    lmap.createPane("liveWeather").style.zIndex = "450";
    liveLayerRef.current = L.layerGroup().addTo(lmap);
    dotLayerRef.current = dotLayer;

    // Strip the leading "maps/" path component if present so the SDK receives a bare UUID
    const styleId = process.env.NEXT_PUBLIC_MAPTILE_STYLE ?? "";

    const mtLayer = new MaptilerLayer({
      apiKey: process.env.NEXT_PUBLIC_MAPTILE_TOKEN ?? "",
      style: styleId || undefined,
    });
    mtLayer.addTo(lmap);
    mtLayerRef.current = mtLayer;

    mtLayer.on("ready", () => {
      if (!mounted) return;

      const sdk = mtLayer.getMaptilerSDKMap() as any;
      sdkMapRef.current = sdk;

      sdk.addSource("avalanches", {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      });

      sdk.addLayer({
        id: "avalanche-heatmap",
        type: "heatmap",
        source: "avalanches",
        layout: { visibility: "none" },
        paint: {
          "heatmap-weight": [
            "interpolate",
            ["linear"],
            ["get", "dangerLevel"],
            0,
            0.2,
            5,
            1,
          ],
          "heatmap-intensity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            0.6,
            12,
            2,
          ],
          "heatmap-color": [
            "interpolate",
            ["linear"],
            ["heatmap-density"],
            0,
            "rgba(33,102,172,0)",
            0.2,
            "rgba(53,88,114,0.6)",
            0.4,
            "rgba(60,170,150,0.8)",
            0.6,
            "rgba(255,204,0,0.9)",
            0.8,
            "rgba(255,120,0,1)",
            1,
            "rgba(200,30,30,1)",
          ],
          "heatmap-radius": [
            "interpolate",
            ["linear"],
            ["zoom"],
            5,
            14,
            12,
            28,
          ],
          "heatmap-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            10,
            0.9,
            13,
            0.4,
          ],
        },
      });

      setSdkReady(true);
    });

    return () => {
      mounted = false;
      lmap.remove();
      leafletMapRef.current = null;
      mtLayerRef.current = null;
      sdkMapRef.current = null;
      dotLayerRef.current = null;
      liveLayerRef.current = null;
      tooltipElRef.current = null;
    };
  }, []);

  // Dark tooltip above (or below) a point on the map, clamped to the container
  function showTooltip(html: string, lat: number, lng: number) {
    const tt = tooltipElRef.current;
    const map = leafletMapRef.current;
    const outer = outerRef.current;
    if (!tt || !map || !outer) return;

    tt.innerHTML = html;

    // Measure at (0,0) while still invisible so the browser can calculate dims
    tt.style.left = "0px";
    tt.style.top = "0px";

    const pt = map.latLngToContainerPoint([lat, lng]);
    const cW = outer.clientWidth;
    const cH = outer.clientHeight;
    const tW = tt.offsetWidth;
    const tH = tt.offsetHeight;
    const gap = 10; // gap between tooltip and marker
    const edge = 8; // minimum gap from container border

    // Horizontal: center on marker, clamp so tooltip never touches edges
    const left = Math.max(edge, Math.min(pt.x - tW / 2, cW - tW - edge));

    // Vertical: prefer above the marker, flip below if too close to top
    const top =
      pt.y - tH - gap >= edge
        ? Math.max(edge, pt.y - tH - gap)
        : Math.min(pt.y + gap, cH - tH - edge);

    tt.style.left = `${left}px`;
    tt.style.top = `${top}px`;
    tt.style.opacity = "0.92";
  }

  function hideTooltip() {
    if (tooltipElRef.current) tooltipElRef.current.style.opacity = "0";
  }

  // Load live conditions while the layer is on, refresh every 30 minutes
  useEffect(() => {
    if (!liveOn) return;
    let cancelled = false;
    const load = () =>
      fetchLiveConditions()
        .then((d) => {
          if (cancelled) return;
          setLive(d);
          setLiveError(false);
        })
        .catch((err) => {
          console.error(err);
          if (!cancelled) setLiveError(true);
        });
    const loadClouds = () =>
      loadCloudFrames()
        .then((frames) => {
          if (cancelled) return;
          setCloudFrames(frames);
          setCloudIndex(Math.max(0, frames.length - 1));
        })
        .catch(console.error);
    load();
    loadClouds();
    const id = window.setInterval(() => {
      load();
      loadClouds();
    }, LIVE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [liveOn]);

  // SLF snow map (absolute or relative), reloaded every 30 minutes
  useEffect(() => {
    if (!liveOn) return;
    let cancelled = false;
    const load = () =>
      loadSnowMap(snowKind)
        .then((m) => {
          if (!cancelled) setSnowMap(m);
        })
        .catch(console.error);
    load();
    const id = window.setInterval(load, LIVE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [liveOn, snowKind]);

  useEffect(() => {
    const lmap = leafletMapRef.current;
    snowOverlayRef.current?.remove();
    snowOverlayRef.current = null;
    if (!lmap || !liveOn || !snowMap || snowMap.kind !== snowKind) return;
    snowOverlayRef.current = L.imageOverlay(snowMap.url, snowMap.bounds, {
      pane: "liveSnow",
      opacity: 0.85,
      interactive: false,
    }).addTo(lmap);
  }, [liveOn, snowMap, snowKind]);

  // Hide the accident dots while the live layer is on
  useEffect(() => {
    const pane = leafletMapRef.current?.getPane("overlayPane");
    if (pane) pane.style.display = liveOn ? "none" : "";
  }, [liveOn]);

  // Cloud animation: one image overlay per frame, only the current one visible
  useEffect(() => {
    const lmap = leafletMapRef.current;
    if (!lmap) return;
    const overlays = liveOn
      ? cloudFrames.map((f) =>
          L.imageOverlay(f.url, LIVE_BOUNDS, {
            pane: "liveClouds",
            opacity: 0,
            interactive: false,
          }).addTo(lmap),
        )
      : [];
    cloudOverlaysRef.current = overlays;
    return () => {
      overlays.forEach((o) => o.remove());
      cloudOverlaysRef.current = [];
    };
  }, [liveOn, cloudFrames]);

  // Step through the frames; the newest one stays a little longer
  useEffect(() => {
    if (!liveOn || cloudFrames.length < 2) return;
    const last = cloudFrames.length - 1;
    const id = window.setTimeout(
      () => setCloudIndex((i) => (i >= last ? 0 : i + 1)),
      cloudIndex === last ? 2000 : 450,
    );
    return () => window.clearTimeout(id);
  }, [liveOn, cloudFrames, cloudIndex]);

  useEffect(() => {
    cloudOverlaysRef.current.forEach((o, i) => o.setOpacity(i === cloudIndex ? 1 : 0));
  }, [cloudIndex, cloudFrames, liveOn]);

  // Draw snow stations and weather icons
  useEffect(() => {
    const layer = liveLayerRef.current;
    if (!layer) return;
    layer.clearLayers();
    if (!liveOn || !live) return;

    // Invisible hover targets at the stations for the tooltip
    for (const s of live.snow) {
      const m = L.circleMarker([s.lat, s.lon], {
        pane: "liveSnow",
        radius: 7,
        fillColor: "#1e3a8a",
        fillOpacity: 0,
        opacity: 0,
      });
      m.on("mouseover", () => showTooltip(buildSnowHtml(s), s.lat, s.lon));
      m.on("mouseout", hideTooltip);
      layer.addLayer(m);
    }

    for (const w of live.weather) {
      const m = L.marker([w.lat, w.lon], {
        pane: "liveWeather",
        icon: weatherDivIcon(w),
        keyboard: false,
      });
      m.on("mouseover", () => showTooltip(buildWeatherPointHtml(w), w.lat, w.lon));
      m.on("mouseout", hideTooltip);
      layer.addLayer(m);
    }
    // showTooltip/hideTooltip only read refs
  }, [liveOn, live]);

  // Build one marker per accident when data or viewMode changes
  useEffect(() => {
    const dotLayer = dotLayerRef.current;
    const lmap = leafletMapRef.current;

    dotLayer?.clearLayers();
    markersRef.current = [];

    if (viewMode !== "dots" || !dotLayer || !lmap) return;

    features.forEach((f) => {
      if (f.geometry.type !== "Point") return;
      const [lng, lat] = f.geometry.coordinates as [number, number];
      const p = f.properties as {
        time: number;
        dangerLevel: number;
        date: string;
        canton: string;
        municipality: string;
        activity: string;
        newSnow3d: string;
        newSnowD0: string;
        warming: string;
        gust: string;
      };

      const marker = L.circleMarker([lat, lng], {
        ...DOT_STYLE,
        color: "#ffffff",
        weight: 0.5,
        opacity: 1,
      });

      marker.on("mouseover", () => showTooltip(buildPopupHtml(p), lat, lng));
      marker.on("mouseout", hideTooltip);

      markersRef.current.push({ marker, time: p.time });
    });
  }, [features, viewMode, sdkReady]);

  // Show the markers (and heatmap points) that fall inside the timeline window
  useEffect(() => {
    const dotLayer = dotLayerRef.current;

    if (dotLayer) {
      for (const { marker, time } of markersRef.current) {
        const visible = !timeWindow || time < timeWindow.end;
        if (!visible) {
          if (dotLayer.hasLayer(marker)) dotLayer.removeLayer(marker);
          continue;
        }
        marker.setStyle(
          !timeWindow
            ? DOT_STYLE
            : time >= timeWindow.recentStart
              ? RECENT_STYLE
              : PAST_STYLE,
        );
        if (!dotLayer.hasLayer(marker)) dotLayer.addLayer(marker);
      }
    }

    if (sdkReady && sdkMapRef.current) {
      (sdkMapRef.current.getSource("avalanches") as any)?.setData({
        type: "FeatureCollection",
        features: timeWindow
          ? features.filter(
              (f) => (f.properties as { time: number }).time < timeWindow.end,
            )
          : features,
      });
    }
  }, [features, viewMode, sdkReady, timeWindow]);

  // Zoom to the selected cantons/municipalities, and back out when cleared.
  // Several places: fit all their accidents, so the view centres between them.
  const placeKey = [...filters.cantons, ...filters.municipalities]
    .sort()
    .join("|");
  const prevPlaceKeyRef = useRef("");
  useEffect(() => {
    const lmap = leafletMapRef.current;
    if (!lmap || placeKey === prevPlaceKeyRef.current) return;
    prevPlaceKeyRef.current = placeKey;

    if (!placeKey) {
      lmap.flyTo(INITIAL_CENTER, INITIAL_ZOOM, { duration: FLY_DURATION });
      return;
    }

    const points: L.LatLngTuple[] = [];
    for (const f of features) {
      if (f.geometry.type !== "Point") continue;
      const [lng, lat] = f.geometry.coordinates as [number, number];
      points.push([lat, lng]);
    }
    if (points.length === 0) return;

    lmap.flyToBounds(L.latLngBounds(points), {
      paddingTopLeft: [40, 70], // keep clear of the buttons at the top
      paddingBottomRight: [40, 40],
      maxZoom: PLACE_MAX_ZOOM,
      duration: FLY_DURATION,
    });
  }, [placeKey, features]);

  // Toggle heatmap layer visibility
  useEffect(() => {
    if (!sdkReady || !sdkMapRef.current) return;
    sdkMapRef.current.setLayoutProperty(
      "avalanche-heatmap",
      "visibility",
      viewMode === "heatmap" ? "visible" : "none",
    );
  }, [viewMode, sdkReady]);

  return (
    <div ref={outerRef} className="absolute inset-0 w-full h-full">
      <div
        ref={mapContainerRef}
        className="absolute inset-0 w-full h-full rounded-[calc(var(--radius-lg)+1px)]"
      />
      <div className="absolute top-3 right-3 left-14 z-[1001] flex items-center justify-end gap-2 pointer-events-none [&>*]:pointer-events-auto">
        {timelineOn && months.length > 0 && (
          <TimelineBar
            months={months}
            cursor={Math.min(cursor, months.length - 1)}
            onCursorChange={setCursor}
            playing={playing}
            onPlayingChange={setPlaying}
            speed={speed}
            onSpeedChange={setSpeed}
            shownCount={shownCount}
            onClose={() => {
              setTimelineOn(false);
              setPlaying(false);
            }}
          />
        )}
        <Button
          size="sm"
          variant={liveOn ? "default" : "secondary"}
          onClick={() => setLiveOn((v) => !v)}
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={liveOn ? "Hide live weather and snow" : "Show live weather and snow"}
          aria-pressed={liveOn}
        >
          <CloudSnow className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant={timelineOn ? "default" : "secondary"}
          disabled={months.length === 0}
          onClick={() => {
            if (timelineOn) {
              setTimelineOn(false);
              setPlaying(false);
            } else {
              setCursor(0);
              setTimelineOn(true);
              setPlaying(true);
            }
          }}
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={timelineOn ? "Close timeline" : "Play accidents over time"}
          aria-pressed={timelineOn}
        >
          <History className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant={viewMode === "heatmap" ? "default" : "secondary"}
          onClick={() =>
            setViewMode((m) => (m === "dots" ? "heatmap" : "dots"))
          }
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={
            viewMode === "heatmap"
              ? "Switch to dot view"
              : "Switch to heatmap view"
          }
        >
          <Flame className="size-3.5" />
        </Button>
        <FilterTrigger filters={filters} onFiltersChange={onFiltersChange} />
      </div>
      {liveOn && (
        <LiveLegend
          live={live}
          error={liveError}
          cloudTime={cloudFrames[cloudIndex]?.time ?? null}
          snowMap={snowMap}
          snowKind={snowKind}
          onSnowKind={setSnowKind}
        />
      )}
    </div>
  );
}
