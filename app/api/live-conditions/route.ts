import { unstable_cache } from "next/cache";
import type {
  LiveConditions,
  SnowStation,
  WeatherPoint,
} from "@/lib/liveConditions";
import {
  AUSTRIAN_PLACES,
  FRENCH_PLACES,
  SWISS_PLACES,
  type WeatherPlace,
} from "@/lib/weatherPlaces";

// Live data: fetch at request time, cache the reduced snow data for 30 minutes
// and the weather for an hour (SLF measures every 30 min, the weather models
// update hourly at most; Open-Meteo counts every place as a call).
export const dynamic = "force-dynamic";
const HALF_HOUR = 1800;
const HOUR = 3600;

const SLF_API = "https://measurement-api.slf.ch/public/api/imis";
const OPEN_METEO = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_ARCHIVE = "https://archive-api.open-meteo.com/v1/archive";
const WEEK = 7 * 24 * 3600;
/** ERA5 in the archive lags a few days; younger days come from the forecast API. */
const ARCHIVE_LAG_DAYS = 7;
const HEADERS = { "User-Agent": "ava-dash" };

/** Outside Switzerland the MeteoSwiss model does not cover every place. */
const PLACES_ABROAD = [...AUSTRIAN_PLACES, ...FRENCH_PLACES];
const ALL_PLACES = [...SWISS_PLACES, ...PLACES_ABROAD];

const coordinates = (places: WeatherPlace[]) => ({
  latitude: places.map((p) => p[1]).join(","),
  longitude: places.map((p) => p[2]).join(","),
});

async function getJson<T>(url: string): Promise<T> {
  // no-store: responses are large (SLF ~3 MB); only the reduced result is cached
  const res = await fetch(url, { headers: HEADERS, cache: "no-store" });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  return res.json() as Promise<T>;
}

type SlfStation = {
  code: string;
  label: string;
  lat: number;
  lon: number;
  elevation: number;
};
type SlfMeasurement = {
  station_code: string;
  measure_date: string;
  HS?: number | null;
  TA_30MIN_MEAN?: number | null;
};
type SlfDailySnow = {
  station_code: string;
  measure_date: string;
  HN_1D?: number | null;
};

async function loadSnow(): Promise<SnowStation[]> {
  const [stations, measurements, daily] = await Promise.all([
    getJson<SlfStation[]>(`${SLF_API}/stations`),
    getJson<SlfMeasurement[]>(`${SLF_API}/measurements`),
    getJson<SlfDailySnow[]>(`${SLF_API}/daily-snow?period_in_days=1`),
  ]);

  // Latest half-hour value with a snow depth, per station
  const latest = new Map<string, SlfMeasurement>();
  for (const m of measurements) {
    if (m.HS == null) continue;
    const prev = latest.get(m.station_code);
    if (!prev || m.measure_date > prev.measure_date) latest.set(m.station_code, m);
  }
  const newSnow = new Map<string, number>();
  const newSnowDate = new Map<string, string>();
  for (const d of daily) {
    if (d.HN_1D == null) continue;
    if ((newSnowDate.get(d.station_code) ?? "") < d.measure_date) {
      newSnow.set(d.station_code, d.HN_1D);
      newSnowDate.set(d.station_code, d.measure_date);
    }
  }

  const out: SnowStation[] = [];
  for (const s of stations) {
    const m = latest.get(s.code);
    if (!m || m.HS == null) continue;
    out.push({
      code: s.code,
      label: s.label,
      lat: s.lat,
      lon: s.lon,
      elevation: s.elevation,
      hs: Math.max(0, Math.round(m.HS)),
      hn1d: newSnow.get(s.code) ?? null,
      ta: m.TA_30MIN_MEAN == null ? null : Math.round(m.TA_30MIN_MEAN * 10) / 10,
      measuredAt: m.measure_date,
    });
  }
  return out;
}

type OpenMeteoCurrent = {
  latitude: number;
  longitude: number;
  elevation: number;
  current: {
    time: string;
    weather_code: number;
    temperature_2m: number;
    precipitation: number;
    snowfall: number;
    wind_speed_10m: number;
    is_day: number;
  };
  /** Snowfall of the last 24 hours, per hour */
  hourly?: { snowfall: (number | null)[] };
};

