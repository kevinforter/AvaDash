/**
 * Image overlays for the live layer of the dashboard map:
 *
 * - Snow maps: SLF snow depth and relative snow depth (the maps White Risk
 *   shows), decoded from the encoded images into the SLF colour scales.
 * - Moving clouds: EUMETSAT Meteosat cloud mask (WMS, every 15 minutes) of the
 *   last hours, turned into white, semi-transparent clouds for an animation.
 *
 * Both are drawn in Web Mercator so they line up with the Leaflet map.
 */

/** Area covered by the clouds (France, Switzerland and Austria plus a margin). */
export const LIVE_BOUNDS: [[number, number], [number, number]] = [
  [40.4, -6.8],
  [52, 18.8],
];

const R = 6378137;
const toMercX = (lon: number) => (R * lon * Math.PI) / 180;
const toMercY = (lat: number) => R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const fromMercY = (y: number) => (Math.atan(Math.exp(y / R)) * 360) / Math.PI - 90;
const fromMercX = (x: number) => (x / R) * (180 / Math.PI);

const X0 = toMercX(LIVE_BOUNDS[0][1]);
const X1 = toMercX(LIVE_BOUNDS[1][1]);
const Y0 = toMercY(LIVE_BOUNDS[0][0]);
const Y1 = toMercY(LIVE_BOUNDS[1][0]);

// ─── SLF snow maps ────────────────────────────────────────────────────────────

export type SnowMapKind = "depth" | "relative";

type ColorScale = { unit: string; steps: { color: string; start: number }[] };

export type SnowMap = {
  kind: SnowMapKind;
  /** Requested day (YYYY-MM-DD), null for the current map */
  date: string | null;
  /** Rendered PNG data URL */
  url: string;
  bounds: [[number, number], [number, number]];
  validAt: Date | null;
  scale: ColorScale;
};

const PALETTE_SIZE = 256;

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * Discrete palette over the value range of the colour scale, the same way
 * White Risk builds it: the first step starts at index 0, the last at 255.
 */
function buildPalette(scale: ColorScale): [number, number, number][] {
  const first = scale.steps[0].start;
  const last = scale.steps[scale.steps.length - 1].start;
  const palette: [number, number, number][] = new Array(PALETTE_SIZE);
  for (const step of scale.steps) {
    const from = last === first ? 0 : Math.floor(((step.start - first) / (last - first)) * (PALETTE_SIZE - 1));
    const rgb = hexToRgb(step.color);
    for (let i = from; i < PALETTE_SIZE; i++) palette[i] = rgb;
  }
  return palette;
}

/**
 * Load an SLF snow map. The image encodes the value in the red channel
 * (0–255 over the colour scale range) and data presence in the blue channel;
 * the extent comes in EPSG:3857 in a response header.
 */
export class SnowMapUnavailable extends Error {}

/** Current snow map, or the one of a past day when `date` (YYYY-MM-DD) is given. */
export async function loadSnowMap(kind: SnowMapKind, date?: string | null): Promise<SnowMap> {
  // Loaded through /api/snow-map (SLF only allows CORS for some origins)
  const [imgRes, scaleRes] = await Promise.all([
    fetch(`/api/snow-map?kind=${kind}${date ? `&date=${date}` : ""}`),
    fetch(`/api/snow-map?kind=${kind}&part=scale`),
  ]);
  // 404: SLF has no map for that day, 400: the day is outside the archive
  if (imgRes.status === 404 || imgRes.status === 400) throw new SnowMapUnavailable(kind);
  if (!imgRes.ok || !scaleRes.ok) throw new Error(`snow map ${kind}: ${imgRes.status}/${scaleRes.status}`);
  const scale = (await scaleRes.json()) as ColorScale;
  const extent = JSON.parse(imgRes.headers.get("ch.slf.snow-maps.extent") ?? "null") as number[] | null;
  if (!Array.isArray(extent) || extent.length !== 4) throw new Error("snow map extent missing");
  const validAtHeader = imgRes.headers.get("ch.slf.snow-maps.valid-at");

  const bitmap = await createImageBitmap(await imgRes.blob());
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no canvas");
  ctx.drawImage(bitmap, 0, 0);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const palette = buildPalette(scale);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 2] < 128) {
      d[i + 3] = 0; // no data (outside Switzerland or no snow)
      continue;
    }
    const idx = Math.min(PALETTE_SIZE - 1, Math.floor((d[i] / 255 + 0.5 / PALETTE_SIZE) * PALETTE_SIZE));
    const [r, g, b] = palette[idx];
    d[i] = r;
    d[i + 1] = g;
    d[i + 2] = b;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const [x0, y0, x1, y1] = extent;
  return {
    kind,
    date: date ?? null,
    url: canvas.toDataURL(),
    bounds: [
      [fromMercY(y0), fromMercX(x0)],
      [fromMercY(y1), fromMercX(x1)],
    ],
    validAt: validAtHeader ? new Date(validAtHeader) : null,
    scale,
  };
}

