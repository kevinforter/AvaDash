"use client";

import React, { useEffect, useMemo, useState } from "react";
import * as d3 from "d3";
import { useRouter } from "next/navigation";
import { ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { setNavDirection } from "@/lib/navDirection";
import BlurText from "@/components/BlurText";
import DispatchMeta from "@/components/sections/DispatchMeta";
import SectionEyebrow from "@/components/sections/SectionEyebrow";
import TrendLineChart from "@/components/report/TrendLineChart";
import DotMatrixChart from "@/components/report/DotMatrixChart";
import ContextBarChart from "@/components/report/ContextBarChart";
import AltitudeOverlay from "@/components/report/AltitudeOverlay";
import CantonBubbleChart from "@/components/report/CantonBubbleChart";
import SwitzerlandMountainMap, {
  PEAKS,
  PeakCard,
} from "@/components/report/SwitzerlandMountainMap";
import ActivityCompositionChart from "@/components/report/ActivityCompositionChart";
import { CANTON_NAMES } from "@/lib/cantons";

export default function ReportPage() {
  const router = useRouter();
  const [rawData, setRawData] = useState<any[]>([]);
  const [skiData, setSkiData] = useState<any[]>([]);

  useEffect(() => {
    d3.csv("/avalanche_accidents_fatal_switzerland_since_1936.csv").then(
      setRawData,
    );
    d3.csv("/schweiz_bevoelkerung_ski_sportunfaelle.csv").then(setSkiData);
  }, []);

  const stats = useMemo(() => {
    let dead = 0;
    const years = new Set<number>();
    rawData.forEach((row) => {
      dead += parseInt(row["number.dead"] || "0", 10) || 0;
      if (row["date"]) years.add(+row["date"].slice(0, 4));
    });
    const yearSpan = years.size > 0 ? Math.max(...years) - Math.min(...years) + 1 : 1;
    return {
      totalAccidents: rawData.length,
      totalDead: dead,
      yearRange:
        years.size > 0
          ? `${Math.min(...years)}–${Math.max(...years)}`
          : "…",
      avgDeathsPerYear: dead / yearSpan,
    };
  }, [rawData]);

  const elevationConclusion = useMemo(() => {
    const elevations: number[] = [];
    rawData.forEach((row) => {
      const e = +row["start.zone.elevation"];
      if (!isNaN(e) && e > 0) elevations.push(e);
    });
    if (elevations.length === 0) return null;
    const minE = Math.floor((d3.min(elevations) as number) / 500) * 500;
    const maxE = Math.ceil((d3.max(elevations) as number) / 500) * 500;
    const lines = d3.range(minE, maxE + 1, 500);
    const bands = lines.slice(0, -1).map((start, i) => {
      const end = lines[i + 1];
      const count = elevations.filter((e) => e >= start && e < end).length;
      return { start, end, count };
    });
    const peak = bands.reduce((a, b) => (b.count > a.count ? b : a));
    return {
      range: `${peak.start}–${peak.end} m`,
      share: Math.round((peak.count / elevations.length) * 100),
    };
  }, [rawData]);

  const skiInjured = useMemo(() => {
    const row = skiData.find((r) => r.record_id === "CH_SKI_INJURED_ANNUAL");
    return row ? +row.value || 0 : 0;
  }, [skiData]);

  const cantonStats = useMemo(() => {
    const counts = new Map<string, number>();
    rawData.forEach((row) => {
      const canton = row["canton"];
      if (!canton) return;
      counts.set(canton, (counts.get(canton) ?? 0) + 1);
    });
    const ranked = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    const total = rawData.length;
    const top2 = ranked.slice(0, 2);
    const top2Count = top2.reduce((sum, [, count]) => sum + count, 0);
    return {
      ranked,
      top2,
      top2Share: total > 0 ? Math.round((top2Count / total) * 100) : 0,
    };
  }, [rawData]);

  const muniStats = useMemo(() => {
    const counts = new Map<string, { canton: string; count: number }>();
    rawData.forEach((row) => {
      const municipality = row["municipality"];
      if (!municipality) return;
      const entry = counts.get(municipality) ?? {
        canton: row["canton"] ?? "",
        count: 0,
      };
      entry.count += 1;
      counts.set(municipality, entry);
    });
    const ranked = Array.from(counts.entries()).sort(
      (a, b) => b[1].count - a[1].count,
    );
    return {
      total: counts.size,
      top: ranked.slice(0, 3),
    };
  }, [rawData]);

  const activityStats = useMemo(() => {
    const total = rawData.length;
    const tourCount = rawData.filter((row) =>
      String(row["activity"] ?? "").includes("tour"),
    ).length;
    const offpisteCount = rawData.filter((row) =>
      String(row["activity"] ?? "").includes("offpiste"),
    ).length;
    return {
      tourCount,
      tourShare: total > 0 ? Math.round((tourCount / total) * 100) : 0,
      offpisteCount,
      offpisteShare: total > 0 ? Math.round((offpisteCount / total) * 100) : 0,
    };
  }, [rawData]);

  return (
    <div className="relative min-h-screen w-full bg-background">
      {/* Back button – vertically centered on the left edge, matches dashboard */}
      <div className="fixed left-4 top-1/2 -translate-y-1/2 z-10 -rotate-90">
        <Button
          variant="outline"
          size="sm"
          aria-label="Go back"
          onClick={() => {
            setNavDirection("back");
            router.back();
          }}
        >
          <ChevronUp /> Back
        </Button>
      </div>

      <main className="flex flex-col items-center px-8 py-16 text-center">
        <div className="flex w-full max-w-4xl flex-col items-center space-y-10 2xl:max-w-6xl">
          {/* Masthead */}
          <div className="flex w-full max-w-4xl flex-col items-center space-y-6 px-4 pt-4">
            <DispatchMeta edition="Vol. I / No. 03" section="Report" />
            <BlurText
              text="The Findings."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-5xl font-extrabold uppercase tracking-tight sm:text-7xl font-playfair-display"
            />
            <BlurText
              text="Ninety years of avalanche fatalities, read against Switzerland's wider winter-sport risk."
              delay={50}
              animateBy="words"
              direction="bottom"
              className="mx-auto max-w-2xl text-center text-xl leading-tight text-muted-foreground sm:text-3xl"
              segmentClassName={(segment) =>
                segment === "wider" || segment === "risk."
                  ? "font-playfair-display italic tracking-tight text-foreground"
                  : ""
              }
            />
          </div>

          {/* Stat row */}
          <div className="grid w-full grid-cols-2 divide-x divide-foreground/15 border-y border-foreground/20 py-6 sm:grid-cols-4">
            {[
              { label: "Recorded accidents", value: stats.totalAccidents },
              { label: "Total fatalities", value: stats.totalDead },
              {
                label: "Avg. deaths / year",
                value: stats.avgDeathsPerYear.toFixed(1),
              },
              { label: "Years covered", value: stats.yearRange },
            ].map((s) => (
              <div key={s.label} className="flex flex-col items-center gap-1 px-2">
                <span className="text-3xl font-bold tracking-tight font-playfair-display text-foreground sm:text-4xl">
                  {typeof s.value === "number"
                    ? s.value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")
                    : s.value}
                </span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {s.label}
                </span>
              </div>
            ))}
          </div>

          {/* Section 01 — The Trend */}
          <div className="w-full space-y-3 text-left">
            <SectionEyebrow index="01" label="The Trend" />
            <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
              Fatalities Over Time
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Since 1936, {stats.totalDead} people have died in avalanches
              across Switzerland &mdash; an average of{" "}
              {stats.avgDeathsPerYear.toFixed(1)} lives per year. The
              year-by-year count is volatile, driven by a handful of
              catastrophic winters, but the long-run trend line has stayed
              remarkably flat even as the number of people venturing
              off-piste has grown for decades.
            </p>
            <div className="h-[280px] w-full sm:h-[320px] xl:h-[360px]">
              <TrendLineChart data={rawData} />
            </div>
          </div>

          {/* Section 02 — Every Life */}
          <div className="w-full space-y-3 text-left">
            <SectionEyebrow index="02" label="Every Life" />
            <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
              A Small Part of a Larger Toll
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground">
              Switzerland records an estimated 2&apos;500 non-occupational
              deaths every year. Below, each dot stands in for a fixed number
              of those deaths, with the {stats.totalDead} avalanche
              fatalities since 1936 picked out in blue &mdash; a small but
              persistent share of the wider toll.
            </p>
            <div className="h-[260px] w-full sm:h-[300px] xl:h-[340px]">
              <DotMatrixChart data={rawData} skiData={skiData} />
            </div>
          </div>

          {/* Section 03 — In Context */}
          <div className="grid w-full grid-cols-1 items-center gap-8 text-left md:grid-cols-2">
            <div className="flex flex-col space-y-3">
              <SectionEyebrow index="03" label="In Context" />
              <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
                A Small Share of a Bigger Risk
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
                Weighed against Switzerland&apos;s wider winter-sport
                accident record, avalanches are rare: the BFU estimates{" "}
                {skiInjured > 0
                  ? skiInjured.toLocaleString("de-CH")
                  : "tens of thousands of"}{" "}
                ski injuries every year, versus an average of{" "}
                {stats.avgDeathsPerYear.toFixed(1)} avalanche deaths. But
                avalanches concentrate almost all of their harm as fatalities
                rather than injuries, which is why they dominate the
                conversation about mountain safety despite the small numbers.
              </p>
            </div>
            <div>
              <ContextBarChart avalancheData={rawData} skiData={skiData} />
            </div>
          </div>

          {/* Section 04 — The Altitude */}
          <div className="w-full space-y-3 text-left">
            <SectionEyebrow index="04" label="The Altitude" />
            <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
              Where It Happens
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              {elevationConclusion
                ? `Plotting the elevation of every recorded start zone shows a clear peak between ${elevationConclusion.range}, home to ${elevationConclusion.share}% of all accidents. This band sits right around and above treeline, where open, wind-loaded slopes meet the terrain skiers and tourers are drawn to.`
                : "Plotting the elevation of every recorded start zone reveals where danger concentrates most."}
            </p>
            <AltitudeOverlay data={rawData} />
          </div>

          {/* Section 05 — Where It Concentrates */}
          <div className="grid w-full grid-cols-1 items-center gap-8 text-left md:grid-cols-2">
            <div className="flex flex-col space-y-3">
              <SectionEyebrow index="05" label="Where It Concentrates" />
              <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
                A Map Without a Map
              </h2>
              <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
                {cantonStats.top2.length === 2
                  ? `Every recorded accident carries a canton, and a municipality within it. Sized by count and clustered by canton, the pattern below is unmistakable: ${CANTON_NAMES[cantonStats.top2[0][0]] ?? cantonStats.top2[0][0]} (${cantonStats.top2[0][0]}) and ${CANTON_NAMES[cantonStats.top2[1][0]] ?? cantonStats.top2[1][0]} (${cantonStats.top2[1][0]}) together account for ${cantonStats.top2Share}% of all ${stats.totalAccidents} accidents nationwide, dwarfing every other canton.`
                  : "Every recorded accident carries a canton and a municipality. Sized by count and clustered by canton, a small handful of regions dominate the total."}
              </p>
              <p className="text-base leading-relaxed text-muted-foreground">
                {muniStats.top.length === 3
                  ? `Zoom in further and the concentration sharpens again: ${muniStats.top
                      .map(
                        ([name, v]) =>
                          `${name} (${v.canton}, ${v.count} accidents)`,
                      )
                      .join(", ")} top the list of ${muniStats.total} municipalities with at least one recorded accident. Each bubble below is one municipality, grouped inside its canton — hover any of them for the exact count.`
                  : `Each bubble below is one municipality, grouped inside its canton — hover any of them for the exact count.`}
              </p>
            </div>
            <div className="h-[420px] w-full sm:h-[480px] xl:h-[520px]">
              <CantonBubbleChart data={rawData} />
            </div>
          </div>

          {/* Section 06 — Why GR & VS */}
          <div className="w-full space-y-3 text-left">
            <SectionEyebrow index="06" label="Why GR & VS" />
            <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
              Where the Mountains Are
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Graubünden and Valais are not just the two cantons with the most
              accidents &mdash; they are the two cantons with the most
              mountain. Valais holds the vast majority of Switzerland&apos;s
              4&apos;000&nbsp;m peaks, and Graubünden is both the largest and,
              on average, the highest-lying canton in the country. Between
              them they hold far more terrain above 2&apos;000&nbsp;m than
              the rest of Switzerland combined.
            </p>
            <p className="text-base leading-relaxed text-muted-foreground">
              That lines up directly with Section 04: the elevation band that
              produces the most accidents,{" "}
              {elevationConclusion?.range ?? "2000–2500 m"}, is simply far
              more abundant in GR and VS than anywhere else in the country.
              The canton-level concentration isn&apos;t a behavioral pattern
              &mdash; it&apos;s a direct consequence of where the exposed,
              high-altitude terrain actually is.
            </p>

            <div className="grid w-full grid-cols-1 gap-6 py-2 md:grid-cols-[0.8fr_minmax(340px,2.2fr)_0.8fr] md:items-center md:gap-4">
              <div className="flex flex-col items-start gap-4 md:items-end md:text-right">
                <p className="text-base leading-relaxed text-muted-foreground">
                  Valais alone carries the vast majority of the
                  country&apos;s 4&apos;000&nbsp;m peaks, including the
                  Dufourspitze (4&apos;634&nbsp;m, Switzerland&apos;s
                  highest point) and the Matterhorn (4&apos;478&nbsp;m)
                  above Zermatt &mdash; a fixture of exactly the ski
                  touring routes behind Section 07&apos;s accident count.
                </p>
                <PeakCard peak={PEAKS[0]} />
              </div>

              <div className="mx-auto w-full">
                <SwitzerlandMountainMap />
              </div>

              <div className="flex flex-col items-start gap-4">
                <PeakCard peak={PEAKS[1]} />
                <p className="text-base leading-relaxed text-muted-foreground">
                  Graubünden is both the largest and, on average, the
                  highest-lying canton in the country. Its own high point,
                  Piz Bernina (4&apos;049&nbsp;m), is the only
                  4&apos;000&nbsp;m summit anywhere in the Eastern Alps
                  &mdash; everything else that high sits further west,
                  concentrated in Valais.
                </p>
              </div>
            </div>

            <p className="text-base leading-relaxed text-muted-foreground">
              Neither canton is an outlier because its skiers behave
              differently &mdash; both simply offer far more access to this
              terrain than anywhere else in Switzerland. Of the 48 peaks
              above 4&apos;000&nbsp;m in the country, all but a couple sit
              in Valais, with Graubünden contributing the only one east of
              the Rhône valley. Every additional named summit is more
              start zones, more skinning routes, and more days spent above
              treeline &mdash; which is exactly the exposure the accident
              record in Sections 04 and 05 reflects.
            </p>
          </div>

          {/* Section 07 — Why Ski Touring */}
          <div className="w-full space-y-3 text-left">
            <SectionEyebrow index="07" label="Why Ski Touring" />
            <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
              Earning Your Turns, at a Cost
            </h2>
            <p className="text-base leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Ski touring is behind {activityStats.tourShare}% of all
              recorded accidents &mdash; more than every other activity
              combined. Unlike resort skiing, touring has no avalanche
              control: no explosives, no closures, no patrol. Both the ascent
              and the descent move through unsecured, unpatrolled terrain,
              roughly doubling the time spent exposed compared with a single
              lift-served run.
            </p>
            <p className="text-base leading-relaxed text-muted-foreground">
              Touring also self-selects for exposure: the whole appeal is
              untouched snow away from prepared pistes &mdash; precisely the
              terrain most likely to hide an unstable slab. Off-piste skiing
              and snowboarding, by contrast, involves shorter excursions from
              secured infrastructure and accounts for a much smaller{" "}
              {activityStats.offpisteShare}% share. The gap is less about
              skill than about how much avalanche terrain each activity
              actually crosses.
            </p>
            <div className="h-[140px] w-full sm:h-[120px]">
              <ActivityCompositionChart data={rawData} />
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