/** Current weather: MeteoSwiss model for Switzerland, Open-Meteo's best model per place abroad. */
async function loadWeather(abroad: boolean): Promise<WeatherPoint[]> {
  const places = abroad ? PLACES_ABROAD : SWISS_PLACES;
  const params = new URLSearchParams({
    ...coordinates(places),
    current:
      "weather_code,temperature_2m,precipitation,snowfall,wind_speed_10m,is_day",
    // 24 hourly sums, up to and including the current hour
    hourly: "snowfall",
    past_hours: "23",
    forecast_hours: "1",
    models: abroad ? "best_match" : "meteoswiss_icon_ch1",
    timezone: "Europe/Zurich",
  });
  const data = await getJson<OpenMeteoCurrent[] | OpenMeteoCurrent>(
    `${OPEN_METEO}?${params}`,
  );
  const list = Array.isArray(data) ? data : [data];
  return list.flatMap((d, i) => {
    const c = d.current;
    if (!c || c.weather_code == null) return [];
    return [
      {
        name: places[i][0],
        lat: places[i][1],
        lon: places[i][2],
        elevation: d.elevation,
        weatherCode: c.weather_code,
        temperature: c.temperature_2m,
        precipitation: c.precipitation,
        snowfall: c.snowfall,
        newSnow: (d.hourly?.snowfall ?? []).reduce<number>((sum, v) => sum + (v ?? 0), 0),
        windSpeed: c.wind_speed_10m,
        isDay: c.is_day === 1,
        time: c.time,
        daily: false,
        swissModel: !abroad,
      },
    ];
  });
}

type OpenMeteoDaily = {
  elevation: number;
  daily?: {
    time: string[];
    weather_code: (number | null)[];
    temperature_2m_mean: (number | null)[];
    precipitation_sum: (number | null)[];
    snowfall_sum: (number | null)[];
    wind_speed_10m_max: (number | null)[];
  };
};

/** Daily weather of a past day (YYYY-MM-DD) at the same places. */
async function loadWeatherOn(date: string): Promise<WeatherPoint[]> {
  const ageDays = (Date.now() - Date.parse(`${date}T00:00:00Z`)) / 86_400_000;
  const base = ageDays > ARCHIVE_LAG_DAYS ? OPEN_METEO_ARCHIVE : OPEN_METEO;
  const params = new URLSearchParams({
    ...coordinates(ALL_PLACES),
    start_date: date,
    end_date: date,
    daily:
      "weather_code,temperature_2m_mean,precipitation_sum,snowfall_sum,wind_speed_10m_max",
    timezone: "Europe/Zurich",
  });
  const data = await getJson<OpenMeteoDaily[] | OpenMeteoDaily>(`${base}?${params}`);
  const list = Array.isArray(data) ? data : [data];
  return list.flatMap((d, i) => {
    const day = d.daily;
    const code = day?.weather_code[0];
    if (!day || code == null) return [];
    return [
      {
        name: ALL_PLACES[i][0],
        lat: ALL_PLACES[i][1],
        lon: ALL_PLACES[i][2],
        elevation: d.elevation,
        weatherCode: code,
        temperature: day.temperature_2m_mean[0] ?? 0,
        precipitation: day.precipitation_sum[0] ?? 0,
        snowfall: day.snowfall_sum[0] ?? 0,
        newSnow: day.snowfall_sum[0] ?? 0,
        windSpeed: day.wind_speed_10m_max[0] ?? 0,
        isDay: true,
        time: date,
        daily: true,
        swissModel: false,
      },
    ];
  });
}

// A past day does not change any more: cache it for a week
const loadDay = unstable_cache(
  async (date: string): Promise<LiveConditions> => ({
    snow: [],
    weather: await loadWeatherOn(date),
    fetchedAt: new Date().toISOString(),
    date,
  }),
  ["weather-day-v2"],
  { revalidate: WEEK },
);

const loadLiveSnow = unstable_cache(loadSnow, ["live-snow-v1"], {
  revalidate: HALF_HOUR,
  tags: ["live-conditions"],
});
const loadLiveWeather = unstable_cache(loadWeather, ["live-weather-v1"], {
  revalidate: HOUR,
  tags: ["live-conditions"],
});

// One source failing must not hide the others: each part falls back to [].
async function loadLive(): Promise<LiveConditions> {
  const parts = await Promise.allSettled([
    loadLiveSnow(),
    loadLiveWeather(false),
    loadLiveWeather(true),
  ]);
  const [snow, swiss, abroad] = parts;
  for (const p of parts) {
    if (p.status === "rejected") console.error("[api/live-conditions]", p.reason);
  }
  if (parts.every((p) => p.status === "rejected")) throw new Error("all sources failed");
  return {
    snow: snow.status === "fulfilled" ? snow.value : [],
    weather: [swiss, abroad].flatMap((p) => (p.status === "fulfilled" ? p.value : [])),
    fetchedAt: new Date().toISOString(),
    date: null,
  };
}

export async function GET(req: Request) {
  // ?date=YYYY-MM-DD: weather of that past day (date filter); otherwise live
  const date = new URL(req.url).searchParams.get("date");
  if (date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  }
  if (date !== null && (date < "1940-01-01" || Date.parse(date) > Date.now())) {
    return Response.json({ error: "date must be between 1940 and today" }, { status: 400 });
  }
  try {
    const data = date ? await loadDay(date) : await loadLive();
    const maxAge = date ? WEEK : HALF_HOUR;
    return Response.json(data, {
      headers: {
        "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}`,
      },
    });
  } catch (err) {
    console.error("[api/live-conditions]", err);
    return Response.json(
      { error: "Failed to load live conditions" },
      { status: 502 },
    );
  }
}
