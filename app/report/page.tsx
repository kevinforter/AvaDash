"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as d3 from "d3";
import Lenis from "lenis";
import { motion, Variants } from "motion/react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import BlurText from "@/components/BlurText";
import DispatchMeta from "@/components/sections/DispatchMeta";
import SectionEyebrow from "@/components/sections/SectionEyebrow";
import Footer from "@/components/Footer";
import TrendLineChart from "@/components/report/TrendLineChart";
import DotMatrixChart from "@/components/report/DotMatrixChart";
import ContextBarChart from "@/components/report/ContextBarChart";
import AltitudeOverlay from "@/components/report/AltitudeOverlay";
import CantonBubbleChart from "@/components/report/CantonBubbleChart";
import ScrollFreezeSection from "@/components/report/ScrollFreezeSection";
import SwitzerlandMountainMap, {
  PEAKS,
  PeakCard,
  PEAK_CARD_RANGE,
} from "@/components/report/SwitzerlandMountainMap";
import ActivityCompositionChart from "@/components/report/ActivityCompositionChart";
import DangerLevelChart from "@/components/report/DangerLevelChart";
import BlueBirdRiskChart from "@/components/report/BlueBirdRiskChart";
import HeroStatCycler from "@/components/report/HeroStatCycler";
import SectionNav from "@/components/report/SectionNav";
import AvalancheTimeline from "@/components/report/AvalancheTimeline";
import {
  ClimateTrendResponse,
  DecadeShiftChart,
  SnowpackAccidentsChart,
  WarmingDeathsChart,
  climateSummary,
  decadeRows,
  mergeClimateWithAccidents,
} from "@/components/report/ClimateTrendCharts";
import AcrossTheBorder from "@/components/report/AcrossTheBorder";
import { CANTON_NAMES } from "@/lib/cantons";
import { fetchAccidents } from "@/lib/accidents";

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] },
  },
};

const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94, y: 16 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
  },
};


const REPORT_SECTIONS = [
  { id: "section-01", index: "01", label: "The Trend" },
  { id: "section-02", index: "02", label: "Every Life" },
  { id: "section-03", index: "03", label: "In Context" },
  { id: "section-04", index: "04", label: "The Altitude" },
  { id: "section-05", index: "05", label: "Where It Concentrates" },
  { id: "section-06", index: "06", label: "Why GR & VS" },
  { id: "section-07", index: "07", label: "Why Ski Touring" },
  { id: "section-08", index: "08", label: "Human Factors" },
  { id: "section-09", index: "09", label: "The Archive" },
  { id: "section-10", index: "10", label: "Climate Trend" },
  { id: "section-11", index: "11", label: "Austria & France" },
] as const;

