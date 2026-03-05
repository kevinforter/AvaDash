"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Severity = "Dead" | "Buried" | "Caught";

interface YearDot {
  year: number;
  count: number; // total accidents that year
  totalDead: number;
  totalBuried: number;
  totalCaught: number;
  severity: Severity; // dominant severity for that year
}

// ─── Colour scale ─────────────────────────────────────────────────────────────
const SEVERITIES: Severity[] = ["Dead", "Buried", "Caught"];

const colour = d3
  .scaleOrdinal<string>()
  .domain(SEVERITIES)
  .range(["#F43F5E", "#F7AC36", "#7AAACE"]);

/**
 * Classify a single accident by its worst survivor outcome.
 * Since this is a *fatal* dataset every row has dead > 0.
 * We therefore look at whether anyone survived being caught / buried.
 *   caught > dead  → at least one person caught survived → "Caught"
 *   buried > dead  → at least one person buried survived  → "Buried"
 *   otherwise      → nobody caught survived               → "Dead"
 */
function getSeverity(dead: number, buried: number, caught: number): Severity {
  if (caught > dead) return "Caught"; // survivors among caught
  if (buried > dead) return "Buried"; // survivors among buried
  return "Dead"; // all caught persons died
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function BeeswarmChart() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    let cancelled = false;

    async function render() {
      // ── Load CSV ────────────────────────────────────────────────────────────
      const raw = await d3.csv(
        "/avalanche_accidents_fatal_switzerland_since_1936.csv",
      );
      if (cancelled) return;

      // ── Parse & aggregate by year ───────────────────────────────────────────
      // Accumulate per-year counts
      const yearMap = new Map<
        number,
        {
          count: number;
          dead: number;
          buried: number;
          caught: number;
          sevCounts: Record<Severity, number>;
        }
      >();

      for (const d of raw) {
        if (!d["date"] || d["date"].length < 4) continue;
        const year = +d["date"].slice(0, 4);
        if (isNaN(year)) continue;

        const dead = +(d["number.dead"] ?? 0) || 0;
        const buried = +(d["number.fully.buried"] ?? 0) || 0;
        const caught = +(d["number.caught"] ?? 0) || 0;
        const sev = getSeverity(dead, buried, caught);

        if (!yearMap.has(year)) {
          yearMap.set(year, {
            count: 0,
            dead: 0,
            buried: 0,
            caught: 0,
            sevCounts: { Dead: 0, Buried: 0, Caught: 0 },
          });
        }
        const entry = yearMap.get(year)!;
        entry.count++;
        entry.dead += dead;
        entry.buried += buried;
        entry.caught += caught;
        entry.sevCounts[sev]++;
      }

      // Convert to sorted array; dominant severity = most frequent category
      const dots: YearDot[] = Array.from(yearMap.entries())
        .map(([year, e]) => {
          const dominant = (["Dead", "Buried", "Caught"] as Severity[]).reduce(
            (a, b) => (e.sevCounts[b] > e.sevCounts[a] ? b : a),
            "Dead" as Severity,
          );
          return {
            year,
            count: e.count,
            totalDead: e.dead,
            totalBuried: e.buried,
            totalCaught: e.caught,
            severity: dominant,
          };
        })
        .sort((a, b) => a.year - b.year);

      if (cancelled || !svgRef.current || !containerRef.current) return;

      // ── Layout ─────────────────────────────────────────────────────────────
      const container = containerRef.current!;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const MARGIN = { top: 28, right: 28, bottom: 36, left: 44 };
      const innerW = W - MARGIN.left - MARGIN.right;
      const innerH = H - MARGIN.top - MARGIN.bottom;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H);

      const g = svg
        .append("g")
        .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

      // ── Scales ──────────────────────────────────────────────────────────────
      const minYear = dots[0].year;
      const maxYear = dots[dots.length - 1].year;
      const maxCount = d3.max(dots, (d) => d.count) ?? 1;

      const xScale = d3
        .scaleLinear()
        .domain([minYear - 1, maxYear + 1])
        .range([0, innerW]);

      const yScale = d3
        .scaleLinear()
        .domain([0, maxCount * 1.15])
        .nice()
        .range([innerH, 0]);

      // ── Grid lines ──────────────────────────────────────────────────────────
      g.append("g")
        .selectAll("line")
        .data(yScale.ticks(5))
        .join("line")
        .attr("x1", 0)
        .attr("x2", innerW)
        .attr("y1", (d) => yScale(d))
        .attr("y2", (d) => yScale(d))
        .attr("stroke", "currentColor")
        .attr("stroke-opacity", 0.08)
        .attr("stroke-dasharray", "3,3");

      // ── X Axis ──────────────────────────────────────────────────────────────
      g.append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(
          d3
            .axisBottom(xScale)
            .tickValues(d3.range(Math.ceil(minYear / 10) * 10, maxYear + 1, 10))
            .tickFormat((d) => String(d))
            .tickSize(0),
        )
        .call((ax) => ax.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.55)
        .attr("font-size", 11)
        .attr("dy", "1.4em");

      // ── Y Axis ──────────────────────────────────────────────────────────────
      g.append("g")
        .call(
          d3
            .axisLeft(yScale)
            .ticks(5)
            .tickFormat((d) => String(d))
            .tickSize(0),
        )
        .call((ax) => ax.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.55)
        .attr("font-size", 11)
        .attr("dx", "-0.5em");

      // ── Axis labels ─────────────────────────────────────────────────────────
      g.append("text")
        .attr("x", innerW / 2)
        .attr("y", innerH + 32)
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .attr("opacity", 0.4)
        .attr("font-size", 10)
        .text("Year");

      g.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -innerH / 2)
        .attr("y", -36)
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .attr("opacity", 0.4)
        .attr("font-size", 10)
        .text("Accidents per year");

      // ── Tooltip ─────────────────────────────────────────────────────────────
      const tooltip = d3
        .select(container)
        .append("div")
        .attr("role", "tooltip")
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("opacity", "0")
        .style("background", "rgba(15,23,42,0.88)")
        .style("color", "#f1f5f9")
        .style("border-radius", "6px")
        .style("padding", "6px 10px")
        .style("font-size", "12px")
        .style("line-height", "1.5")
        .style("white-space", "nowrap")
        .style("z-index", "10")
        .style("transform", "translate(-50%, -110%)");

      // ── Draw one dot per year ────────────────────────────────────────────────
      const RADIUS = 5;

      g.selectAll("circle")
        .data(dots)
        .join("circle")
        .attr("cx", (d) => xScale(d.year))
        .attr("cy", (d) => yScale(d.count))
        .attr("r", RADIUS)
        .attr("fill", (d) => colour(d.severity))
        .attr("opacity", 0.8)
        .attr("stroke", "none")
        .style("cursor", "pointer")
        .on("mouseover", function (event, d) {
          d3.select(this)
            .attr("opacity", 1)
            .attr("r", RADIUS + 2)
            .attr("stroke", "#fff")
            .attr("stroke-width", 1.5);

          const [mx, my] = d3.pointer(event, container);
          tooltip
            .style("left", `${mx}px`)
            .style("top", `${my}px`)
            .style("opacity", "1")
            .html(
              `<strong>${d.year}</strong> · <strong style="color:${colour(d.severity)}">${d.severity}</strong><br/>` +
                `Accidents: <strong>${d.count}</strong><br/>` +
                `Dead: ${d.totalDead} · Buried: ${d.totalBuried} · Caught: ${d.totalCaught}`,
            );
        })
        .on("mouseout", function () {
          d3.select(this)
            .attr("opacity", 0.8)
            .attr("r", RADIUS)
            .attr("stroke", "none");
          tooltip.style("opacity", "0");
        });

      // ── Legend ───────────────────────────────────────────────────────────────
      const LEGEND_COL_W = 90;
      const legendTotalW = SEVERITIES.length * LEGEND_COL_W;
      const legend = svg
        .append("g")
        .attr(
          "transform",
          `translate(${W - MARGIN.right - legendTotalW},${MARGIN.top - 20})`,
        );

      SEVERITIES.forEach((sev, i) => {
        const item = legend
          .append("g")
          .attr("transform", `translate(${i * LEGEND_COL_W},0)`);
        item
          .append("circle")
          .attr("r", 4)
          .attr("fill", colour(sev))
          .attr("opacity", 0.85);
        item
          .append("text")
          .attr("x", 8)
          .attr("dy", "0.35em")
          .attr("font-size", 10)
          .attr("text-anchor", "start")
          .attr("fill", "currentColor")
          .attr("opacity", 0.65)
          .text(sev);
      });
    }

    render();

    return () => {
      cancelled = true;
      if (containerRef.current) {
        d3.select(containerRef.current).selectAll("[role='tooltip']").remove();
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full"
      style={{ minHeight: 0 }}
    >
      <svg
        ref={svgRef}
        className="w-full h-full text-gray-700 dark:text-gray-300"
      />
    </div>
  );
}
