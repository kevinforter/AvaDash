// Proxy for the SLF snow maps (the maps White Risk shows). The SLF servers only
// allow CORS for some origins, so the browser loads them through this route.
//   /api/snow-map?kind=depth|relative            -> encoded image (webp)
//   /api/snow-map?kind=depth|relative&part=scale -> colour scale (json)

const SOURCES = {
  depth: {
    image: "https://snow-maps-hs.slf.ch/public/hs/map/HS1D-v2/current/encoded",
    scale: "https://snow-maps-hs.slf.ch/public/hs/map/colorscale",
  },
  relative: {
    image: "https://snow-maps-hsrel.slf.ch/public/hsrel/map/HSREL/current/encoded",
    scale: "https://snow-maps-hsrel.slf.ch/public/hsrel/map/colorscale",
  },
} as const;

const HALF_HOUR = 1800;

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const kind = params.get("kind");
  if (kind !== "depth" && kind !== "relative") {
    return Response.json({ error: "kind must be depth or relative" }, { status: 400 });
  }
  const src = SOURCES[kind];
  const isScale = params.get("part") === "scale";

  try {
    const res = await fetch(isScale ? src.scale : src.image, {
      headers: { "User-Agent": "ava-dash" },
      next: { revalidate: HALF_HOUR },
    });
    if (!res.ok) throw new Error(`${res.status}`);

    const headers = new Headers({
      "Content-Type": res.headers.get("content-type") ?? (isScale ? "application/json" : "image/webp"),
      "Cache-Control": `public, s-maxage=${HALF_HOUR}, stale-while-revalidate=${HALF_HOUR}`,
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
