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
  SnowMapUnavailable,
  type CloudFrame,
  type SnowMap,
  type SnowMapKind,
} from "@/components/dashboard/liveOverlays";
import {
  fetchLiveConditions,
  isoDate,
  WEATHER_LABEL,
  weatherKind,
  type LiveConditions,
  type SnowStation,
  type WeatherKind,
  type WeatherPoint,
} from "@/lib/liveConditions";
import { rowPoint, selectionBounds } from "@/lib/regionBounds";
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
    const point = rowPoint(r);
    if (!point) continue;
    const { lat, lng } = point;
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
        approximate: r["location.approximate"] === "true",
      },
    });
  }
  return out;
}

/** Steps of ~250 m between accidents that share one approximate position. */
const SPREAD_KM = 0.25;

/**
 * Accidents known only by municipality all sit on its centre. Fan them out in
 * a spiral (100 accidents: 2.5 km) so each one can be seen and hovered; the
 * true place is typically further from the centre than that.
 */
function spreadPoint(lat: number, lng: number, index: number): L.LatLngTuple {
  const km = SPREAD_KM * Math.sqrt(index);
  const angle = index * 2.39996; // golden angle: even spacing
  return [
    lat + (km * Math.sin(angle)) / 111.2,
    lng + (km * Math.cos(angle)) / (111.2 * Math.cos((lat * Math.PI) / 180)),
  ];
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
  approximate?: boolean;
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
      props.approximate
        ? `<div class="mb-1 text-right text-[10px] italic text-gray-400">approximate location (municipality centre)</div>`
        : ""
    }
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
/** Zoom key of the initial view: only Switzerland selected */
const HOME_ZOOM_KEY = "country:CH";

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

/** What the weather layer shows at each place. */
type WeatherView = "weather" | "snowfall" | "temperature";

const WEATHER_VIEW_TITLE: Record<WeatherView, string> = {
  weather: "Weather",
  snowfall: "Snowfall",
  temperature: "Temperature",
};

type ScaleStep = { start: number; color: string; text: string };

/** Snowfall in cm (24 hours); below the first step there is no new snow. */
const SNOWFALL_SCALE: ScaleStep[] = [
  { start: 1, color: "#dbeafe", text: "#0f172a" },
  { start: 5, color: "#93c5fd", text: "#0f172a" },
  { start: 10, color: "#3b82f6", text: "#ffffff" },
  { start: 20, color: "#1d4ed8", text: "#ffffff" },
  { start: 30, color: "#6d28d9", text: "#ffffff" },
  { start: 50, color: "#4a044e", text: "#ffffff" },
];

/** Air temperature in °C; blue below zero, yellow to red above. */
const TEMPERATURE_SCALE: ScaleStep[] = [
  { start: -20, color: "#1e3a8a", text: "#ffffff" },
  { start: -10, color: "#2563eb", text: "#ffffff" },
  { start: -5, color: "#93c5fd", text: "#0f172a" },
  { start: 0, color: "#fef9c3", text: "#0f172a" },
  { start: 5, color: "#fde047", text: "#0f172a" },
  { start: 10, color: "#fb923c", text: "#0f172a" },
  { start: 20, color: "#b91c1c", text: "#ffffff" },
];

/** Last step at or below the value, undefined below the first step. */
function scaleStep(scale: ScaleStep[], value: number): ScaleStep | undefined {
  return scale.findLast((s) => value >= s.start);
}

function valueDivIcon(label: string, step: ScaleStep): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [28, 20],
    iconAnchor: [14, 10],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:28px;height:20px;border-radius:9999px;font-size:10px;font-weight:600;line-height:1;cursor:default;color:${step.text};background:${step.color};box-shadow:0 0 0 1px rgba(255,255,255,.9),0 1px 3px rgba(0,0,0,.35)">${label}</div>`,
  });
}

/** Small white dot for a place without new snow. */
function noSnowDivIcon(): L.DivIcon {
  return L.divIcon({
    className: "",
    iconSize: [14, 14],
    iconAnchor: [7, 7],
    html: `<div style="display:flex;align-items:center;justify-content:center;width:14px;height:14px;cursor:default"><span style="width:7px;height:7px;border-radius:9999px;background:#ffffff;box-shadow:0 0 0 1.5px #64748b"></span></div>`,
  });
}

