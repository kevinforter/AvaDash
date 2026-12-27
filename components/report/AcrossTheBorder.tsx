"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, Variants } from "motion/react";
import { UnlockButton } from "@/components/dashboard/UnlockButton";
import SectionEyebrow from "@/components/sections/SectionEyebrow";
import {
  AlpsComparisonChart,
  BorderRegionsChart,
  BorderStats,
  BorderSummaryTable,
  BorderWintersChart,
  CountryShareBars,
  WINDOW_LABEL,
  borderStats,
} from "@/components/report/BorderCharts";
import { AccidentRow, fetchAccidents, fetchUnlockState } from "@/lib/accidents";

const PROSE = "text-lg leading-relaxed text-muted-foreground";
const CAPTION =
  "font-mono text-[10px] uppercase tracking-widest text-muted-foreground";

/** Section 11: published figures for everyone, accident rows once unlocked. */
export default function AcrossTheBorder({ fadeUp }: { fadeUp: Variants }) {
  const [unlock, setUnlock] = useState<{ unlocked: boolean; email: string | null }>({
    unlocked: false,
    email: null,
  });
  const [rows, setRows] = useState<AccidentRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetchUnlockState().then(setUnlock);
  }, []);

  useEffect(() => {
    if (!unlock.unlocked) return;
    let stale = false;
    fetchAccidents({ scope: "all" })
      .then((r) => !stale && setRows(r))
      .catch((err) => {
        console.error(err);
        if (!stale) setFailed(true);
      });
    return () => {
      stale = true;
    };
  }, [unlock.unlocked]);

  const stats = useMemo(() => (rows ? borderStats(rows) : null), [rows]);

  const onUnlockChange = (unlocked: boolean) => {
    setRows(null);
    setFailed(false);
    if (unlocked) fetchUnlockState().then(setUnlock);
    else setUnlock({ unlocked: false, email: null });
  };

  return (
    <div className="w-full space-y-3 text-left">
      <div id="section-11" className="h-px scroll-mt-24" aria-hidden />
      <SectionEyebrow index="11" label="Austria & France" />
      <motion.h2
        className="text-4xl font-bold tracking-tight font-playfair-display"
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
        variants={fadeUp}
      >
        Across the Border
      </motion.h2>
      <p className={`${PROSE} first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground`}>
        Ten sections have stopped at the Swiss border. The snow does not. In
        February 1999 one stormy month killed twelve people in Montroc above
        Chamonix, twelve in Evol&egrave;ne in Valais, and 38 in Galt&uuml;r and
        Valzur in Tyrol. So how does Switzerland&apos;s record look next to its
        neighbours&apos;? The most careful answer is a joint study by the
        Alpine warning services, which counted avalanche deaths by the same
        rules in every country from 1970 to 2015.
      </p>
      <div className="space-y-3 py-2">
        <AlpsComparisonChart />
        <p className={CAPTION}>
          Mean avalanche deaths per year, 1970&ndash;2015 &middot; solid:
          uncontrolled terrain (mostly recreation) &middot; pale: villages and
          roads &middot; Techel et al. (2016), Table 2
        </p>
      </div>
      <p className={PROSE}>
        The three countries are almost level: 27.3 deaths a year in the French
        Alps, 26.3 in Austria and 26.1 in Switzerland, together about three
        quarters of the 103 in the whole Alps. Where people died differs more.
        In Austria{" "}
        <span className="font-playfair-display italic text-foreground">
          24% of the victims
        </span>{" "}
        were caught in villages or on roads, against 13% in Switzerland and 11%
        in the French Alps. Across the Alps that kind of death has become rare:
        the share in uncontrolled terrain rose from 72% to 97% over the period.
        The French figure leaves out the Pyrenees, which add two to three
        deaths a year.
      </p>

      <div className="flex items-center gap-4 border-y border-foreground/20 py-4">
        <UnlockButton
          unlocked={unlock.unlocked}
          email={unlock.email}
          onChange={onUnlockChange}
        />
        <p className="text-sm text-muted-foreground">
          {unlock.unlocked
            ? "Unlocked: the comparison below uses the French and Austrian accident records. They are not openly licensed, so please don't pass the figures on."
            : "The accident-by-accident comparison uses French (ANENA) and older Austrian (LAWIS) records that are not openly licensed. Registered accounts can unlock it here."}
        </p>
      </div>

      {unlock.unlocked &&
        (failed || (stats && !stats.complete) ? (
          <p className={CAPTION}>
            The French and Austrian records are unavailable right now.
          </p>
        ) : stats ? (
          <Comparison stats={stats} />
        ) : (
          <p className={CAPTION}>Loading the French and Austrian records…</p>
        ))}

      <p className={CAPTION}>
        Sources:{" "}
        <a
          href="https://doi.org/10.5194/gh-71-147-2016"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4 hover:text-foreground"
        >
          Techel et al. (2016), Geographica Helvetica 71
        </a>{" "}
        (CC BY 3.0)
        {unlock.unlocked &&
          ", SLF avalanche accident database, avalanche.report / LAWIS (Tyrol, Carinthia), ANENA (France)"}
        .
      </p>
    </div>
  );
}

