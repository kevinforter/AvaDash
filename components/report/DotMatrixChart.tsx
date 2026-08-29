"use client";

import React, { useEffect, useMemo, useRef } from "react";
import * as d3 from "d3";

const AVALANCHE_COLOR = "#4a8fb5";
const CONTEXT_OPACITY = 0.15;

interface DotMatrixChartProps {
  data?: any[];
  /** Rows from schweiz_bevoelkerung_ski_sportunfaelle.csv, used as the comparison scale. */
  skiData?: any[];
}

const DotMatrixChart = ({
  data: raw = [],
  skiData = [],
}: DotMatrixChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Every dot represents a fixed number of non-occupational deaths; the
  // avalanche share of that total is drawn in blue among the rest in gray.
  const summary = useMemo(() => {
    if (raw.length === 0 || skiData.length === 0) return null;
    const nonOccRow = skiData.find(
      (r) => r.record_id === "CH_NONOCC_DEATHS_ANNUAL",
    );
    const perYear = nonOccRow ? +nonOccRow.value || 0 : 0;
    if (perYear <= 0) return null;

    const years = new Set<number>();
    let totalDead = 0;
    raw.forEach((row) => {
      if (row["date"]) years.add(+row["date"].slice(0, 4));
      totalDead += +(row["number.dead"] ?? 0) || 0;
    });
    if (years.size === 0 || totalDead === 0) return null;

    const minYear = Math.min(...years);
    const maxYear = Math.max(...years);
    const totalNonOcc = Math.round(perYear * (maxYear - minYear + 1));

    const targetDots = 2200;
    const perDot = Math.max(10, Math.round(totalNonOcc / targetDots / 10) * 10);
    const totalDots = Math.max(1, Math.round(totalNonOcc / perDot));
    const avalancheDots = Math.min(
      totalDots,
      Math.max(1, Math.round(totalDead / perDot)),
    );

    return {
      totalDead,
      totalNonOcc,
      perDot,
      totalDots,
      avalancheDots,
      pct: (totalDead / totalNonOcc) * 100,
      yearRange: `${minYear}–${maxYear}`,
    };
  }, [raw, skiData]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || !summary) return;
    let cancelled = false;
    let playIn: (() => void) | null = null;

    function render() {
      if (cancelled || !svgRef.current || !containerRef.current || !summary)
        return;

      const n = summary.totalDots;
      const container = containerRef.current;
      const W = container.clientWidth;
      const H = container.clientHeight;
      if (n === 0 || W === 0 || H === 0) return;

      const margin = { top: 8, right: 8, bottom: 8, left: 8 };
      const innerW = W - margin.left - margin.right;
      const innerH = H - margin.top - margin.bottom;

      // Choose a column count for the target aspect ratio, then always size
      // cells so the grid fills the full available width — only adding more
      // columns (shrinking cells) if that overflows the available height.
      let cols = Math.max(1, Math.round(Math.sqrt((n * innerW) / innerH)));
      let cell = innerW / cols;
      let rows = Math.ceil(n / cols);
      while (rows * cell > innerH && cols < n) {
        cols++;
        cell = innerW / cols;
        rows = Math.ceil(n / cols);
      }
      const gridH = rows * cell;
      const offsetY = margin.top + Math.max(0, (innerH - gridH) / 2);
      const radius = cell * 0.4;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);

      const g = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${offsetY})`);

      const cyFor = (i: number) => Math.floor(i / cols) * cell + cell / 2;

      // Gray context dots are already in place — they aren't the story,
      // just the backdrop, so they render at full size immediately.
      g.selectAll("circle.context")
        .data(d3.range(summary.avalancheDots, n))
        .join("circle")
        .attr("class", "context")
        .attr("cx", (i) => (i % cols) * cell + cell / 2)
        .attr("cy", cyFor)
        .attr("r", radius)
        .attr("fill", "currentColor")
        .attr("opacity", CONTEXT_OPACITY);

      // Blue avalanche dots are the story: each one drops into its slot
      // from just above, staggered like they're being placed by hand.
      const blueDots = g
        .selectAll("circle.avalanche")
        .data(d3.range(summary.avalancheDots))
        .join("circle")
        .attr("class", "avalanche")
        .attr("cx", (i) => (i % cols) * cell + cell / 2)
        .attr("cy", (i) => cyFor(i) - cell * 2.2)
        .attr("r", radius)
        .attr("fill", AVALANCHE_COLOR)
        .attr("opacity", 0);

      // Drawn once the chart actually scrolls into view.
      playIn = () => {
        blueDots
          .transition()
          .duration(420)
          .delay((i) => (i / summary.avalancheDots) * 900)
          .ease(d3.easeBackOut.overshoot(1.7))
          .attr("cy", cyFor)
          .attr("opacity", 1);
      };
    }

    render();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          playIn?.();
          observer.disconnect();
        }
      },
      // Shrinks the trigger area so the reveal starts once the chart is
      // well into the viewport, not the instant it peeks in at the bottom.
      { threshold: 0.3, rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(containerRef.current);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [summary]);

  if (!summary) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading comparison data…
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col gap-3">
      <div
        ref={containerRef}
        className="relative min-h-0 w-full flex-1 text-gray-300 dark:text-gray-700"
      >
        <svg ref={svgRef} className="h-full w-full" />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-t border-foreground/10 pt-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: AVALANCHE_COLOR }}
          />
          Avalanche deaths
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-current opacity-20" />
          Other non-occupational deaths
        </span>
        <span>
          1 dot &asymp; {summary.perDot} deaths &middot;{" "}
          {summary.pct.toFixed(1)}% of Switzerland&apos;s non-occupational
          deaths ({summary.yearRange}) were avalanche fatalities
        </span>
      </div>
    </div>
  );
};

export default DotMatrixChart;