function weatherDivIcon(w: WeatherPoint, view: WeatherView): L.DivIcon {
  // Colour and label use the same rounded value
  if (view === "snowfall") {
    const cm = Math.round(w.newSnow);
    const step = scaleStep(SNOWFALL_SCALE, cm);
    return step ? valueDivIcon(String(cm), step) : noSnowDivIcon();
  }
  const degrees = Math.round(w.temperature) || 0; // no "-0"
  if (view === "temperature") {
    return valueDivIcon(`${degrees}°`, scaleStep(TEMPERATURE_SCALE, degrees) ?? TEMPERATURE_SCALE[0]);
  }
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
        <span style="font-size:10px;font-weight:600;line-height:1;color:#111827;background:rgba(255,255,255,.8);border-radius:4px;padding:1px 3px">${degrees}°</span>
      </div>`,
  });
}

/** Places closer than this on screen (px) would cover each other. */
const MARKER_GAP: Record<WeatherView, [x: number, y: number]> = {
  weather: [24, 34],
  snowfall: [28, 20],
  temperature: [28, 20],
};

/** Places that fit on the map at its current zoom without overlapping, earlier ones first. */
function placesThatFit(places: WeatherPoint[], map: L.Map, view: WeatherView): WeatherPoint[] {
  const [gapX, gapY] = MARKER_GAP[view];
  const taken: L.Point[] = [];
  return places.filter((w) => {
    const p = map.project([w.lat, w.lon]);
    if (taken.some((t) => Math.abs(t.x - p.x) < gapX && Math.abs(t.y - p.y) < gapY)) return false;
    taken.push(p);
    return true;
  });
}

function formatTime(iso: string, utc: boolean): string {
  const d = new Date(utc && !iso.endsWith("Z") ? `${iso}Z` : iso);
  return d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" });
}

/** YYYY-MM-DD as dd.mm.yyyy */
function formatDay(date: string): string {
  const [y, m, d] = date.split("-");
  return `${d}.${m}.${y}`;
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
    ${weatherRow(w.daily ? "Mean temperature:" : "Temperature:", `${w.temperature.toFixed(1)} °C`)}
    ${weatherRow(w.daily ? "Snowfall:" : "Snowfall (24 h):", `${w.newSnow.toFixed(1)} cm`)}
    ${w.precipitation > 0 ? weatherRow("Precipitation:", `${w.precipitation.toFixed(1)} ${w.daily ? "mm" : "mm/h"}`) : ""}
    ${weatherRow(w.daily ? "Max wind:" : "Wind:", `${Math.round(w.windSpeed)} km/h`)}
    <div class="mt-1 text-[10px] text-gray-500">${
      w.daily
        ? `Open-Meteo (ERA5) · ${formatDay(w.time)}`
        : `${w.swissModel ? "MeteoSwiss ICON-CH1 via Open-Meteo" : "Open-Meteo"} · ${w.time.slice(11, 16)}`
    }</div>`;
}

const SNOW_MAP_TITLE: Record<SnowMapKind, string> = {
  depth: "Snow depth",
  relative: "Relative to normal",
};

/** Row of buttons to pick one of several views. */
function ViewSwitch<T extends string>({
  options,
  titles,
  value,
  onChange,
}: {
  options: readonly T[];
  titles: Record<T, string>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="mb-1.5 flex rounded-md bg-black/5 p-0.5 dark:bg-white/10">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          aria-pressed={value === o}
          className={`flex-1 whitespace-nowrap rounded px-1.5 py-0.5 font-medium transition-colors ${
            value === o
              ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-gray-50"
              : "text-gray-500 hover:text-gray-900 dark:hover:text-gray-50"
          }`}
        >
          {titles[o]}
        </button>
      ))}
    </div>
  );
}

function ScaleBar({ steps, unit }: { steps: { start: number; color: string }[]; unit: string }) {
  return (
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
  );
}

