// Proxy for the SLF snow maps (the maps White Risk shows). The SLF servers only
// allow CORS for some origins, so the browser loads them through this route.
//   /api/snow-map?kind=depth|relative[&date=YYYY-MM-DD] -> encoded image (webp)
//   /api/snow-map?kind=depth|relative&part=scale         -> colour scale (json)
// Past days: snow depth from about 2024, relative snow depth for about the
// last 12 months. Otherwise SLF answers 404 (no data) or 400 (date not allowed),
// which this route passes on.

const SOURCES = {
  depth: {
    image: "https://snow-maps-hs.slf.ch/public/hs/map/HS1D-v2/{date}/encoded",
    scale: "https://snow-maps-hs.slf.ch/public/hs/map/colorscale",
  },
  relative: {
    image: "https://snow-maps-hsrel.slf.ch/public/hsrel/map/HSREL/{date}/encoded",
    scale: "https://snow-maps-hsrel.slf.ch/public/hsrel/map/colorscale",
  },
} as const;

const HALF_HOUR = 1800;
const WEEK = 7 * 24 * 3600;

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const kind = params.get("kind");
  if (kind !== "depth" && kind !== "relative") {
    return Response.json({ error: "kind must be depth or relative" }, { status: 400 });
  }
  const src = SOURCES[kind];
  const isScale = params.get("part") === "scale";
  const date = params.get("date");
  if (date !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return Response.json({ error: "date must be YYYY-MM-DD" }, { status: 400 });
  }
  // A past day's map does not change any more
  const maxAge = date ? WEEK : HALF_HOUR;

  try {
    const res = await fetch(isScale ? src.scale : src.image.replace("{date}", date ?? "current"), {
      headers: { "User-Agent": "ava-dash" },
      next: { revalidate: maxAge },
    });
    if (res.status === 404 || res.status === 400) {
      return Response.json({ error: "No snow map for this date" }, { status: res.status });
    }
    if (!res.ok) throw new Error(`${res.status}`);

    const headers = new Headers({
      "Content-Type": res.headers.get("content-type") ?? (isScale ? "application/json" : "image/webp"),
      "Cache-Control": `public, s-maxage=${maxAge}, stale-while-revalidate=${maxAge}`,
    });
    for (const h of ["ch.slf.snow-maps.extent", "ch.slf.snow-maps.valid-at"]) {
      const v = res.headers.get(h);
      if (v) headers.set(h, v);
    }
    return new Response(await res.arrayBuffer(), { headers });
  } catch (err) {
    console.error("[api/snow-map]", kind, err);
    return Response.json({ error: "Failed to load snow map" }, { status: 502 });
  }
}
