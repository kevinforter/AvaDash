"use client";

import React, { useEffect, useId, useRef } from "react";
import * as d3 from "d3";

const LINE_COLOR = "#4a8fb5";

interface YearPoint {
  year: number;
  dead: number;
}

/** Ordinary least-squares fit of dead ~ year */
function linearRegression(points: YearPoint[]) {
  const n = points.length;
  const sumX = d3.sum(points, (p) => p.year);
  const sumY = d3.sum(points, (p) => p.dead);
  const sumXY = d3.sum(points, (p) => p.year * p.dead);
  const sumXX = d3.sum(points, (p) => p.year * p.year);
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

const TrendLineChart = ({ data: raw = [] }: { data?: any[] }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const clipId = `trend-reveal-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || raw.length === 0) return;
    let cancelled = false;
    let playIn: (() => void) | null = null;

    function render() {
      if (cancelled || !svgRef.current || !containerRef.current) return;

      // ── Aggregate deaths per year, filling gaps with 0 so the line is continuous ──
      const deathsByYear = new Map<number, number>();
      for (const row of raw) {
        if (!row["date"] || row["date"].length < 4) continue;
        const year = +row["date"].slice(0, 4);
        if (isNaN(year)) continue;
        const dead = +(row["number.dead"] ?? 0) || 0;
        deathsByYear.set(year, (deathsByYear.get(year) ?? 0) + dead);
      }
      if (deathsByYear.size === 0) return;

      const minYear = d3.min(deathsByYear.keys())!;
      const maxYear = d3.max(deathsByYear.keys())!;

      const points: YearPoint[] = d3
        .range(minYear, maxYear + 1)
        .map((year) => ({ year, dead: deathsByYear.get(year) ?? 0 }));

      const { slope, intercept } = linearRegression(points);
      const trend = [
        { year: minYear, dead: intercept + slope * minYear },
        { year: maxYear, dead: intercept + slope * maxYear },
      ];

      // ── Draw ──────────────────────────────────────────────────────────────
      const container = containerRef.current;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);

      const margin = { top: 28, right: 20, bottom: 32, left: 36 };
      const innerW = W - margin.left - margin.right;
      const innerH = H - margin.top - margin.bottom;

      const g = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

      const x = d3.scaleLinear().domain([minYear, maxYear]).range([0, innerW]);

      const maxDead = d3.max(points, (d) => d.dead) || 1;
      const y = d3
        .scaleLinear()
        .domain([0, maxDead * 1.15])
        .nice()
        .range([innerH, 0]);

      // Gridlines
      g.append("g")
        .call(
          d3
            .axisLeft(y)
            .ticks(4)
            .tickSize(-innerW)
            .tickFormat(() => ""),
        )
        .call((axis) => axis.select(".domain").remove())
        .call((axis) =>
          axis
            .selectAll(".tick line")
            .attr("stroke", "currentColor")
            .attr("stroke-opacity", 0.15)
            .attr("stroke-dasharray", "2,4"),
        );

      // Axes
      g.append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(
          d3
            .axisBottom(x)
            .tickValues(d3.range(Math.ceil(minYear / 10) * 10, maxYear + 1, 10))
            .tickFormat((d) => String(d))
            .tickSize(0),
        )
        .call((axis) => axis.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.7)
        .attr("font-size", 10)
        .attr("dy", "1.4em");

      g.append("g")
        .call(d3.axisLeft(y).ticks(4).tickSize(0))
        .call((axis) => axis.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.7)
        .attr("font-size", 10);

      // A clip rect that grows from 0 to full width reveals the area and
      // line together sweeping strictly left to right (earliest → latest
      // year), rather than an arc-length-based dash reveal which can
      // outrun the x-axis on a steep or wiggly curve.
      svg
        .append("clipPath")
        .attr("id", clipId)
        .append("rect")
        .attr("x", 0)
        .attr("y", 0)
        .attr("width", 0)
        .attr("height", innerH);

      const revealGroup = g.append("g").attr("clip-path", `url(#${clipId})`);

      // Area fill under the actual line
      const area = d3
        .area<YearPoint>()
        .x((d) => x(d.year))
        .y0(innerH)
        .y1((d) => y(d.dead))
        .curve(d3.curveMonotoneX);

      revealGroup
        .append("path")
        .datum(points)
        .attr("d", area)
        .attr("fill", LINE_COLOR)
        .attr("opacity", 0.18);

      // Actual data line
      const line = d3
        .line<YearPoint>()
        .x((d) => x(d.year))
        .y((d) => y(d.dead))
        .curve(d3.curveMonotoneX);

      revealGroup
        .append("path")
        .datum(points)
        .attr("d", line)
        .attr("fill", "none")
        .attr("stroke", LINE_COLOR)
        .attr("stroke-width", 2)
        .attr("stroke-linejoin", "round");

      // Linear regression trendline
      const trendLine = d3
        .line<YearPoint>()
        .x((d) => x(d.year))
        .y((d) => y(Math.max(0, d.dead)));

      const trendPath = g
        .append("path")
        .datum(trend)
        .attr("d", trendLine)
        .attr("fill", "none")
        .attr("stroke", "currentColor")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "6,5")
        .attr("opacity", 0);

      // Drawn once the chart actually scrolls into view, rather than
      // immediately on mount — otherwise the animation finishes long
      // before the reader scrolls down to see it.
      playIn = () => {
        svg
          .select(`#${clipId} rect`)
          .transition()
          .duration(1400)
          .ease(d3.easeCubicOut)
          .attr("width", innerW);
        trendPath.transition().delay(900).duration(700).attr("opacity", 0.5);
      };

      // Legend
      const legend = svg
        .append("g")
        .attr("transform", `translate(${margin.left},14)`);

      legend
        .append("line")
        .attr("x1", 0)
        .attr("x2", 16)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", LINE_COLOR)
        .attr("stroke-width", 2.5);
      legend
        .append("text")
        .attr("x", 22)
        .attr("y", 3.5)
        .attr("font-size", 10.5)
        .attr("fill", "currentColor")
        .attr("opacity", 0.75)
        .text("Deaths per year");

      legend
        .append("line")
        .attr("x1", 128)
        .attr("x2", 144)
        .attr("y1", 0)
        .attr("y2", 0)
        .attr("stroke", "currentColor")
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "5,4");
      legend
        .append("text")
        .attr("x", 150)
        .attr("y", 3.5)
        .attr("font-size", 10.5)
        .attr("fill", "currentColor")
        .attr("opacity", 0.75)
        .text(`Linear trend (${slope >= 0 ? "+" : ""}${slope.toFixed(2)}/yr)`);
    }

    render();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          playIn?.();
          observer.disconnect();
        }
      },
      // Shrinks the trigger area so the chart has to scroll well up into
      // the viewport (not just barely peek in at the bottom) before the
      // reveal starts.
      { threshold: 0.3, rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(containerRef.current);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [raw]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <svg
        ref={svgRef}
        className="relative h-full w-full text-gray-700 dark:text-gray-300"
      />
    </div>
  );
};

export default TrendLineChart;