function LiveLegend({
  snowOn,
  weatherOn,
  weatherView,
  onWeatherView,
  live,
  error,
  cloudTime,
  snowMap,
  snowMapMissing,
  snowKind,
  onSnowKind,
  date,
}: {
  snowOn: boolean;
  weatherOn: boolean;
  weatherView: WeatherView;
  onWeatherView: (v: WeatherView) => void;
  live: LiveConditions | null;
  error: boolean;
  cloudTime: Date | null;
  snowMap: SnowMap | null;
  snowMapMissing: boolean;
  snowKind: SnowMapKind;
  onSnowKind: (k: SnowMapKind) => void;
  /** Past day of the date filter (YYYY-MM-DD), null for live */
  date: string | null;
}) {
  const current = snowMap?.kind === snowKind ? snowMap : null;
  const steps = current?.scale.steps ?? [];
  const clock = (d: Date) =>
    d.toLocaleString("de-CH", { day: "2-digit", month: "2-digit", year: date ? "numeric" : undefined, hour: date ? undefined : "2-digit", minute: date ? undefined : "2-digit", timeZone: "Europe/Zurich" });
  const sources = [
    snowOn && "Snow: SLF",
    weatherOn && (date ? "Weather: Open-Meteo (ERA5)" : `Weather: Open-Meteo, MeteoSwiss${weatherView === "weather" ? " · Clouds: © EUMETSAT" : ""}`),
  ].filter(Boolean);
  return (
    <div className="absolute bottom-3 left-3 z-[1001] w-[250px] rounded-md border border-black/10 bg-white/90 px-3 py-2 text-[10px] text-gray-600 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-gray-800/90 dark:text-gray-300">
      {date && (
        <div className="mb-1.5 font-semibold text-gray-900 dark:text-gray-50">
          {formatDay(date)} (date filter)
        </div>
      )}
      {snowOn && (
        <>
          <ViewSwitch
            options={["depth", "relative"]}
            titles={SNOW_MAP_TITLE}
            value={snowKind}
            onChange={onSnowKind}
          />
          {snowMapMissing ? (
            <div className="leading-tight text-gray-900 dark:text-gray-50">
              No SLF {snowKind === "depth" ? "snow depth" : "relative snow depth"} map for this day.
              {snowKind === "depth" ? " The archive starts in 2024." : " Only the last 12 months are available."}
            </div>
          ) : steps.length > 0 ? (
            <ScaleBar steps={steps} unit={current?.scale.unit ?? ""} />
          ) : (
            <div className="h-[22px]">Loading snow map…</div>
          )}
        </>
      )}
      {weatherOn && (
        <div className={snowOn ? "mt-2" : ""}>
          <ViewSwitch
            options={["weather", "snowfall", "temperature"]}
            titles={WEATHER_VIEW_TITLE}
            value={weatherView}
            onChange={onWeatherView}
          />
          {weatherView === "snowfall" && <ScaleBar steps={SNOWFALL_SCALE} unit="cm" />}
          {weatherView === "temperature" && <ScaleBar steps={TEMPERATURE_SCALE} unit="°C" />}
        </div>
      )}
      <div className="mt-1.5 leading-tight">
        {snowOn && current?.validAt && !snowMapMissing && (
          <>
            Snow map {clock(current.validAt)}
            {!date && live ? ` · ${live.snow.length} SLF stations` : ""}
            <br />
          </>
        )}
        {weatherOn && (
          <>
            {error
              ? "Weather unavailable."
              : !live
                ? "Loading weather…"
                : weatherView === "snowfall"
                  ? `${date ? "Snowfall of the day" : "Snowfall in the last 24 hours"}, white dot: none`
                : weatherView === "temperature"
                  ? date ? "Mean temperature of the day" : "Temperature now"
                : date
                  ? "Weather: daily values of the day"
                  : cloudTime
                    ? `Weather now · Clouds ${cloudTime.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Zurich" })} (last 3 h)`
                    : "Weather now"}
            <br />
          </>
        )}
        {sources.join(" · ")}
      </div>
    </div>
  );
}

// ─── Timeline helpers ─────────────────────────────────────────────────────────

const MONTH_LABEL = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
});

/** Without a date filter the timeline steps by year, with one by month. */
type StepUnit = "year" | "month";