// ─── Moving clouds (EUMETSAT) ─────────────────────────────────────────────────

const EUMETSAT_WMS = "https://view.eumetsat.int/geoserver/wms";
const CLOUD_STEP_MIN = 15;
/** The newest image is usually published 15–30 minutes after its time. */
const CLOUD_DELAY_MIN = 30;

export type CloudFrame = { time: Date; url: string };

function cloudMaskUrl(time: Date, width: number, height: number): string {
  const params = new URLSearchParams({
    service: "WMS",
    version: "1.3.0",
    request: "GetMap",
    layers: "msg_fes:clm",
    styles: "",
    crs: "EPSG:3857",
    bbox: [X0, Y0, X1, Y1].map((v) => v.toFixed(0)).join(","),
    width: String(width),
    height: String(height),
    format: "image/png",
    time: time.toISOString(),
  });
  return `${EUMETSAT_WMS}?${params}`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`cloud image failed: ${src}`));
    img.src = src;
  });
}

/** Opaque in the middle, transparent at the borders (6% fade on each side). */
function edgeMask(w: number, h: number): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  const fade = (g: CanvasGradient) => {
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(0.06, "rgba(0,0,0,1)");
    g.addColorStop(0.94, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    return g;
  };
  ctx.fillStyle = fade(ctx.createLinearGradient(0, 0, w, 0));
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = "destination-in";
  ctx.fillStyle = fade(ctx.createLinearGradient(0, 0, 0, h));
  ctx.fillRect(0, 0, w, h);
  return c;
}

/**
 * Cloud mask (white = cloud, green/blue = clear land/water) to soft white
 * clouds on transparent background.
 */
function toClouds(img: HTMLImageElement): string | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const src = document.createElement("canvas");
  src.width = w;
  src.height = h;
  const sctx = src.getContext("2d", { willReadFrequently: true });
  if (!sctx) return null;
  sctx.drawImage(img, 0, 0);
  const data = sctx.getImageData(0, 0, w, h);
  for (let i = 0; i < data.data.length; i += 4) {
    const [r, g, b] = [data.data[i], data.data[i + 1], data.data[i + 2]];
    const isCloud = r > 200 && g > 200 && b > 200;
    data.data[i] = 255;
    data.data[i + 1] = 255;
    data.data[i + 2] = 255;
    data.data[i + 3] = isCloud ? 170 : 0;
  }
  sctx.putImageData(data, 0, 0);

  // Dark copy of the mask for a soft shadow, so white clouds show on a light map
  const shadow = document.createElement("canvas");
  shadow.width = w;
  shadow.height = h;
  const shctx = shadow.getContext("2d");
  if (!shctx) return null;
  shctx.drawImage(src, 0, 0);
  shctx.globalCompositeOperation = "source-in";
  shctx.fillStyle = "rgb(51,65,85)";
  shctx.fillRect(0, 0, w, h);

  // Blur the blocky ~4 km pixels into soft clouds
  const out = document.createElement("canvas");
  out.width = w;
  out.height = h;
  const octx = out.getContext("2d");
  if (!octx) return null;
  octx.filter = "blur(3px)";
  octx.globalAlpha = 0.45;
  octx.drawImage(shadow, 0.5, 1);
  octx.filter = "blur(1.5px)";
  octx.globalAlpha = 1;
  octx.drawImage(src, 0, 0);

  // Fade out towards the edges so the image has no hard border
  octx.filter = "none";
  octx.globalCompositeOperation = "destination-in";
  octx.drawImage(edgeMask(w, h), 0, 0);
  return out.toDataURL();
}

/** Cloud frames of the last `count` quarter hours, oldest first. Missing frames are skipped. */
export async function loadCloudFrames(count = 12, width = 960): Promise<CloudFrame[]> {
  const height = Math.round((width * (Y1 - Y0)) / (X1 - X0));
  const step = CLOUD_STEP_MIN * 60 * 1000;
  const newest = Math.floor((Date.now() - CLOUD_DELAY_MIN * 60 * 1000) / step) * step;
  const times = Array.from({ length: count }, (_, i) => new Date(newest - (count - 1 - i) * step));

  const frames = await Promise.all(
    times.map(async (time) => {
      try {
        const img = await loadImage(cloudMaskUrl(time, width, height));
        const url = toClouds(img);
        return url ? { time, url } : null;
      } catch {
        return null;
      }
    }),
  );
  return frames.filter((f): f is CloudFrame => f !== null);
}
