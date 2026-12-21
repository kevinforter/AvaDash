"use client";

import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/components/ui/combobox";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useDayPicker, type DropdownOption } from "react-day-picker";
import { isoDate } from "@/lib/liveConditions";

// ─── Static data derived from the CSV ─────────────────────────────────────────

/** All cantons that appear in the dataset */
export const ALL_CANTONS = [
  "AG",
  "AI",
  "AR",
  "BE",
  "BL",
  "BS",
  "FR",
  "GE",
  "GL",
  "GR",
  "JU",
  "LU",
  "NE",
  "NW",
  "OW",
  "SG",
  "SH",
  "SO",
  "SZ",
  "TG",
  "TI",
  "UR",
  "VD",
  "VS",
  "ZG",
  "ZH",
] as const;

/** Municipalities grouped by canton — subset of common ones from the CSV */
export const MUNICIPALITIES_BY_CANTON: Record<string, string[]> = {
  BE: [
    "Adelboden",
    "Brienz",
    "Diemtigen",
    "Frutigen",
    "Gadmen",
    "Grindelwald",
    "Gsteig",
    "Guttannen",
    "Hasliberg",
    "Kandersteg",
    "Kandergrund",
    "Lenk",
    "Lauterbrunnen",
    "Meiringen",
    "Reichenbach im Kandertal",
    "Rüschegg",
    "Saanen",
    "Schattenhalb",
    "St. Stephan",
    "Zweisimmen",
  ],
  GR: [
    "Arosa",
    "Avers",
    "Bergün/Bravuogn",
    "Bever",
    "Bivio",
    "Celerina/Schlarigna",
    "Churwalden",
    "Davos",
    "Disentis/Mustér",
    "Felsberg",
    "Flims",
    "Furna",
    "Guarda",
    "Klosters",
    "Klosters-Serneus",
    "Laax",
    "Langwies",
    "Luzein",
    "Medel (Lucmagn)",
    "Molinis",
    "Mulegns",
    "Nufenen",
    "Pontresina",
    "Poschiavo",
    "Ramosch",
    "Riom",
    "Safien",
    "Samedan",
    "Samnaun",
    "S-chanf",
    "Scuol",
    "Silvaplana",
    "Sils im Engadin/Segl",
    "Splügen",
    "St. Antönien",
    "St. Moritz",
    "Stampa",
    "Sufers",
    "Sur",
    "Susch",
    "Tavetsch/Tujetsch",
    "Trun",
    "Tschiertschen",
    "Vals",
    "Vaz/Obervaz",
    "Zernez",
    "Zuoz",
  ],
  VS: [
    "Albinen",
    "Anniviers",
    "Ayent",
    "Ayer",
    "Bagnes",
    "Binn",
    "Blatten",
    "Blitzingen",
    "Bourg-Saint-Pierre",
    "Chandolin",
    "Conthey",
    "Embd",
    "Evolène",
    "Ferden",
    "Fiesch",
    "Fieschertal",
    "Fully",
    "Goppisberg",
    "Grengiols",
    "Grimentz",
    "Hérémence",
    "Inden / Leukerbad",
    "Isérables",
    "Kippel",
    "Leytron",
    "Liddes",
    "Martigny-Combe",
    "Monthey",
    "Münster",
    "Naters",
    "Nax",
    "Nendaz",
    "Oberems",
    "Oberwald",
    "Orsières",
    "Randa",
    "Randogne",
    "Reckingen",
    "Ried bei Brig",
    "Riddes",
    "Saas-Almagell",
    "Saas-Balen",
    "Saas-Fee",
    "Saas-Grund",
    "Saint-Jean",
    "Saint-Luc",
    "Saillon",
    "Salvan",
    "Simplon",
    "St. Niklaus",
    "Täsch",
    "Termen",
    "Törbel",
    "Trient",
    "Ulrichen",
    "Unterbäch",
    "Val d'Illiez",
    "Visperterminen",
    "Zermatt",
    "Zwischbergen",
  ],
  UR: [
    "Airolo",
    "Andermatt",
    "Bürglen",
    "Erstfeld",
    "Göschenen",
    "Gurtnellen",
    "Hospental",
    "Isenthal",
    "Realp",
    "Schattdorf",
    "Silenen",
    "Sisikon",
    "Spiringen",
    "Unterschächen",
    "Wassen",
  ],
  TI: [
    "Airolo",
    "Anzonico",
    "Aquila",
    "Bedretto",
    "Brissago",
    "Capriasca",
    "Centovalli",
    "Cevio",
    "Faido",
    "Frasco",
    "Leontica",
    "Loco",
    "Olivone",
    "Prugiasco",
    "Quinto",
    "Vergeletto",
  ],
  SG: [
    "Alt St. Johann",
    "Amden",
    "Bad Ragaz",
    "Flums",
    "Gams",
    "Grabs",
    "Hundwil",
    "Mels",
    "Pfäfers",
    "Quarten",
    "Schwende",
    "Walenstadt",
    "Wildhaus",
  ],
  VD: [
    "Bex",
    "Château-d'Œx",
    "Gingins",
    "Lavey-Morcles",
    "Leysin",
    "Montreux",
    "Ollon",
    "Ormont-Dessous",
    "Ormont-Dessus",
    "Rougemont",
    "Vallorbe",
    "Veytaux",
  ],
  NW: ["Beckenried", "Engelberg", "Isenthal", "Oberdorf", "Wolfenschiessen"],
  OW: ["Alpnach", "Engelberg", "Giswil", "Kerns", "Lungern", "Sachseln"],
  GL: [
    "Braunwald",
    "Elm",
    "Ennenda",
    "Glarus Nord",
    "Glarus Süd",
    "Haslen",
    "Linthal",
    "Matt",
    "Schwanden",
    "Schwände",
  ],
  SZ: [
    "Arth",
    "Ingenbohl",
    "Innerthal",
    "Morschach",
    "Muotathal",
    "Oberiberg",
    "Riemenstalden",
    "Schwyz",
  ],
  FR: [
    "Charmey",
    "Estavannens",
    "Grandvillard",
    "Gruyères",
    "Jaun",
    "Plaffeien",
  ],
  LU: ["Flühli", "Marbach", "Schwarzenberg"],
  AI: ["Schwende"],
  AR: ["Hundwil", "Urnäsch"],
  ZH: [],
  AG: [],
  BL: [],
  BS: [],
  GE: [],
  JU: [],
  NE: [],
  SH: [],
  SO: [],
  TG: [],
  ZG: [],
};

