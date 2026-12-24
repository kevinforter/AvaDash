import { placeKey, placeNames, regionCodes } from "@/lib/regions";

/**
 * Where the map zooms to for a filter selection.
 *
 * Swiss cantons and places are framed by their accidents. Most French
 * accidents have no coordinates, so countries and regions abroad use fixed
 * extents instead, and a place without coordinates uses its region's.
 */
type Row = Record<string, string>;

/** [south, west, north, east] in degrees */
export type Bounds = [number, number, number, number];

// Extents from Natural Earth 1:10m admin-1 (public domain), rounded
const COUNTRY_BOUNDS: Record<string, Bounds> = {
  CH: [45.82, 5.95, 47.8, 10.47],
  AT: [46.38, 9.52, 49.01, 17.15],
  FR: [41.37, -5.13, 51.09, 9.56],
  IT: [45.68, 10.37, 47.09, 12.47], // only South Tyrol and Trentino are covered
};

const REGION_BOUNDS: Record<string, Bounds> = {
  "AT-01": [46.84, 16, 48.11, 17.15], // Burgenland
  "AT-02": [46.38, 12.63, 47.14, 15.11], // Kärnten
  "AT-03": [47.44, 14.43, 49.01, 17.06], // Niederösterreich
  "AT-04": [47.47, 12.74, 48.77, 14.98], // Oberösterreich
  "AT-05": [46.95, 12.08, 48.03, 13.94], // Salzburg
  "AT-06": [46.61, 13.57, 47.83, 16.15], // Steiermark
  "AT-07": [46.65, 10.08, 47.73, 12.95], // Tirol
  "AT-08": [46.85, 9.52, 47.59, 10.21], // Vorarlberg
  "AT-09": [48.14, 16.19, 48.33, 16.57], // Wien
  "FR-01": [45.64, 4.75, 46.51, 6.14], // Ain
  "FR-04": [43.67, 5.5, 44.66, 6.95], // Alpes-de-Haute-Provence
  "FR-05": [44.19, 5.43, 45.12, 7.06], // Hautes-Alpes
  "FR-06": [43.48, 6.64, 44.35, 7.69], // Alpes-Maritimes
  "FR-09": [42.57, 0.83, 43.31, 2.17], // Ariège
  "FR-11": [42.65, 1.7, 43.44, 3.24], // Aude
  "FR-15": [44.62, 2.06, 45.48, 3.37], // Cantal
  "FR-20": [41.37, 8.55, 43.02, 9.56], // Corse
  "FR-25": [46.56, 5.7, 47.56, 7.04], // Doubs
  "FR-26": [44.12, 4.66, 45.34, 5.83], // Drôme
  "FR-2A": [41.37, 8.55, 42.39, 9.4], // Corse-du-Sud
  "FR-2B": [41.83, 8.57, 43.02, 9.56], // Haute-Corse
  "FR-31": [42.68, 0.44, 43.92, 2.05], // Haute-Garonne
  "FR-38": [44.71, 4.76, 45.88, 6.37], // Isère
  "FR-39": [46.26, 5.25, 47.29, 6.21], // Jura
  "FR-42": [45.24, 3.67, 46.28, 4.77], // Loire
  "FR-43": [44.75, 3.1, 45.42, 4.48], // Haute-Loire
  "FR-48": [44.11, 2.98, 44.96, 3.99], // Lozère
  "FR-63": [45.29, 2.4, 46.26, 3.97], // Puy-de-Dôme
  "FR-64": [42.77, -1.8, 43.59, 0.02], // Pyrénées-Atlantiques
  "FR-65": [42.67, -0.32, 43.61, 0.64], // Hautes-Pyrénées
  "FR-66": [42.33, 1.71, 42.91, 3.18], // Pyrénées-Orientales
  "FR-67": [48.12, 6.98, 49.07, 8.2], // Bas-Rhin
  "FR-68": [47.42, 6.87, 48.3, 7.62], // Haut-Rhin
  "FR-73": [45.05, 5.6, 45.94, 7.16], // Savoie
  "FR-74": [45.68, 5.82, 46.46, 7.02], // Haute-Savoie
  "FR-84": [43.67, 4.66, 44.43, 5.75], // Vaucluse
  "FR-88": [47.82, 5.42, 48.52, 7.21], // Vosges
  "FR-90": [47.43, 6.76, 47.82, 7.15], // Territoire de Belfort
  "IT-32-BZ": [46.22, 10.37, 47.09, 12.47], // Südtirol
  "IT-32-TN": [45.68, 10.46, 46.53, 11.97], // Trentino
};

function union(boxes: Bounds[]): Bounds | null {
  if (boxes.length === 0) return null;
  return boxes.reduce((a, b) => [
    Math.min(a[0], b[0]),
    Math.min(a[1], b[1]),
    Math.max(a[2], b[2]),
    Math.max(a[3], b[3]),
  ]);
}

/** Start zone of a row, or null if the source gives none. */
export function rowPoint(row: Row): { lat: number; lng: number } | null {
  const lat = parseFloat(row["start.zone.coordinates.latitude"] || "");
  const lng = parseFloat(row["start.zone.coordinates.longitude"] || "");
  return isNaN(lat) || isNaN(lng) || lng === 0 || lat === 0 ? null : { lat, lng };
}

function pointBoxes(rows: Row[]): Bounds[] {
  return rows.flatMap((r) => {
    const p = rowPoint(r);
    return p ? [[p.lat, p.lng, p.lat, p.lng] as Bounds] : [];
  });
}

/** Extent of a region abroad, or of its country if the region is not listed. */
function regionBox(code: string): Bounds[] {
  const box = REGION_BOUNDS[code] ?? COUNTRY_BOUNDS[code.slice(0, 2)];
  return box ? [box] : [];
}

/**
 * Extent of the most specific selection: places, else regions, else countries.
 * `rows` are the filtered accidents. Null if nothing of it can be located.
 */
export function selectionBounds(
  { countries, cantons, municipalities }: {
    countries: string[];
    cantons: string[];
    municipalities: string[];
  },
  rows: Row[],
): Bounds | null {
  if (municipalities.length) {
    return union(
      municipalities.flatMap((name) => {
        const key = placeKey(name);
        const own = rows.filter((r) => placeNames(r).some((p) => placeKey(p) === key));
        const points = pointBoxes(own);
        if (points.length) return points;
        return own
          .filter((r) => r.country !== "CH")
          .flatMap((r) => regionCodes(r).flatMap(regionBox));
      }),
    );
  }
  if (cantons.length) {
    return union(
      cantons.flatMap((code) =>
        code.includes("-")
          ? regionBox(code)
          : pointBoxes(rows.filter((r) => regionCodes(r).includes(code))),
      ),
    );
  }
  return union(countries.flatMap((c) => (COUNTRY_BOUNDS[c] ? [COUNTRY_BOUNDS[c]] : [])));
}