function Comparison({ stats }: { stats: BorderStats }) {
  const [ch, at, fr] = stats.summary;
  const p = (v: number) => `${v.toFixed(0)}%`;
  const m = (v: number | null) => (v === null ? "…" : `${Math.round(v)} m`);
  const top = stats.regions[0];
  const topFr = stats.regions.filter((r) => r.country === "FR").slice(0, 2);
  const topFrShare =
    (topFr.reduce((s, r) => s + r.count, 0) / fr.accidents) * 100;
  const considerable = stats.danger[2].values;
  const high = stats.danger[3].values;

  return (
    <div className="space-y-3">
      <p className={PROSE}>
        Accident by accident, the archives overlap in the winters{" "}
        {WINDOW_LABEL}. In that time they hold {ch.accidents} fatal accidents
        in Switzerland, {fr.accidents} in France and {at.accidents} in Tyrol
        and Carinthia. The Austrian number is not a national one: the other
        federal states do not report to this archive.
      </p>
      <div className="h-[320px] w-full sm:h-[340px]">
        <BorderWintersChart rows={stats.winters} />
      </div>
      <p className={CAPTION}>
        Fatal accidents per winter, 5-winter mean &middot; hover for single
        winters
      </p>
      <div className="pt-2">
        <BorderSummaryTable rows={stats.summary} />
      </div>
      <p className={PROSE}>
        Half of the accidents with a known elevation started above{" "}
        {m(ch.medianElevation)} in Switzerland, {m(at.medianElevation)} in Tyrol
        and Carinthia and {m(fr.medianElevation)} in France. Ski touring
        accounts for {p(ch.touring)} of the Swiss accidents, {p(at.touring)} of
        the Austrian and {p(fr.touring)} of the French ones; off-piste riding
        for {p(ch.offpiste)}, {p(at.offpiste)} and {p(fr.offpiste)}.
      </p>
      <div className="grid w-full grid-cols-1 gap-8 pt-2 md:grid-cols-2">
        <div className="space-y-3">
          <CountryShareBars rows={stats.activity} />
          <p className={CAPTION}>
            Activity, share of fatal accidents &middot; the SLF has no separate
            class for mountaineering
          </p>
        </div>
        <div className="space-y-3">
          <BorderRegionsChart regions={stats.regions} />
          <p className={CAPTION}>
            Fatal accidents by region, Austria and France, top eight
          </p>
        </div>
      </div>
      <p className={PROSE}>
        As in Section 05, the accidents cluster.{" "}
        {top && (
          <>
            {top.name} has the most of any region, with {top.count}.{" "}
          </>
        )}
        In France, {topFr.map((r) => r.name).join(" and ")} together hold{" "}
        {p(topFrShare)} of the fatal accidents. These are counts, not risks:
        nobody knows how many people were out on the slopes in each region.
      </p>
      {considerable.length > 1 && (
        <>
          <div className="space-y-3 pt-2">
            <CountryShareBars rows={stats.danger} />
            <p className={CAPTION}>
              Forecast danger level at the time of the accident, share of rated
              accidents &middot; countries with too few ratings left out
            </p>
          </div>
          <p className={PROSE}>
            Section 08 found most Swiss accidents at &ldquo;Considerable&rdquo;.
            Over these winters its share is{" "}
            {considerable
              .map((v) => `${p(v.share)} in ${v.country === "CH" ? "Switzerland" : v.country === "FR" ? "France" : "Tyrol and Carinthia"}`)
              .join(" and ")}
            , while &ldquo;High&rdquo; stands at{" "}
            {high.map((v) => p(v.share)).join(" and ")}. The five levels are
            shared across the Alps, but each service decides on its own when to
            issue them, so part of any difference may come from the bulletin
            and not from the people on the slope.
          </p>
        </>
      )}
    </div>
  );
}