export const ALL_ACTIVITIES = [
  "tour",
  "offpiste",
  "transportation.corridor",
  "building",
] as const;

export const DANGER_LEVELS = [0, 1, 2, 3, 4, 5] as const;

/** Countries of the data product lawinenunfaelle (CH: SLF, AT: Euregio, FR: ANENA) */
export const ALL_COUNTRIES = [
  { code: "CH", label: "Switzerland" },
  { code: "AT", label: "Austria" },
  { code: "FR", label: "France" },
] as const;

export interface MapFilters {
  /** ISO country codes; empty = all */
  countries: string[];
  cantons: string[];
  municipalities: string[];
  activities: string[];
  dangerLevels: number[];
  dateFrom: Date | undefined;
  dateTo: Date | undefined;
}

export const DEFAULT_FILTERS: MapFilters = {
  countries: ["CH"],
  cantons: [],
  municipalities: [],
  activities: [],
  dangerLevels: [],
  dateFrom: undefined,
  dateTo: undefined,
};

// ─── Component ────────────────────────────────────────────────────────────────

interface MapFilterPanelProps {
  filters: MapFilters;
  onChange: (filters: MapFilters) => void;
  className?: string;
  /** Days (YYYY-MM-DD) with accidents; the single-day picker greys out the rest */
  accidentDays?: Set<string>;
}