/** Milliseconds per step at 1× speed. */
const STEP_MS: Record<StepUnit, number> = { year: 2000, month: 1000 };
const SPEEDS = [1, 2, 4, 8];
/** Accidents within this many steps before the cursor are highlighted (the current year, or the last 12 months). */
const RECENT_STEPS: Record<StepUnit, number> = { year: 1, month: 12 };

function stepLabel(start: number, unit: StepUnit): string {
  return unit === "year" ? String(new Date(start).getFullYear()) : MONTH_LABEL.format(start);
}

const DOT_STYLE = { radius: 5, fillColor: "#355872", fillOpacity: 0.75 };
const RECENT_STYLE = { radius: 6, fillColor: "#e11d48", fillOpacity: 0.9 };
const PAST_STYLE = { radius: 4, fillColor: "#355872", fillOpacity: 0.35 };

/** Approximate locations: dashed ring instead of a filled dot. */
function dotStyle(base: typeof DOT_STYLE, approximate: boolean): L.CircleMarkerOptions {
  return approximate
    ? { ...base, fillOpacity: base.fillOpacity * 0.2, color: base.fillColor, weight: 1.5, opacity: base.fillOpacity, dashArray: "3 2" }
    : { ...base, color: "#ffffff", weight: 0.5, opacity: 1 };
}

/** Explains the dashed rings, and says how many accidents are not on the map. */
function LocationNote({ approximate, missing }: { approximate: number; missing: number }) {
  if (approximate === 0 && missing === 0) return null;
  return (
    <div className="absolute bottom-3 left-3 z-[1001] max-w-[250px] rounded-md border border-black/10 bg-white/90 px-3 py-2 text-[10px] leading-tight text-gray-600 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-gray-800/90 dark:text-gray-300">
      {approximate > 0 && (
        <div className="flex items-start gap-2">
          <span className="mt-px size-2.5 shrink-0 rounded-full border-[1.5px] border-dashed border-[#355872] bg-[#355872]/15 dark:border-sky-300" />
          <span>
            Approximate location ({approximate.toLocaleString("en-GB")}): placed around the
            municipality centre
          </span>
        </div>
      )}
      {missing > 0 && (
        <div className={approximate > 0 ? "mt-1.5" : ""}>
          {missing.toLocaleString("en-GB")} {missing === 1 ? "accident" : "accidents"} without
          location, not on the map
        </div>
      )}
    </div>
  );
}

/** Start of each year or month from the one containing `fromTime` up to the one containing `toTime`. */
function buildSteps(fromTime: number, toTime: number, unit: StepUnit): number[] {
  const start = new Date(fromTime);
  const end = new Date(toTime);
  const out: number[] = [];
  if (unit === "year") {
    for (let y = start.getFullYear(); y <= end.getFullYear(); y++) out.push(new Date(y, 0, 1).getTime());
    return out;
  }
  let y = start.getFullYear();
  let m = start.getMonth();
  while (y < end.getFullYear() || (y === end.getFullYear() && m <= end.getMonth())) {
    out.push(new Date(y, m, 1).getTime());
    m += 1;
    if (m === 12) {
      m = 0;
      y += 1;
    }
  }
  return out;
}

/** End (exclusive) of the year or month that starts at `stepStart`. */
function stepEnd(stepStart: number, unit: StepUnit): number {
  const d = new Date(stepStart);
  return unit === "year"
    ? new Date(d.getFullYear() + 1, 0, 1).getTime()
    : new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
}

