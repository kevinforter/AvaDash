/**
 * Live conditions for the dashboard map, served by /api/live-conditions.
 *
 * - Snow: SLF IMIS stations (measurement-api.slf.ch), latest half-hourly snow
 *   depth and air temperature, new snow of the last day.
 * - Weather: current conditions via Open-Meteo at a fixed set of places in
 *   Switzerland (MeteoSwiss ICON-CH1 model), Austria and France (best model
 *   for each place). For a past day (date filter) the daily weather of that
 *   day comes from the Open-Meteo archive (ERA5).
 */

export type SnowStation = {
  code: string;
  label: string;
  lat: number;
  lon: number;
  elevation: number;
  /** Snow depth in cm */
  hs: number;
  /** New snow of the last day in cm (null if not reported) */
  hn1d: number | null;
  /** Air temperature in °C (null if the station has no sensor) */
  ta: number | null;
  measuredAt: string;
};

export type WeatherPoint = {
  name: string;
  lat: number;
  lon: number;
  elevation: number;
  weatherCode: number;
  temperature: number;
  precipitation: number;
  snowfall: number;
  /** Snowfall in cm: last 24 hours, or the day sum for a past day */
  newSnow: number;
  windSpeed: number;
  isDay: boolean;
  time: string;
  /** true for a past day: precipitation and snowfall are day sums, wind the day maximum */
  daily: boolean;
  /** true if the values come from the MeteoSwiss model */
  swissModel: boolean;
};

export type LiveConditions = {
  snow: SnowStation[];
  weather: WeatherPoint[];
  fetchedAt: string;
  /** The past day shown (YYYY-MM-DD), or null for live conditions */
  date: string | null;
};

export type WeatherKind =
  | "clear"
  | "partly"
  | "cloudy"
  | "fog"
  | "drizzle"
  | "rain"
  | "freezing"
  | "snow"
  | "showers"
  | "snowShowers"
  | "thunder";

/** WMO weather code (Open-Meteo) to a display category. */
export function weatherKind(code: number): WeatherKind {
  if (code === 0) return "clear";
  if (code <= 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if (code >= 51 && code <= 55) return "drizzle";
  if (code === 56 || code === 57 || code === 66 || code === 67) return "freezing";
  if (code >= 61 && code <= 65) return "rain";
  if (code >= 71 && code <= 77) return "snow";
  if (code >= 80 && code <= 82) return "showers";
  if (code === 85 || code === 86) return "snowShowers";
  if (code >= 95) return "thunder";
  return "cloudy";
}

export const WEATHER_LABEL: Record<WeatherKind, string> = {
  clear: "Clear",
  partly: "Partly cloudy",
  cloudy: "Overcast",
  fog: "Fog",
  drizzle: "Drizzle",
  rain: "Rain",
  freezing: "Freezing rain",
  snow: "Snowfall",
  showers: "Rain showers",
  snowShowers: "Snow showers",
  thunder: "Thunderstorm",
};

/** Local calendar date as YYYY-MM-DD. */
export function isoDate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Live conditions, or the weather of a past day when `date` (YYYY-MM-DD) is given. */
export async function fetchLiveConditions(date?: string | null): Promise<LiveConditions> {
  const res = await fetch(date ? `/api/live-conditions?date=${date}` : "/api/live-conditions");
  if (!res.ok) throw new Error(`Failed to load live conditions (${res.status})`);
  return res.json();
}