export function MapFilterPanel({
  filters,
  onChange,
  className,
  accidentDays,
}: MapFilterPanelProps) {
  const [portalContainer, setPortalContainer] =
    React.useState<HTMLElement | null>(null);

  const cantonAnchor = useComboboxAnchor();
  const activityAnchor = useComboboxAnchor();

  // "Single day": one picker that sets From and To to the same day
  const sameDay =
    !!filters.dateFrom &&
    !!filters.dateTo &&
    filters.dateFrom.toDateString() === filters.dateTo.toDateString();
  const [singleDay, setSingleDay] = React.useState(sameDay);

  /** Build municipality groups filtered to selected cantons (or all if none) */
  const municipalityGroups = React.useMemo(() => {
    const cantonsToShow =
      filters.cantons.length > 0
        ? filters.cantons
        : Object.keys(MUNICIPALITIES_BY_CANTON);
    return cantonsToShow
      .filter((c) => MUNICIPALITIES_BY_CANTON[c]?.length)
      .map((canton) => ({
        value: canton,
        items: MUNICIPALITIES_BY_CANTON[canton] ?? [],
      }));
  }, [filters.cantons]);

  const muniAnchor = useComboboxAnchor();

  function reset() {
    onChange({ ...DEFAULT_FILTERS });
  }

  return (
    <div className={cn("grid gap-6 py-2", className)} ref={setPortalContainer}>
      {/* ── Countries ── */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium">Country</Label>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {ALL_COUNTRIES.map(({ code, label }) => (
            <label
              key={code}
              className="flex items-center gap-2 cursor-pointer text-sm select-none"
            >
              <Checkbox
                checked={filters.countries.includes(code)}
                onCheckedChange={(checked) => {
                  const next = checked
                    ? [...filters.countries, code]
                    : filters.countries.filter((c) => c !== code);
                  // Cantons and municipalities only exist in Switzerland
                  const ch = next.length === 0 || next.includes("CH");
                  onChange({
                    ...filters,
                    countries: next,
                    ...(ch ? {} : { cantons: [], municipalities: [] }),
                  });
                }}
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* ── Cantons ── */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium">Canton</Label>
        <Combobox
          multiple
          autoHighlight
          items={[...ALL_CANTONS]}
          value={filters.cantons}
          onValueChange={(v) =>
            onChange({ ...filters, cantons: v as string[], municipalities: [] })
          }
        >
          <ComboboxChips ref={cantonAnchor} className="w-full">
            <ComboboxValue>
              {(values) => (
                <React.Fragment>
                  {(values as string[]).map((v) => (
                    <ComboboxChip key={v}>{v}</ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    placeholder={
                      filters.cantons.length === 0 ? "All cantons…" : ""
                    }
                  />
                </React.Fragment>
              )}
            </ComboboxValue>
          </ComboboxChips>
          <ComboboxContent anchor={cantonAnchor} container={portalContainer}>
            <ComboboxEmpty>No cantons found.</ComboboxEmpty>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {/* ── Municipality (grouped by canton) ── */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium">Municipality</Label>
        <Combobox
          multiple
          autoHighlight
          items={municipalityGroups}
          value={filters.municipalities}
          onValueChange={(v) =>
            onChange({ ...filters, municipalities: v as string[] })
          }
        >
          <ComboboxChips ref={muniAnchor} className="w-full">
            <ComboboxValue>
              {(values) => (
                <React.Fragment>
                  {(values as string[]).map((v) => (
                    <ComboboxChip key={v}>{v}</ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    placeholder={
                      filters.municipalities.length === 0
                        ? "All municipalities…"
                        : ""
                    }
                  />
                </React.Fragment>
              )}
            </ComboboxValue>
          </ComboboxChips>
          <ComboboxContent anchor={muniAnchor} container={portalContainer}>
            <ComboboxEmpty>No municipalities found.</ComboboxEmpty>
            <ComboboxList>
              {(group: { value: string; items: string[] }) => (
                <ComboboxGroup key={group.value} items={group.items}>
                  <ComboboxLabel>{group.value}</ComboboxLabel>
                  <ComboboxCollection>
                    {(item: string) => (
                      <ComboboxItem key={item} value={item}>
                        {item}
                      </ComboboxItem>
                    )}
                  </ComboboxCollection>
                </ComboboxGroup>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {/* ── Activity ── */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium">Activity</Label>
        <Combobox
          multiple
          autoHighlight
          items={[...ALL_ACTIVITIES]}
          value={filters.activities}
          onValueChange={(v) =>
            onChange({ ...filters, activities: v as string[] })
          }
        >
          <ComboboxChips ref={activityAnchor} className="w-full">
            <ComboboxValue>
              {(values) => (
                <React.Fragment>
                  {(values as string[]).map((v) => (
                    <ComboboxChip key={v}>{v}</ComboboxChip>
                  ))}
                  <ComboboxChipsInput
                    placeholder={
                      filters.activities.length === 0 ? "All activities…" : ""
                    }
                  />
                </React.Fragment>
              )}
            </ComboboxValue>
          </ComboboxChips>
          <ComboboxContent anchor={activityAnchor} container={portalContainer}>
            <ComboboxEmpty>No activities found.</ComboboxEmpty>
            <ComboboxList>
              {(item: string) => (
                <ComboboxItem key={item} value={item}>
                  {item}
                </ComboboxItem>
              )}
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
      </div>

      {/* ── Date range ── */}
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">
            {singleDay ? "Date" : "Date range"}
          </Label>
          <label className="flex items-center gap-2 cursor-pointer text-sm select-none">
            <Checkbox
              checked={singleDay}
              onCheckedChange={(checked) => {
                const on = checked === true;
                setSingleDay(on);
                // Switching to a single day keeps the start date as that day
                if (on && filters.dateFrom) {
                  onChange({ ...filters, dateTo: filters.dateFrom });
                } else if (on && filters.dateTo) {
                  onChange({ ...filters, dateFrom: filters.dateTo });
                }
              }}
            />
            Single day
          </label>
        </div>
        <div className="flex gap-2 flex-wrap">
          {singleDay ? (
            <DatePickerButton
              label="Day"
              availableDays={accidentDays}
              date={filters.dateFrom}
              onSelect={(d) => onChange({ ...filters, dateFrom: d, dateTo: d })}
            />
          ) : (
            <>
              <DatePickerButton
                label="From"
                date={filters.dateFrom}
                onSelect={(d) => onChange({ ...filters, dateFrom: d })}
              />
              <DatePickerButton
                label="To"
                date={filters.dateTo}
                onSelect={(d) => onChange({ ...filters, dateTo: d })}
              />
            </>
          )}
        </div>
      </div>

      {/* ── Danger levels ── */}
      <div className="grid gap-2">
        <Label className="text-sm font-medium">Danger level</Label>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {DANGER_LEVELS.map((level) => (
            <label
              key={level}
              className="flex items-center gap-2 cursor-pointer text-sm select-none"
            >
              <Checkbox
                checked={filters.dangerLevels.includes(level)}
                onCheckedChange={(checked) => {
                  const next = checked
                    ? [...filters.dangerLevels, level]
                    : filters.dangerLevels.filter((l) => l !== level);
                  onChange({ ...filters, dangerLevels: next });
                }}
              />
              <span className="flex items-center gap-1">
                <DangerBadge level={level} />
                {level === 0 ? "NONE" : `Level ${level}`}
              </span>
            </label>
          ))}
        </div>
      </div>

      {/* ── Reset ── */}
      <Button
        variant="destructive"
        size="sm"
        onClick={reset}
        className="w-full"
      >
        Reset all filters
      </Button>
    </div>
  );
}

// ─── Small helpers ─────────────────────────────────────────────────────────────

/** Years and months (YYYY-MM) that contain at least one of `days`. */
function daySpans(days: Set<string> | undefined) {
  if (!days) return null;
  const years = new Set<number>();
  const months = new Set<string>();
  let latest = "";
  for (const d of days) {
    years.add(Number(d.slice(0, 4)));
    months.add(d.slice(0, 7));
    if (d > latest) latest = d;
  }
  return { years, months, latest };
}

type DaySpans = NonNullable<ReturnType<typeof daySpans>>;
const DaySpansContext = React.createContext<DaySpans | null>(null);

/** Year dropdown that greys out years without accidents. */
function DataYearsDropdown(props: React.ComponentProps<"select"> & { options?: DropdownOption[] }) {
  const spans = React.useContext(DaySpansContext);
  const { components } = useDayPicker();
  const options = props.options?.map((o) => ({
    ...o,
    disabled: o.disabled || (!!spans && !spans.years.has(o.value)),
  }));
  return <components.Dropdown {...(props as React.ComponentProps<typeof components.Dropdown>)} options={options} />;
}

/** Month dropdown that greys out months without accidents in the shown year. */
function DataMonthsDropdown(props: React.ComponentProps<"select"> & { options?: DropdownOption[] }) {
  const spans = React.useContext(DaySpansContext);
  const { components, months } = useDayPicker();
  const year = months[0]?.date.getFullYear();
  const options = props.options?.map((o) => ({
    ...o,
    disabled:
      o.disabled ||
      (!!spans && !spans.months.has(`${year}-${String(o.value + 1).padStart(2, "0")}`)),
  }));
  return <components.Dropdown {...(props as React.ComponentProps<typeof components.Dropdown>)} options={options} />;
}

function DatePickerButton({
  label,
  date,
  onSelect,
  availableDays,
}: {
  label: string;
  date: Date | undefined;
  onSelect: (d: Date | undefined) => void;
  /** When given, only these days (YYYY-MM-DD) can be picked */
  availableDays?: Set<string>;
}) {
  const spans = React.useMemo(() => daySpans(availableDays), [availableDays]);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className="flex-1 min-w-[120px] justify-start font-normal text-left"
        >
          <CalendarIcon className="mr-2 size-4 opacity-50" />
          {date ? (
            format(date, "dd MMM yyyy")
          ) : (
            <span className="text-muted-foreground">{label}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <DaySpansContext.Provider value={spans}>
          <Calendar
            mode="single"
            selected={date}
            onSelect={onSelect}
            defaultMonth={
              date ?? (spans?.latest ? new Date(`${spans.latest}T00:00:00`) : undefined)
            }
            captionLayout="dropdown"
            fromYear={1936}
            toYear={new Date().getFullYear()}
            {...(availableDays && {
              disabled: (d: Date) => !availableDays.has(isoDate(d)),
              components: {
                YearsDropdown: DataYearsDropdown,
                MonthsDropdown: DataMonthsDropdown,
              },
            })}
          />
        </DaySpansContext.Provider>
      </PopoverContent>
    </Popover>
  );
}

const dangerColors: Record<number, string> = {
  0: "bg-[#9ca3af]",
  1: "bg-[#C8E8A9]",
  2: "bg-[#FEFF91]",
  3: "bg-[#FDE091]",
  4: "bg-[#FC7F90]",
  5: "bg-[#66001a]",
};

function DangerBadge({ level }: { level: number }) {
  return (
    <span
      className={cn(
        "inline-block size-2.5 rounded-full",
        dangerColors[level] ?? "bg-gray-400",
      )}
    />
  );
}
