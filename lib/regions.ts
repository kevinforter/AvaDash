/**
 * Regions and places of the accident rows (see lib/accidents.ts).
 *
 * `canton` holds the region code: "VS" for Switzerland, "AT-07" (Bundesland)
 * and "FR-73" (département) abroad, or just the country if the region is
 * unknown. `region` is no use as a name for France: the source gives a massif
 * for 2024/25 and only the département number before that.
 */
type Row = Record<string, string>;

const REGION_NAMES: Record<string, string> = {
  "AT-01": "Burgenland",
  "AT-02": "Kärnten",
  "AT-03": "Niederösterreich",
  "AT-04": "Oberösterreich",
  "AT-05": "Salzburg",
  "AT-06": "Steiermark",
  "AT-07": "Tirol",
  "AT-08": "Vorarlberg",
  "AT-09": "Wien",
  "FR-01": "Ain",
  "FR-04": "Alpes-de-Haute-Provence",
  "FR-05": "Hautes-Alpes",
  "FR-06": "Alpes-Maritimes",
  "FR-09": "Ariège",
  "FR-11": "Aude",
  "FR-15": "Cantal",
  "FR-20": "Corse",
  "FR-25": "Doubs",
  "FR-26": "Drôme",
  "FR-2A": "Corse-du-Sud",
  "FR-2B": "Haute-Corse",
  "FR-31": "Haute-Garonne",
  "FR-38": "Isère",
  "FR-39": "Jura",
  "FR-42": "Loire",
  "FR-43": "Haute-Loire",
  "FR-48": "Lozère",
  "FR-63": "Puy-de-Dôme",
  "FR-64": "Pyrénées-Atlantiques",
  "FR-65": "Hautes-Pyrénées",
  "FR-66": "Pyrénées-Orientales",
  "FR-67": "Bas-Rhin",
  "FR-68": "Haut-Rhin",
  "FR-73": "Savoie",
  "FR-74": "Haute-Savoie",
  "FR-84": "Vaucluse",
  "FR-88": "Vosges",
  "FR-90": "Territoire de Belfort",
  "IT-32-BZ": "Südtirol",
  "IT-32-TN": "Trentino",
};

/** Name of a region code; Swiss cantons keep their short code. */
export function regionLabel(code: string): string {
  return REGION_NAMES[code] ?? code;
}

/** "VS" is a Swiss canton, "FR-73" is not ("FR" alone is Fribourg). */
export function isCanton(code: string): boolean {
  return /^[A-Z]{2}$/.test(code);
}

/** Region codes of a row: several for "OW / LU", none if unknown. */
export function regionCodes(row: Row): string[] {
  const value = row.canton?.trim() ?? "";
  if (row.country === "CH") {
    return value.split("/").map((c) => c.trim().toUpperCase()).filter(Boolean);
  }
  return value.includes("-") ? [value] : [];
}

/** Places of a row: several for "Schattdorf / Erstfeld". */
export function placeNames(row: Row): string[] {
  return (row.municipality ?? "")
    .split(" / ")
    .map((p) =>
      p
        .replace(/\(\?\)/g, "")
        .trim()
        .replace(/^\((.*)\)$/, "$1")
        .replace(/[\s,–-]+$/, ""),
    )
    .filter(Boolean);
}

/** Same key for spellings of one place ("St Etienne", "Saint-Étienne"). */
export function placeKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/œ/g, "oe")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/\bst(?= )/g, "saint")
    .replace(/\bste(?= )/g, "sainte");
}

/** Only Switzerland selected: regions are called cantons. */
export function onlySwitzerland(countries: string[]): boolean {
  return countries.length === 1 && countries[0] === "CH";
}

export interface OptionGroup {
  /** Region code or country code, for headings */
  value: string;
  items: string[];
}

const COUNTRY_ORDER = ["CH", "AT", "FR"];
const byCountry = (a: string, b: string) => {
  const rank = (c: string) => (COUNTRY_ORDER.indexOf(c) + 1 || 99);
  return rank(a) - rank(b) || a.localeCompare(b);
};

/** Region codes in the rows, grouped by country (empty `countries` = all). */
export function regionOptions(rows: Row[], countries: string[]): OptionGroup[] {
  const groups = new Map<string, Set<string>>();
  for (const r of rows) {
    if (countries.length && !countries.includes(r.country)) continue;
    for (const code of regionCodes(r)) {
      if (!groups.has(r.country)) groups.set(r.country, new Set());
      groups.get(r.country)!.add(code);
    }
  }
  return [...groups.entries()]
    .sort(([a], [b]) => byCountry(a, b))
    .map(([value, codes]) => ({
      value,
      items: [...codes].sort((a, b) => regionLabel(a).localeCompare(regionLabel(b))),
    }));
}

/**
 * Places in the rows, grouped by region (by country if the region is unknown).
 * Spellings of one place are merged under the most frequent one. Rows across a
 * border ("OW / LU") don't say which place is where: their places are listed
 * under a region only if no other row settles it.
 */
export function placeOptions(
  rows: Row[],
  countries: string[],
  regions: string[],
): OptionGroup[] {
  const spellings = new Map<string, Map<string, number>>();
  const groups = new Map<string, { country: string; keys: Set<string> }>();
  const placed = new Set<string>();
  const add = (group: string, country: string, key: string) => {
    if (!groups.has(group)) groups.set(group, { country, keys: new Set() });
    groups.get(group)!.keys.add(key);
    placed.add(key);
  };

  const unsettled: { codes: string[]; country: string; key: string }[] = [];
  for (const r of rows) {
    if (countries.length && !countries.includes(r.country)) continue;
    const codes = regionCodes(r);
    if (regions.length && !codes.some((c) => regions.includes(c))) continue;
    for (const name of placeNames(r)) {
      const key = placeKey(name);
      if (!key) continue;
      if (!spellings.has(key)) spellings.set(key, new Map());
      const names = spellings.get(key)!;
      names.set(name, (names.get(name) ?? 0) + 1);
      if (codes.length === 1) add(codes[0], r.country, key);
      else unsettled.push({ codes, country: r.country, key });
    }
  }
  for (const { codes, country, key } of unsettled) {
    if (!placed.has(key)) {
      add(codes.find((c) => regions.includes(c)) ?? codes[0] ?? country, country, key);
    }
  }

  const label = (key: string) =>
    [...spellings.get(key)!.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    )[0][0];
  return [...groups.entries()]
    .sort(
      ([a, ga], [b, gb]) =>
        byCountry(ga.country, gb.country) ||
        regionLabel(a).localeCompare(regionLabel(b)),
    )
    .map(([value, { keys }]) => ({
      value,
      items: [...keys].map(label).sort((a, b) => a.localeCompare(b)),
    }));
}