function TimelineBar({
  months,
  unit,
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
  unit: StepUnit;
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
    <div className="absolute left-3 right-3 top-[52px] z-[1001] flex h-8 items-center gap-2 rounded-md border border-black/10 bg-white/90 pl-1 pr-1 shadow-md backdrop-blur-sm dark:border-white/10 dark:bg-gray-800/90">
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
        aria-valuetext={stepLabel(months[cursor], unit)}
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
          const step = e.shiftKey ? (unit === "year" ? 10 : 12) : 1;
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
        <span className="font-semibold">{stepLabel(months[cursor], unit)}</span>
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
  accidentDays,
  rows,
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
  accidentDays?: Set<string>;
  rows?: Record<string, string>[];
}) {
  const [open, setOpen] = useState(false);
  const isDesktop = useMediaQuery("(min-width: 768px)");

  const activeCount =
    (filters.countries.join() === "CH" ? 0 : 1) +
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
      accidentDays={accidentDays}
      rows={rows}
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
  allData,
  onTimelineEndChange,
  extraControls,
}: {
  filters: MapFilters;
  onFiltersChange: (f: MapFilters) => void;
  data?: any[];
  /** All loaded accidents, unfiltered: source of the filter's options */
  allData?: any[];
  /** Extra buttons shown in the toolbar before the Filter button */
  extraControls?: React.ReactNode;
  /** End of the visible timeline window (ms, exclusive), or null when the timeline is off */
  onTimelineEndChange?: (end: number | null) => void;
}) {
  const outerRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const mtLayerRef = useRef<any>(null);
  const sdkMapRef = useRef<any>(null);
  const dotLayerRef = useRef<L.LayerGroup | null>(null);
  const tooltipElRef = useRef<HTMLDivElement | null>(null);

  /** Selection the map last zoomed to; a new map starts at the initial view */
  const prevZoomKeyRef = useRef(HOME_ZOOM_KEY);
  const markersRef = useRef<{ marker: L.CircleMarker; time: number }[]>([]);
  const liveLayerRef = useRef<L.LayerGroup | null>(null);

  // Live snow depth (SLF) and current weather (Open-Meteo)
  // Snow map (SLF) and weather (icons + clouds) are separate layers
  const [snowOn, setSnowOn] = useState(false);
  const [weatherOn, setWeatherOn] = useState(false);
  const [weatherView, setWeatherView] = useState<WeatherView>("weather");
  const liveOn = snowOn || weatherOn;

  // With a date filter, show the snow and weather of that day (the end of the
  // range, or the start if only that is set); today or later means live
  const filterDay = filters.dateTo ?? filters.dateFrom;
  const historyDate =
    filterDay && isoDate(filterDay) < isoDate(new Date()) ? isoDate(filterDay) : null;
  const [live, setLive] = useState<LiveConditions | null>(null);
  const [liveError, setLiveError] = useState(false);
  const [cloudFrames, setCloudFrames] = useState<CloudFrame[]>([]);
  const [snowKind, setSnowKind] = useState<SnowMapKind>("depth");
  const [snowMap, setSnowMap] = useState<SnowMap | null>(null);
  // `${kind}|${date}` of a snow map SLF does not have
  const [snowMissingKey, setSnowMissingKey] = useState<string | null>(null);
  const snowOverlayRef = useRef<L.ImageOverlay | null>(null);

  // Only show data that belongs to the current day / map choice (older
  // responses stay in state until the new ones arrive)
  const liveData = live && live.date === historyDate ? live : null;
  const shownSnowMap =
    snowMap && snowMap.kind === snowKind && snowMap.date === historyDate ? snowMap : null;
  const snowMapMissing = snowMissingKey === `${snowKind}|${historyDate}`;
  const [cloudIndex, setCloudIndex] = useState(0);
  const cloudOverlaysRef = useRef<L.ImageOverlay[]>([]);

  const [viewMode, setViewMode] = useState<ViewMode>("dots");
  const [sdkReady, setSdkReady] = useState(false);

  // Timeline: steps year by year from the earliest accident to today, or
  // month by month through the date filter's range when one is set
  const [timelineOn, setTimelineOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [cursor, setCursor] = useState(0);
  const [speed, setSpeed] = useState(1);

  const features = useMemo(() => buildFeatures(rawData), [rawData]);
  // Days (YYYY-MM-DD) with at least one accident, for the single-day picker
  const accidentDays = useMemo(() => {
    const days = new Set<string>();
    for (const r of rawData) {
      if (typeof r.date === "string" && r.date.length >= 10) days.add(r.date.slice(0, 10));
    }
    return days;
  }, [rawData]);
  const stepUnit: StepUnit = filters.dateFrom || filters.dateTo ? "month" : "year";
  const dateFromTime = filters.dateFrom?.getTime();
  const dateToTime = filters.dateTo?.getTime();
  const [now] = useState(() => Date.now());
  const months = useMemo(() => {
    let min = Infinity;
    for (const f of features) {
      const t = (f.properties as { time: number }).time;
      if (t < min) min = t;
    }
    const from = dateFromTime ?? min;
    const to = Math.min(dateToTime ?? now, now);
    return Number.isFinite(from) && from <= to ? buildSteps(from, to, stepUnit) : [];
  }, [features, stepUnit, dateFromTime, dateToTime, now]);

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
    }, STEP_MS[stepUnit] / speed);
    return () => window.clearInterval(id);
  }, [timelineOn, playing, speed, months.length, stepUnit]);

  // Visible window: everything up to the end of the cursor month
  const timeWindow = useMemo(() => {
    if (!timelineOn || months.length === 0) return null;
    const i = Math.min(cursor, months.length - 1);
    const end = stepEnd(months[i], stepUnit);
    const recentStart = months[Math.max(0, i - RECENT_STEPS[stepUnit] + 1)];
    return { end, recentStart };
  }, [timelineOn, cursor, months, stepUnit]);

  // A new date range gives the timeline new steps: pause it on the last step,
  // so map and charts show the whole filtered range until play is pressed
  function handleFiltersChange(next: MapFilters) {
    const datesChanged =
      next.dateFrom?.getTime() !== filters.dateFrom?.getTime() ||
      next.dateTo?.getTime() !== filters.dateTo?.getTime();
    if (datesChanged && timelineOn) {
      setPlaying(false);
      setCursor(Number.MAX_SAFE_INTEGER); // clamped to the last step
    }
    onFiltersChange(next);
  }

  // Let the page move the charts along with the timeline
  const timelineEnd = timeWindow?.end ?? null;
  useEffect(() => {
    onTimelineEndChange?.(timelineEnd);
  }, [timelineEnd, onTimelineEndChange]);

  // Accidents drawn at an approximate place, and those that cannot be drawn
  const locationCounts = useMemo(() => {
    const shown = (time: number) => !timeWindow || time < timeWindow.end;
    const located = features.filter((f) => shown(f.properties!.time));
    const total = rawData.filter((r) => shown(r.date ? Date.parse(r.date) : NaN)).length;
    return {
      approximate: located.filter((f) => f.properties!.approximate).length,
      missing: total - located.length,
    };
  }, [features, rawData, timeWindow]);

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
      prevZoomKeyRef.current = HOME_ZOOM_KEY;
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
  // (stations for the snow tooltips, weather points; a past day has weather only)
  useEffect(() => {
    if (!liveOn) return;
    let cancelled = false;
    const load = () =>
      fetchLiveConditions(historyDate)
        .then((d) => {
          if (cancelled) return;
          setLive(d);
          setLiveError(false);
        })
        .catch((err) => {
          console.error(err);
          if (!cancelled) setLiveError(true);
        });
    load();
    if (historyDate) return () => void (cancelled = true);
    const id = window.setInterval(load, LIVE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [liveOn, historyDate]);

  // Moving clouds of the last 3 hours, only for live weather
  const cloudsOn = weatherOn && weatherView === "weather" && !historyDate;
  useEffect(() => {
    if (!cloudsOn) return;
    let cancelled = false;
    const loadClouds = () =>
      loadCloudFrames()
        .then((frames) => {
          if (cancelled) return;
          setCloudFrames(frames);
          setCloudIndex(Math.max(0, frames.length - 1));
        })
        .catch(console.error);
    loadClouds();
    const id = window.setInterval(loadClouds, LIVE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [cloudsOn]);

  // SLF snow map (absolute or relative), reloaded every 30 minutes
  useEffect(() => {
    if (!snowOn) return;
    let cancelled = false;
    const load = () =>
      loadSnowMap(snowKind, historyDate)
        .then((m) => {
          if (!cancelled) setSnowMap(m);
        })
        .catch((err) => {
          if (cancelled) return;
          if (err instanceof SnowMapUnavailable) setSnowMissingKey(`${snowKind}|${historyDate}`);
          else console.error(err);
        });
    load();
    if (historyDate) return () => void (cancelled = true);
    const id = window.setInterval(load, LIVE_REFRESH_MS);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [snowOn, snowKind, historyDate]);

  useEffect(() => {
    const lmap = leafletMapRef.current;
    snowOverlayRef.current?.remove();
    snowOverlayRef.current = null;
    if (!lmap || !snowOn || !shownSnowMap) return;
    snowOverlayRef.current = L.imageOverlay(shownSnowMap.url, shownSnowMap.bounds, {
      pane: "liveSnow",
      opacity: 0.85,
      interactive: false,
    }).addTo(lmap);
  }, [snowOn, shownSnowMap]);

  // Hide the accident dots while the snow map is on
  useEffect(() => {
    const pane = leafletMapRef.current?.getPane("overlayPane");
    if (pane) pane.style.display = snowOn ? "none" : "";
  }, [snowOn]);

  // Cloud animation: one image overlay per frame, only the current one visible
  useEffect(() => {
    const lmap = leafletMapRef.current;
    if (!lmap) return;
    const overlays = cloudsOn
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
  }, [cloudsOn, cloudFrames]);

  // Step through the frames; the newest one stays a little longer
  useEffect(() => {
    if (!cloudsOn || cloudFrames.length < 2) return;
    const last = cloudFrames.length - 1;
    const id = window.setTimeout(
      () => setCloudIndex((i) => (i >= last ? 0 : i + 1)),
      cloudIndex === last ? 2000 : 450,
    );
    return () => window.clearTimeout(id);
  }, [cloudsOn, cloudFrames, cloudIndex]);

  useEffect(() => {
    cloudOverlaysRef.current.forEach((o, i) => o.setOpacity(i === cloudIndex ? 1 : 0));
  }, [cloudIndex, cloudFrames, cloudsOn]);

  // Draw snow stations and weather icons
  useEffect(() => {
    const layer = liveLayerRef.current;
    const lmap = leafletMapRef.current;
    if (!layer || !lmap) return;
    layer.clearLayers();
    if (!liveOn || !liveData) return;

    // Invisible hover targets at the stations for the tooltip
    for (const s of snowOn ? liveData.snow : []) {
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

    if (!weatherOn) return;
    // Most snow first, so it is never the snowy place that has to give way
    const places =
      weatherView === "snowfall"
        ? [...liveData.weather].sort((a, b) => b.newSnow - a.newSnow)
        : liveData.weather;
    const markers = L.layerGroup().addTo(layer);
    const draw = () => {
      markers.clearLayers();
      hideTooltip();
      for (const w of placesThatFit(places, lmap, weatherView)) {
        const m = L.marker([w.lat, w.lon], {
          pane: "liveWeather",
          icon: weatherDivIcon(w, weatherView),
          keyboard: false,
        });
        m.on("mouseover", () => showTooltip(buildWeatherPointHtml(w), w.lat, w.lon));
        m.on("mouseout", hideTooltip);
        markers.addLayer(m);
      }
    };
    draw();
    lmap.on("zoomend", draw);
    return () => void lmap.off("zoomend", draw);
    // showTooltip/hideTooltip only read refs
  }, [liveOn, snowOn, weatherOn, weatherView, liveData]);

  // Build one marker per accident when data or viewMode changes
  useEffect(() => {
    const dotLayer = dotLayerRef.current;
    const lmap = leafletMapRef.current;

    dotLayer?.clearLayers();
    markersRef.current = [];

    if (viewMode !== "dots" || !dotLayer || !lmap) return;

    const perPlace: Record<string, number> = {};
    features.forEach((f) => {
      if (f.geometry.type !== "Point") return;
      let [lng, lat] = f.geometry.coordinates as [number, number];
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
        approximate: boolean;
      };
      if (p.approximate) {
        const place = `${lat},${lng}`;
        const index = perPlace[place] ?? 0;
        perPlace[place] = index + 1;
        [lat, lng] = spreadPoint(lat, lng, index);
      }

      const marker = L.circleMarker([lat, lng], {
        ...dotStyle(DOT_STYLE, p.approximate),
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
      // One marker per feature, in the same order
      for (const [i, { marker, time }] of markersRef.current.entries()) {
        const visible = !timeWindow || time < timeWindow.end;
        if (!visible) {
          if (dotLayer.hasLayer(marker)) dotLayer.removeLayer(marker);
          continue;
        }
        marker.setStyle(
          dotStyle(
            !timeWindow
              ? DOT_STYLE
              : time >= timeWindow.recentStart
                ? RECENT_STYLE
                : PAST_STYLE,
            features[i].properties!.approximate,
          ),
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

  // Zoom to the selected places, else regions, else countries, and back out
  // when cleared. Several of them: fit all, so the view centres between them.
  // No country selected means all countries in the data.
  const { cantons, municipalities } = filters;
  const countries = useMemo(
    () =>
      filters.countries.length
        ? filters.countries
        : [...new Set((allData ?? []).map((r) => r.country as string))],
    [filters.countries, allData],
  );
  const selected = municipalities.length
    ? municipalities
    : cantons.length
      ? cantons
      : countries;
  const level = municipalities.length ? "place" : cantons.length ? "region" : "country";
  const zoomKey = `${level}:${[...selected].sort().join("|")}`;
  useEffect(() => {
    const lmap = leafletMapRef.current;
    if (!lmap || zoomKey === prevZoomKeyRef.current) return;
    prevZoomKeyRef.current = zoomKey;

    if (zoomKey === HOME_ZOOM_KEY) {
      lmap.flyTo(INITIAL_CENTER, INITIAL_ZOOM, { duration: FLY_DURATION });
      return;
    }

    const box = selectionBounds({ countries, cantons, municipalities }, rawData);
    if (!box) return;
    const [south, west, north, east] = box;

    lmap.flyToBounds([[south, west], [north, east]], {
      paddingTopLeft: [40, timelineOn ? 110 : 70], // keep clear of the buttons and timeline
      paddingBottomRight: [40, 40],
      maxZoom: PLACE_MAX_ZOOM,
      duration: FLY_DURATION,
    });
  }, [zoomKey, countries, cantons, municipalities, rawData, timelineOn]);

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
        <Button
          size="sm"
          variant={weatherOn ? "default" : "secondary"}
          onClick={() => setWeatherOn((v) => !v)}
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={weatherOn ? "Hide weather" : historyDate ? "Show weather of the filtered day" : "Show current weather"}
          aria-pressed={weatherOn}
        >
          <CloudSun className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant={snowOn ? "default" : "secondary"}
          onClick={() => {
            if (!snowOn) {
              // The snow map replaces the accidents: close heatmap and timeline
              setViewMode("dots");
              setTimelineOn(false);
              setPlaying(false);
            }
            setSnowOn((v) => !v);
          }}
          className="shadow-md gap-1.5 backdrop-blur-sm border border-black/10 dark:border-white/10"
          title={snowOn ? "Hide snow depth" : historyDate ? "Show snow depth of the filtered day" : "Show current snow depth"}
          aria-pressed={snowOn}
        >
          <Snowflake className="size-3.5" />
        </Button>
        <Button
          size="sm"
          variant={timelineOn ? "default" : "secondary"}
          disabled={months.length === 0 || snowOn}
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
          disabled={snowOn}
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
        {extraControls}
        <FilterTrigger
          filters={filters}
          onFiltersChange={handleFiltersChange}
          accidentDays={accidentDays}
          rows={allData}
        />
      </div>
      {timelineOn && months.length > 0 && (
        <TimelineBar
          months={months}
          unit={stepUnit}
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
      {!liveOn && <LocationNote {...locationCounts} />}
      {liveOn && (
        <LiveLegend
          snowOn={snowOn}
          weatherOn={weatherOn}
          weatherView={weatherView}
          onWeatherView={setWeatherView}
          live={liveData}
          error={liveError}
          cloudTime={historyDate ? null : (cloudFrames[cloudIndex]?.time ?? null)}
          snowMap={shownSnowMap}
          snowMapMissing={snowMapMissing}
          snowKind={snowKind}
          onSnowKind={setSnowKind}
          date={historyDate}
        />
      )}
    </div>
  );
}