export default function ReportPage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [rawData, setRawData] = useState<any[]>([]);
  const [skiData, setSkiData] = useState<any[]>([]);
  const [climate, setClimate] = useState<ClimateTrendResponse | null>(null);

  useEffect(() => {
    fetchAccidents({ countries: ["CH"] }).then(setRawData).catch(console.error);
    fetch("/api/climate-trend")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status}`))))
      .then(setClimate)
      .catch((err) => console.warn("Climate trend unavailable:", err));
    d3.csv("/schweiz_bevoelkerung_ski_sportunfaelle.csv").then(setSkiData);
  }, []);

  // The page itself never scrolls — PageTransition's motion.div (our direct
  // DOM parent) is the actual scroll container, so Lenis attaches there
  // rather than to window (mirrors the wrapper/content pattern in
  // components/sections/SectionsScroller.tsx).
  useEffect(() => {
    const content = rootRef.current;
    const wrapper = content?.parentElement;
    if (!wrapper || !content) return;

    const lenis = new Lenis({ wrapper, content, autoRaf: true, lerp: 0.1 });
    lenisRef.current = lenis;
    return () => {
      lenisRef.current = null;
      lenis.destroy();
    };
  }, []);

  const stats = useMemo(() => {
    let dead = 0;
    const years = new Set<number>();
    rawData.forEach((row) => {
      dead += parseInt(row["number.dead"] || "0", 10) || 0;
      if (row["date"]) years.add(+row["date"].slice(0, 4));
    });
    const yearSpan =
      years.size > 0 ? Math.max(...years) - Math.min(...years) + 1 : 1;
    return {
      totalAccidents: rawData.length,
      totalDead: dead,
      yearRange:
        years.size > 0 ? `${Math.min(...years)}–${Math.max(...years)}` : "…",
      avgDeathsPerYear: dead / yearSpan,
    };
  }, [rawData]);

  const climateRows = useMemo(
    () =>
      climate && rawData.length > 0
        ? mergeClimateWithAccidents(climate.winters, rawData)
        : [],
    [climate, rawData],
  );
  const climateDecades = useMemo(
    () => (climate && rawData.length > 0 ? decadeRows(climate.winters, rawData) : []),
    [climate, rawData],
  );
  const climateStats = useMemo(() => climateSummary(climateRows), [climateRows]);
  const fmt = (v: number | null, digits = 0, unit = "") =>
    v === null ? "…" : `${v.toFixed(digits)}${unit}`;

  const heroStats = useMemo(
    () => [
      { label: "Recorded accidents", value: stats.totalAccidents },
      { label: "Total fatalities", value: stats.totalDead },
      { label: "Avg. deaths / year", value: stats.avgDeathsPerYear.toFixed(1) },
      { label: "Years covered", value: stats.yearRange },
    ],
    [stats],
  );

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

  const year1951 = useMemo(() => {
    let dead = 0;
    let accidents = 0;
    rawData.forEach((row) => {
      if (row["date"] && row["date"].slice(0, 4) === "1951") {
        accidents += 1;
        dead += parseInt(row["number.dead"] || "0", 10) || 0;
      }
    });
    const others = new Map<number, number>();
    rawData.forEach((row) => {
      if (!row["date"]) return;
      const year = +row["date"].slice(0, 4);
      if (year === 1951) return;
      others.set(
        year,
        (others.get(year) ?? 0) +
          (parseInt(row["number.dead"] || "0", 10) || 0),
      );
    });
    const runnerUp = others.size > 0 ? Math.max(...others.values()) : 0;
    return { dead, accidents, runnerUp };
  }, [rawData]);

  const dangerLevelStats = useMemo(() => {
    let rated = 0;
    let considerable = 0;
    rawData.forEach((row) => {
      const level = String(row["forecasted.dangerlevel.rating1"] ?? "").trim();
      if (!level) return;
      rated += 1;
      if (level === "3") considerable += 1;
    });
    return {
      rated,
      considerableShare:
        rated > 0 ? Math.round((considerable / rated) * 100) : 0,
    };
  }, [rawData]);

  return (
    <div ref={rootRef} className="relative min-h-screen w-full bg-background">
      <Button
        variant="default"
        size="lg"
        className="fixed bottom-6 right-6 z-40 rounded-full px-6 h-12 text-base shadow-2xl"
        asChild
      >
        <Link href="/dashboard">
          <LayoutDashboard className="mr-2 h-4 w-4" />
          Dashboard
        </Link>
      </Button>

      <SectionNav
        sections={REPORT_SECTIONS}
        scrollRootRef={rootRef}
        lenisRef={lenisRef}
      />

      <main className="flex flex-col items-center px-8 pb-16 text-center">
        <div className="flex w-full max-w-4xl flex-col items-center space-y-10 2xl:max-w-6xl">
          {/* Masthead */}
          <ScrollFreezeSection heightVh={220} align="top" className="w-full">
            {(progress) => (
              <div className="flex w-full flex-col gap-6 border-y border-foreground/20 px-4 py-8">
                <DispatchMeta edition="Vol. I / No. 03" section="Report" />
                <div className="grid w-full grid-cols-1 gap-8 md:grid-cols-[1.5fr_auto_1fr] md:gap-10">
                  <BlurText
                    text="The Findings."
                    delay={40}
                    animateBy="words"
                    direction="bottom"
                    className="text-6xl font-extrabold uppercase tracking-tight sm:text-8xl font-playfair-display"
                  />

                  <div className="hidden h-full w-px bg-foreground/15 md:block" />

                  <div className="w-full self-center">
                    <HeroStatCycler stats={heroStats} progress={progress} />
                  </div>
                </div>

                <BlurText
                  text="Ninety years of avalanche fatalities, read against Switzerland's wider winter-sport risk."
                  delay={50}
                  animateBy="words"
                  direction="bottom"
                  className="max-w-2xl text-left text-2xl leading-tight text-muted-foreground sm:text-4xl"
                  segmentClassName={(segment) =>
                    segment === "wider" || segment === "risk."
                      ? "font-playfair-display italic tracking-tight text-foreground"
                      : ""
                  }
                />
              </div>
            )}
          </ScrollFreezeSection>

          {/* Section 01 — The Trend */}
          <div className="w-full space-y-3 text-left">
            <div id="section-01" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="01" label="The Trend" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              Fatalities Over Time
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Since 1936, {stats.totalDead} people have died in avalanches
              across Switzerland &mdash; an average of{" "}
              {stats.avgDeathsPerYear.toFixed(1)} lives per year. The
              year-by-year count is volatile, driven by a handful of
              catastrophic winters, but the long-run trend line has stayed
              remarkably flat even as the number of people venturing off-piste
              has grown for decades.
            </p>
            <motion.div
              className="h-[280px] w-full sm:h-[320px] xl:h-[360px]"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2, margin: "0px 0px -20% 0px" }}
              variants={scaleIn}
            >
              <TrendLineChart data={rawData} />
            </motion.div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              No year in the record comes close to 1951. The dataset counts{" "}
              {year1951.dead} deaths that calendar year alone &mdash; nearly
              double the next-worst year on record ({year1951.runnerUp}) and
              more than eight times the long-run average. According to Laternser
              &amp; Ammann&apos;s (2001) reconstruction of that winter for the
              Swiss Federal Institute for Snow and Avalanche Research, 1950/51
              wasn&apos;t one bad storm but two catastrophic, independent storm
              cycles just three weeks apart, each driven by a completely
              different weather pattern.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The first hit south of the Zermatt&ndash;Furka&ndash;Erstfeld
              &ndash;Glarus&ndash;Sargans line, where January 1951 alone brought
              over 200% of the usual monthly precipitation &mdash; locally
              300&ndash;400% in Ticino, the Engadin and the Bündner southern
              valleys. A near-uninterrupted 88-hour snowfall from 18 to 21
              January, fed by a stationary front pinning cold air against the
              northern Alps while mild, moist air pushed in from the west,
              deposited 100&ndash;250 cm of new snow north of the main ridge in
              six days, over 250 cm in the upper Prättigau. Strong northwesterly
              winds loaded lee slopes on top of an already compromised snowpack:
              a solid early-winter base from November had been progressively
              weakened by dry, cold transformation through December, so the new
              snow arrived on a foundation primed to fail. Nearly 1&apos;000
              destructive avalanches ran between 19 and 22 January alone. A
              single slide above Vals in the Surselva killed 19 people; another
              destroyed the military barracks at Andermatt; a third, at Zernez,
              was most likely triggered by mortar fire aimed at the slope above
              it. Over three days, roughly 330 avalanches damaged buildings
              across the Alps, more than 1&apos;100 structures were hit, and
              over 200 avalanches cut every road and rail line into large parts
              of Graubünden, Uri and Valais for weeks &mdash; isolated valleys
              had to be resupplied by aircraft dropping cargo, since Switzerland
              had no helicopters yet.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Three weeks later, the same mountains were hit again from the
              opposite direction. A south-föhn pattern from 4 to 13 February
              pushed over four metres of new snow into the Ticino valleys
              &mdash; up to 600% of the normal February total in the Val
              Onsernone &mdash; and this time it was the Gotthard&apos;s
              southern flank that broke. The Vallascia avalanche above Airolo on
              12 February released roughly one million cubic metres of snow
              across a 400&nbsp;m-wide slope, killing 10; a second slide at
              Frasco in the Verzasca valley killed 5 more that same week.
              Laternser &amp; Ammann&apos;s conclusion is the reason 1951 stands
              alone in this chart: it took two meteorologically unrelated
              extreme-snowfall events, one from the northwest and one from the
              south, landing on the same stretch of the Alps inside a single
              winter, to produce a death toll (98, by their count) that no other
              season &mdash; before or since &mdash; has matched. That winter
              became a direct catalyst for the modern Swiss avalanche warning
              service.
            </p>
          </div>

          {/* Section 02 — Every Life */}
          <div className="w-full space-y-3 text-left">
            <div id="section-02" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="02" label="Every Life" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              A Small Part of a Larger Toll
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Switzerland records an estimated 2&apos;500 non-occupational
              deaths every year. Below, each dot stands in for a fixed number of
              those deaths, with the {stats.totalDead} avalanche fatalities
              since 1936 picked out in blue &mdash; a small but persistent share
              of the wider toll.
            </p>
            <motion.div
              className="h-[260px] w-full sm:h-[300px] xl:h-[340px]"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.2, margin: "0px 0px -20% 0px" }}
              variants={scaleIn}
            >
              <DotMatrixChart data={rawData} skiData={skiData} />
            </motion.div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Most of that wider toll is unremarkable in the statistical sense
              &mdash; traffic, falls, drowning, illness at home, spread fairly
              evenly across the population and rarely making the news. Avalanche
              deaths are the opposite: rare, seasonal, geographically
              concentrated, and skewed heavily toward a specific group of people
              &mdash; mostly men in their twenties to forties, deliberately
              travelling in avalanche terrain rather than encountering risk
              incidentally. That combination is exactly why avalanches feel more
              common than the raw share suggests: a death that is sudden,
              visually dramatic and tied to a named place and date is far easier
              to recall than one of the thousands of quieter deaths it sits
              beside. Psychologists call this the availability heuristic &mdash;
              the more vivid and memorable an event, the more frequent we assume
              it to be, independent of its actual base rate.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              None of this makes the {stats.totalDead} recorded fatalities less
              significant &mdash; it simply means avalanche risk has to be read
              on its own terms rather than benchmarked against everyday
              mortality. A dot matrix flattens both onto the same grid precisely
              to make that comparison possible: the same visual weight given to
              a death in a hospital bed as to one on a slope, so the eye can
              judge scale without the emotional amplification that usually
              accompanies avalanche coverage.
            </p>
          </div>

          {/* Section 03 — In Context */}
          <div className="w-full space-y-3 text-left">
            <div id="section-03" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="03" label="In Context" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              A Small Share of a Bigger Risk
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Weighed against Switzerland&apos;s wider winter-sport accident
              record, avalanches are rare: the BFU estimates{" "}
              {skiInjured > 0
                ? skiInjured.toLocaleString("de-CH")
                : "tens of thousands of"}{" "}
              ski injuries every year, versus an average of{" "}
              {stats.avgDeathsPerYear.toFixed(1)} avalanche deaths. But
              avalanches concentrate almost all of their harm as fatalities
              rather than injuries, which is why they dominate the conversation
              about mountain safety despite the small numbers.
            </p>

            <div className="grid w-full grid-cols-1 items-center gap-8 pt-2 md:grid-cols-2">
              <p className="text-lg leading-relaxed text-muted-foreground">
                The asymmetry comes down to mechanism. A ski injury is typically
                a twisting fall on a groomed run &mdash; painful, sometimes
                season-ending, almost never fatal. A full burial is an airway
                problem: survival odds are highest in roughly the first
                quarter-hour after burial and fall off sharply thereafter as the
                buried person&apos;s exhaled air pockets ice over, a pattern
                well documented in the Swiss and Austrian burial-survival
                literature. That short window is also why avalanche safety
                training centres on companions, not professionals &mdash; a
                rescue team dispatched after a call for help almost always
                arrives too late; the people standing on the slope when the
                avalanche stops are the ones who can still make the difference.
              </p>
              <motion.div
                initial="hidden"
                whileInView="visible"
                viewport={{
                  once: true,
                  amount: 0.2,
                  margin: "0px 0px -20% 0px",
                }}
                variants={scaleIn}
              >
                <ContextBarChart avalancheData={rawData} skiData={skiData} />
              </motion.div>
            </div>

            <p className="text-lg leading-relaxed text-muted-foreground">
              That is the real gap this chart is trying to show: ski injuries
              are a volume problem, addressed with equipment, terrain grooming
              and patrol response. Avalanche deaths are a margin-for-error
              problem, and the margin is measured in minutes carried by whoever
              is standing nearby, not in the sheer number of incidents.
            </p>
          </div>

          {/* Section 04 — The Altitude */}
          <div className="w-full space-y-3 text-left">
            <div id="section-04" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="04" label="The Altitude" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              Where It Happens
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              {elevationConclusion
                ? `Plotting the elevation of every recorded start zone shows a clear peak between ${elevationConclusion.range}, home to ${elevationConclusion.share}% of all accidents. This band sits right around and above treeline, where open, wind-loaded slopes meet the terrain skiers and tourers are drawn to.`
                : "Plotting the elevation of every recorded start zone reveals where danger concentrates most."}
            </p>
            <AltitudeOverlay data={rawData} />
            <p className="text-lg leading-relaxed text-muted-foreground">
              Below treeline, trees anchor the snowpack and break up wind flow,
              so slabs rarely get the uninterrupted length or the wind-loading
              needed to release at scale. Above it, the terrain opens into
              exactly the kind of unbroken, wind-exposed slope that lets a storm
              redistribute snow into thick, cohesive slabs on the lee side of
              ridges &mdash; the same mechanism that turned ordinary snowfall
              into catastrophe in 1951. That band is also where the terrain and
              the people overlap most: it sits within reach of a few hours&apos;
              skinning from a car-accessible trailhead, which makes it the
              default elevation for a day tour and the most heavily trafficked
              stretch of avalanche terrain in the country.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Elevation also governs temperature, and temperature governs how a
              snowpack bonds. Near and above treeline, the daily swing between
              sun and shade is sharper, encouraging the faceted, poorly bonded
              crystals that become a persistent weak layer later in the season.
              Lower down, warmer and more consistent temperatures let new snow
              settle and stick together faster. The elevation band isn&apos;t
              just where people are &mdash; it&apos;s structurally where the
              snow itself is most likely to fail.
            </p>
          </div>

          {/* Section 05 — Where It Concentrates */}
          <div className="w-full space-y-3 text-left">
            <div id="section-05" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="05" label="Where It Concentrates" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              A Map Without a Map
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              {cantonStats.top2.length === 2
                ? `Every recorded accident carries a canton, and a municipality within it. Sized by count and clustered by canton, the pattern below is unmistakable: ${CANTON_NAMES[cantonStats.top2[0][0]] ?? cantonStats.top2[0][0]} (${cantonStats.top2[0][0]}) and ${CANTON_NAMES[cantonStats.top2[1][0]] ?? cantonStats.top2[1][0]} (${cantonStats.top2[1][0]}) together account for ${cantonStats.top2Share}% of all ${stats.totalAccidents} accidents nationwide, dwarfing every other canton.`
                : "Every recorded accident carries a canton and a municipality. Sized by count and clustered by canton, a small handful of regions dominate the total."}
            </p>
            <div className="aspect-square w-full md:float-right md:ml-8 md:mb-6 md:w-[52%] lg:w-[48%] md:[shape-outside:circle(50%)] md:[shape-margin:1.5rem]">
              <CantonBubbleChart data={rawData} />
            </div>

            <p className="text-lg leading-relaxed text-muted-foreground">
              {muniStats.top.length === 3
                ? `Zoom in further and the concentration sharpens again: ${muniStats.top
                    .map(
                      ([name, v]) =>
                        `${name} (${v.canton}, ${v.count} accidents)`,
                    )
                    .join(
                      ", ",
                    )} top the list of ${muniStats.total} municipalities with at least one recorded accident. Each bubble below is one municipality, grouped inside its canton — hover any of them for the exact count.`
                : `Each bubble below is one municipality, grouped inside its canton — hover any of them for the exact count.`}
            </p>

            <p className="text-lg leading-relaxed text-muted-foreground">
              Call it a map without a map on purpose: there is no basemap here,
              no roads or ridgelines, yet the shape of Switzerland&apos;s
              avalanche geography still comes through. Canton groupings do the
              work a coastline usually does, letting the eye read location from
              context rather than from coordinates. It is a reminder that this
              dataset is really a gazetteer of place names before it is anything
              else &mdash; every row was reported, recorded and archived under a
              named municipality, long before any of it became a chart.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The distribution inside each canton is as skewed as the
              distribution between them. Of {muniStats.total} municipalities
              with at least one recorded accident, the overwhelming majority
              show up once or twice in ninety years &mdash; a single unlucky
              slope, a single bad winter. The handful of municipalities that
              recur again and again are not random: they are the places with the
              most avalanche terrain within reach of a road, a lift, or a hut,
              which turns a long tail of one-off accidents into a short list of
              names that keep reappearing across decades of records.
            </p>
            <div className="clear-both" />
          </div>

          {/* Section 06 — Why GR & VS */}
          <div className="w-full space-y-3 text-left">
            <ScrollFreezeSection heightVh={280}>
              {(progress, focalRef) => (
                <div className="flex w-full flex-col gap-2">
                  <div id="section-06" className="h-px scroll-mt-24" aria-hidden />
                  <SectionEyebrow index="06" label="Why GR & VS" />
                  <h2 className="text-4xl font-bold tracking-tight font-playfair-display">
                    Where the Mountains Are
                  </h2>
                  <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
                    Graubünden and Valais are not just the two cantons with the
                    most accidents &mdash; they are the two cantons with the
                    most mountain. Valais holds the vast majority of
                    Switzerland&apos;s 4&apos;000&nbsp;m peaks, and
                    Graubünden is both the largest and, on average, the
                    highest-lying canton in the country. Between them they
                    hold far more terrain above 2&apos;000&nbsp;m than the
                    rest of Switzerland combined.
                  </p>
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    That lines up directly with Section 04: the elevation
                    band that produces the most accidents,{" "}
                    {elevationConclusion?.range ?? "2000–2500 m"}, is simply
                    far more abundant in GR and VS than anywhere else in the
                    country. The canton-level concentration isn&apos;t a
                    behavioral pattern &mdash; it&apos;s a direct consequence
                    of where the exposed, high-altitude terrain actually is.
                  </p>

                  <div
                    ref={focalRef}
                    className="grid w-full grid-cols-1 gap-6 md:grid-cols-[1.1fr_minmax(320px,1.8fr)_1.1fr] md:items-center md:gap-4"
                  >
                    <div className="flex flex-col items-start gap-4 md:items-end md:text-right">
                      <p className="text-lg leading-relaxed text-muted-foreground">
                        Valais alone carries the vast majority of the
                        country&apos;s 4&apos;000&nbsp;m peaks, including the
                        Dufourspitze (4&apos;634&nbsp;m, Switzerland&apos;s
                        highest point) and the Matterhorn (4&apos;478&nbsp;m)
                        above Zermatt &mdash; a fixture of exactly the ski
                        touring routes behind Section 07&apos;s accident
                        count.
                      </p>
                      <PeakCard
                        peak={PEAKS[0]}
                        progress={progress}
                        range={PEAK_CARD_RANGE[PEAKS[0].id]}
                      />
                    </div>

                    <div className="mx-auto w-full">
                      <SwitzerlandMountainMap progress={progress} />
                    </div>

                    <div className="flex flex-col items-start gap-4">
                      <PeakCard
                        peak={PEAKS[1]}
                        progress={progress}
                        range={PEAK_CARD_RANGE[PEAKS[1].id]}
                      />
                      <p className="text-lg leading-relaxed text-muted-foreground">
                        Graubünden is both the largest and, on average, the
                        highest-lying canton in the country. Its own high
                        point, Piz Bernina (4&apos;049&nbsp;m), is the only
                        4&apos;000&nbsp;m summit anywhere in the Eastern Alps
                        &mdash; everything else that high sits further west,
                        concentrated in Valais.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </ScrollFreezeSection>
          </div>

          {/* Section 07 — Why Ski Touring */}
          <div className="w-full space-y-3 text-left">
            <ScrollFreezeSection heightVh={200}>
              {(progress, focalRef) => (
                <div className="flex w-full flex-col gap-3">
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    Neither canton is an outlier because its skiers behave
                    differently &mdash; both simply offer far more access to
                    this terrain than anywhere else in Switzerland. Of the 48
                    peaks above 4&apos;000&nbsp;m in the country, all but a
                    couple sit in Valais, with Graubünden contributing the
                    only one east of the Rhône valley. Every additional named
                    summit is more start zones, more skinning routes, and
                    more days spent above treeline &mdash; which is exactly
                    the exposure the accident record in Sections 04 and 05
                    reflects.
                  </p>
                  <div id="section-07" className="h-px scroll-mt-24" aria-hidden />
                  <SectionEyebrow index="07" label="Why Ski Touring" />
                  <h2 className="text-4xl font-bold tracking-tight font-playfair-display">
                    Earning Your Turns, at a Cost
                  </h2>
                  <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
                    Ski touring is behind {activityStats.tourShare}% of all
                    recorded accidents &mdash; more than every other activity
                    combined. Unlike resort skiing, touring has no avalanche
                    control: no explosives, no closures, no patrol. Both the
                    ascent and the descent move through unsecured, unpatrolled
                    terrain, roughly doubling the time spent exposed compared
                    with a single lift-served run.
                  </p>
                  <p className="text-lg leading-relaxed text-muted-foreground">
                    Touring also self-selects for exposure: the whole appeal
                    is untouched snow away from prepared pistes &mdash;
                    precisely the terrain most likely to hide an unstable
                    slab. Off-piste skiing and snowboarding, by contrast,
                    involves shorter excursions from secured infrastructure
                    and accounts for a much smaller{" "}
                    {activityStats.offpisteShare}% share. The gap is less
                    about skill than about how much avalanche terrain each
                    activity actually crosses.
                  </p>
                  <div ref={focalRef} className="h-[140px] w-full sm:h-[120px]">
                    <ActivityCompositionChart data={rawData} progress={progress} />
                  </div>
                </div>
              )}
            </ScrollFreezeSection>
          </div>

          {/* Section 08 — The Hidden Bird */}
          <div className="w-full space-y-3 text-left">
            <div id="section-08" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="08" label="Human Factors" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              The Hidden Bird
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              &ldquo;Bluebird&rdquo; is backcountry slang for a clear, windless
              morning that follows a storm cycle &mdash; the sky scrubbed clean,
              the slopes freshly loaded with untouched snow. It is also, by the
              account of avalanche forecasters and guides across the Alps, one
              of the most dangerous conditions in the mountains, precisely
              because it doesn&apos;t look dangerous. Avalanche hazard is a
              property of the snowpack, not of the weather overhead, and a slab
              that fell three days ago onto a fragile old layer doesn&apos;t
              announce itself through a clear sky. The blue is a lagging
              indicator; the snow underneath hasn&apos;t caught up.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The human factors research around this pattern &mdash; most
              notably Ian McCammon&apos;s work on heuristic traps &mdash; points
              to a specific mix of biases that peaks on exactly these days.
              Fresh snow is a scarce, fast-depleting resource, and scarcity
              pushes people toward faster, less deliberate decisions: get there
              first, get first tracks, before the slope is tracked out. Clear
              skies and sunshine are read as a generic safety signal even though
              they say nothing about slab structure. And a bluebird morning
              after a big storm draws a crowd &mdash; every other party on the
              skin track becomes quiet evidence that the slope must be fine, a
              version of social proof that has nothing to do with what the
              snowpack is actually doing underfoot.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The forecast record backs this up more directly than intuition
              alone. Of the {dangerLevelStats.rated} recorded accidents with a
              documented avalanche bulletin rating,{" "}
              {dangerLevelStats.considerableShare}% happened not at
              &ldquo;High&rdquo; or &ldquo;Very High&rdquo; danger, but at{" "}
              <span className="font-playfair-display italic text-foreground">
                Considerable
              </span>{" "}
              &mdash; the rating most often issued in exactly the post-storm,
              fresh-snow, clearing-skies window a bluebird day occupies.
              &ldquo;Considerable&rdquo; is the rating easiest to talk yourself
              past: not an obvious red flag, just cautious enough to be quietly
              overridden by a clear sky and good company.
            </p>
            <div className="grid w-full grid-cols-1 gap-8 pt-2 md:grid-cols-2">
              <div className="flex flex-col space-y-2">
                <div className="flex h-[240px] w-full flex-col justify-center sm:h-[260px]">
                  <DangerLevelChart data={rawData} />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Forecasted danger rating at time of accident
                </p>
              </div>
              <div className="flex flex-col space-y-2">
                <div className="h-[240px] w-full sm:h-[260px]">
                  <BlueBirdRiskChart />
                </div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Relative accident involvement by days since last significant
                  snowfall
                </p>
              </div>
            </div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The chart on the right is deliberately marked provisional: it
              sketches the shape forecasters and guides describe &mdash; a sharp
              rise in involvement the first one to two days after a storm, then
              a decline as the snowpack bonds &mdash; but it isn&apos;t yet
              built from a real join against station-level new-snow records.
              Pairing that weather history against the accident dates already in
              this dataset would turn a widely held field observation into a
              measured one, and is the natural next step for this section.
            </p>
          </div>

          {/* Section 09 — The Archive */}
          <div className="w-full space-y-3 text-left">
            <div id="section-09" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="09" label="The Archive" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              Ninety Years, in Pictures
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Every chart above this line is built from rows in a spreadsheet
              &mdash; a date, a canton, an elevation, a body count. Behind each
              row sits an institution nobody plotted: the researchers who
              founded it, the winters that nearly broke it, and the photographs
              some of those winters left behind. The timeline below moves
              sideways through ninety years of them &mdash; drag it, or use the
              arrows &mdash; from the wooden hut that started it all to where
              the institute stands today.
            </p>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1, margin: "0px 0px -10% 0px" }}
              variants={scaleIn}
            >
              <AvalancheTimeline />
            </motion.div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The shape of the story repeats more than it changes. 1936 opens
              this dataset's record inside a hut buried by its own subject;
              1945 turns that research into a weekly public bulletin. 1951
              arrives anyway, twice in one winter, and forces snow science from
              a curiosity into routine fieldwork. 1968 arrives again in the
              same valley below the same institute, cutting it off for three
              weeks &mdash; a reminder that better science narrows the gaps in
              the forecast without ever closing them. By 1993, the Alps finally
              agree on one shared language for danger, the same five levels
              behind every rating in Section 08. Where we are now looks calm in
              comparison &mdash; not because the mountains changed, but because{" "}
              {stats.totalAccidents} rows of data, and ninety years of
              watching behind them, are the reason a bluebird morning gets a
              bulletin rating before anyone straps on skis.
            </p>
          </div>

          {/* Section 10 — Climate Trend */}
          <div className="w-full space-y-3 text-left">
            <div id="section-10" className="h-px scroll-mt-24" aria-hidden />
            <SectionEyebrow index="10" label="Climate Trend" />
            <motion.h2
              className="text-4xl font-bold tracking-tight font-playfair-display"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.6, margin: "0px 0px -20% 0px" }}
              variants={fadeUp}
            >
              Warmer Winters, Thinner Snow
            </motion.h2>
            <p className="text-lg leading-relaxed text-muted-foreground first-letter:float-left first-letter:pr-2 first-letter:pt-1 first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:leading-[0.8] first-letter:text-foreground">
              Every section so far has asked where and why people die in
              avalanches. This one asks what the ground under them is turning
              into. MeteoSchweiz has measured temperature at mountain stations
              since the 1860s and snow since the 1930s, and the SLF has kept its
              own manual snow plots for almost as long. Laid next to the
              accident record winter by winter, those series tell a clear
              story about the climate, and a far less obvious one about risk.
              Over the last ten winters ({climateStats.recentFrom}&ndash;
              {climateStats.last}), the twelve homogeneous mountain stations
              averaged{" "}
              <span className="font-playfair-display italic text-foreground">
                {fmt(climateStats.tempRecent, 1, " °C")}
              </span>{" "}
              warmer from November to April than in 1961&ndash;1990.
            </p>
            <div className="flex flex-col space-y-2 pt-2">
              <div className="h-[340px] w-full sm:h-[380px]">
                <WarmingDeathsChart rows={climateRows} />
              </div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Winter (Nov&ndash;Apr) temperature anomaly vs 1961&ndash;1990,
                12 MeteoSchweiz mountain stations (bars, left) &middot;
                avalanche deaths per winter, 11-winter mean (dashed, right)
              </p>
            </div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The two lines refuse to move together. Winters have warmed by
              about two degrees against 1961&ndash;1990, while the death toll fell
              from about {fmt(climateStats.deathsRef, 0)} a winter in
              1961&ndash;1990 to about {fmt(climateStats.deathsRecent, 0)} in the
              last decade &mdash; even as far more people now tour off-piste.
              Better forecasts, rescue and training explain most of that fall,
              not the weather. Warming does not switch avalanches off; it
              changes the kind of snow they are made of.
            </p>
            <div className="flex flex-col space-y-2 pt-2">
              <div className="h-[340px] w-full sm:h-[380px]">
                <SnowpackAccidentsChart rows={climateRows} />
              </div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Mean snow depth Dec&ndash;Mar in % of 1961&ndash;1990, SLF
                manual study plots by elevation &middot; new snow Nov&ndash;Apr,
                MeteoSchweiz (dashed) &middot; all 11-winter means &middot;
                fatal accidents per winter (bars, right)
              </p>
            </div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The snow is where the warming shows. At the SLF plots between 800
              and 1&apos;500&nbsp;m, the snowpack of the last ten winters
              reached only{" "}
              <span className="font-playfair-display italic text-foreground">
                {fmt(climateStats.depthLowRecent, 0, "%")}
              </span>{" "}
              of its 1961&ndash;1990 depth, and lay on the ground about{" "}
              {fmt(
                climateStats.snowDaysLowRecent === null
                  ? null
                  : -climateStats.snowDaysLowRecent,
                0,
              )}{" "}
              fewer days per winter. Above 1&apos;500&nbsp;m the loss is
              smaller, at {fmt(climateStats.depthHighRecent, 0, "%")} of the old
              depth, but it has accelerated since the turn of the 1990s. The
              fatal-accident bars hardly react: thin-snow winters are not
              safe winters. A shallow snowpack turns into weak, sugary
              depth hoar more easily, and a later dump of fresh snow on top of
              it builds exactly the persistent weak layer that catches ski
              tourers.
            </p>
            <div className="flex flex-col space-y-2 pt-2">
              <div className="h-[320px] w-full sm:h-[340px]">
                <DecadeShiftChart rows={climateDecades} />
              </div>
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Snow-cover days per winter vs 1961&ndash;1990, SLF (bars, left)
                &middot; median start-zone elevation of fatal ski-touring and
                off-piste accidents (line, right), per decade
              </p>
            </div>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Per decade, the pattern sharpens: as the snow cover below
              1&apos;500&nbsp;m retreats, the fatal touring and off-piste
              accidents climb, their median start zone moving from{" "}
              {fmt(climateDecades[0]?.medianElevation ?? null, 0, " m")} in the{" "}
              {climateDecades[0]?.decade ?? "…"} to{" "}
              {fmt(climateDecades.at(-1)?.medianElevation ?? null, 0, " m")} in
              the {climateDecades.at(-1)?.decade ?? "…"}. Part of that is
              people chasing the snow higher, part of it is better gear. But
              the lesson from Section 04 holds: risk sits where skiable snow
              and steep terrain meet, and that belt is moving uphill.
            </p>
            <p className="text-lg leading-relaxed text-muted-foreground">
              The outlook follows the same line. The Swiss climate scenarios
              CH2025 expect the winter freezing level to rise by roughly
              550&nbsp;m, to around 1&apos;450&nbsp;m, with slightly more winter
              precipitation that increasingly falls as rain. SLF modelling
              (Mayer et al., 2024) finds that fewer dry-snow avalanches above
              the treeline are largely replaced by wet-snow avalanches, which
              increasingly reach into the high-season weeks
              and are almost impossible to release artificially. Only in a
              high-emission world does total avalanche activity drop
              noticeably. For the people in this dataset, that means the risk
              does not disappear: it moves higher, gets wetter and becomes
              more dependent on the time of day &mdash; a warm afternoon will
              matter as much as yesterday&apos;s new snow.
            </p>
            {climate?.errors?.length ? (
              <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Partial data: {climate.errors.join(", ")} unavailable right now.
              </p>
            ) : null}
            <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
              Sources: MeteoSchweiz Open Data (homogeneous series NBCN, manual
              precipitation stations), SLF manual snow study plots, SLF
              avalanche accident database. Each station is compared with its
              own 1961&ndash;1990 mean before averaging.
            </p>
          </div>

          {/* Section 11 — Austria & France */}
          <AcrossTheBorder fadeUp={fadeUp} />
        </div>
      </main>

      <Footer />
    </div>
  );
}
