import { unstable_cache } from "next/cache";
import type {
  LiveConditions,
  SnowStation,
  WeatherPoint,
} from "@/lib/liveConditions";

// Live data: fetch at request time, cache the reduced result for 30 minutes
// (SLF measures every 30 min, the weather model updates hourly).
export const dynamic = "force-dynamic";
const HALF_HOUR = 1800;

const SLF_API = "https://measurement-api.slf.ch/public/api/imis";
const OPEN_METEO = "https://api.open-meteo.com/v1/forecast";
const OPEN_METEO_ARCHIVE = "https://archive-api.open-meteo.com/v1/archive";
const WEEK = 7 * 24 * 3600;
/** ERA5 in the archive lags a few days; younger days come from the forecast API. */
const ARCHIVE_LAG_DAYS = 7;
const HEADERS = { "User-Agent": "ava-dash" };

/** Places across Switzerland for the current weather (name, lat, lon). */
const PLACES: [string, number, number][] = [
  ["Genève", 46.204, 6.143],
  ["Lausanne", 46.52, 6.633],
  ["Neuchâtel", 46.99, 6.931],
  ["La Chaux-de-Fonds", 47.1, 6.83],
  ["Delémont", 47.365, 7.345],
  ["Basel", 47.559, 7.588],
  ["Solothurn", 47.208, 7.537],
  ["Bern", 46.948, 7.447],
  ["Fribourg", 46.806, 7.161],
  ["Bulle", 46.618, 7.057],
  ["Château-d'Œx", 46.474, 7.137],
  ["Les Diablerets", 46.35, 7.16],
  ["Martigny", 46.1, 7.07],
  ["Verbier", 46.096, 7.228],
  ["Sion", 46.233, 7.36],
  ["Zermatt", 46.02, 7.749],
  ["Saas-Fee", 46.11, 7.93],
  ["Brig", 46.316, 7.988],
  ["Leukerbad", 46.38, 7.63],
  ["Gstaad", 46.475, 7.286],
  ["Adelboden", 46.49, 7.56],
  ["Interlaken", 46.686, 7.863],
  ["Grindelwald", 46.624, 8.041],
  ["Meiringen", 46.727, 8.187],
  ["Luzern", 47.05, 8.309],
  ["Engelberg", 46.82, 8.408],
  ["Andermatt", 46.636, 8.594],
  ["Airolo", 46.528, 8.611],
  ["Altdorf", 46.88, 8.644],
  ["Schwyz", 47.02, 8.65],
  ["Zürich", 47.377, 8.54],
  ["Aarau", 47.39, 8.04],
  ["Winterthur", 47.5, 8.72],
  ["Schaffhausen", 47.696, 8.634],
  ["St. Gallen", 47.424, 9.377],
  ["Appenzell", 47.33, 9.41],
  ["Glarus", 47.04, 9.07],
  ["Elm", 46.92, 9.17],
  ["Chur", 46.85, 9.53],
  ["Disentis", 46.7, 8.85],
  ["Arosa", 46.78, 9.68],
  ["Davos", 46.8, 9.84],
  ["Klosters", 46.87, 9.88],
  ["Scuol", 46.8, 10.3],
  ["St. Moritz", 46.498, 9.839],
  ["Poschiavo", 46.32, 10.06],
  ["San Bernardino", 46.46, 9.19],
  ["Bosco Gurin", 46.32, 8.49],
  ["Bellinzona", 46.193, 9.017],
  ["Locarno", 46.17, 8.8],
  ["Lugano", 46.004, 8.951],
];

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
};

async function loadWeather(): Promise<WeatherPoint[]> {
  const params = new URLSearchParams({
    latitude: PLACES.map((p) => p[1]).join(","),
    longitude: PLACES.map((p) => p[2]).join(","),
    current:
      "weather_code,temperature_2m,precipitation,snowfall,wind_speed_10m,is_day",
    models: "meteoswiss_icon_ch1",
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
        name: PLACES[i][0],
        lat: PLACES[i][1],
        lon: PLACES[i][2],
        elevation: d.elevation,
        weatherCode: c.weather_code,
        temperature: c.temperature_2m,
        precipitation: c.precipitation,
        snowfall: c.snowfall,
        windSpeed: c.wind_speed_10m,
        isDay: c.is_day === 1,
        time: c.time,
        daily: false,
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
    latitude: PLACES.map((p) => p[1]).join(","),
    longitude: PLACES.map((p) => p[2]).join(","),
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
        name: PLACES[i][0],
        lat: PLACES[i][1],
        lon: PLACES[i][2],
        elevation: d.elevation,
        weatherCode: code,
        temperature: day.temperature_2m_mean[0] ?? 0,
        precipitation: day.precipitation_sum[0] ?? 0,
        snowfall: day.snowfall_sum[0] ?? 0,
        windSpeed: day.wind_speed_10m_max[0] ?? 0,
        isDay: true,
        time: date,
        daily: true,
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
  ["weather-day-v1"],
  { revalidate: WEEK },
);

// One source failing must not hide the other: each part falls back to [].
// If both fail, throw so the error is not cached.
const loadLive = unstable_cache(
  async (): Promise<LiveConditions> => {
    const [snow, weather] = await Promise.allSettled([loadSnow(), loadWeather()]);
    if (snow.status === "rejected" && weather.status === "rejected") {
      throw new Error(`snow: ${snow.reason}; weather: ${weather.reason}`);
    }
    if (snow.status === "rejected") console.error("[api/live-conditions] snow", snow.reason);
    if (weather.status === "rejected") console.error("[api/live-conditions] weather", weather.reason);
    return {
      snow: snow.status === "fulfilled" ? snow.value : [],
      weather: weather.status === "fulfilled" ? weather.value : [],
      fetchedAt: new Date().toISOString(),
      date: null,
    };
  },
  ["live-conditions-v2"],
  { revalidate: HALF_HOUR, tags: ["live-conditions"] },
);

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
