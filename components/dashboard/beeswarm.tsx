"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Severity = "Low" | "Medium" | "High";

interface YearData extends d3.SimulationNodeDatum {
  year: number;
  count: number; // total accidents that year
  totalDead: number;
  totalBuried: number;
  totalCaught: number;
  mortalityRate: number; // percentage of caught persons who died
  severity: Severity;
}

// ─── Colour scale ─────────────────────────────────────────────────────────────
// Color based on Mortality Rate: Low (<50%), Medium (50%-75%), High (>75%)
const SEVERITIES: Severity[] = ["Low", "Medium", "High"];

const colour = d3
  .scaleOrdinal<string>()
  .domain(SEVERITIES)
  .range(["#7AAACE", "#F7AC36", "#F43F5E"]); // Blue, Orange, Red

/**
 * Classify a year's severity based on the mortality rate
 */
function getSeverity(rate: number): Severity {
  if (rate >= 75) return "High";
  if (rate >= 50) return "Medium";
  return "Low";
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function BeeswarmChart() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    let cancelled = false;
    let simulation: d3.Simulation<YearData, undefined>;

    async function render() {
      // ── Load CSV ────────────────────────────────────────────────────────────
      const raw = await d3.csv(
        "/avalanche_accidents_fatal_switzerland_since_1936.csv",
      );
      if (cancelled) return;

      // ── Parse & aggregate by year ───────────────────────────────────────────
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

        if (!yearMap.has(year)) {
          yearMap.set(year, {
            count: 0,
            dead: 0,
            buried: 0,
            caught: 0,
            sevCounts: { Low: 0, Medium: 0, High: 0 },
          });
        }
        const entry = yearMap.get(year)!;
        entry.count++;
        entry.dead += dead;
        entry.buried += buried;
        entry.caught += caught;
      }

      // Convert to array and calculate the overall severity per year
      const data: YearData[] = Array.from(yearMap.entries())
        .map(([year, e]) => {
          const mortalityRate = e.caught > 0 ? (e.dead / e.caught) * 100 : 0;
          return {
            year,
            count: e.count,
            totalDead: e.dead,
            totalBuried: e.buried,
            totalCaught: e.caught,
            mortalityRate: mortalityRate,
            severity: getSeverity(mortalityRate),
          };
        })
        .sort((a, b) => a.year - b.year);

      if (cancelled || !svgRef.current || !containerRef.current) return;

      // ── Layout ─────────────────────────────────────────────────────────────
      const container = containerRef.current!;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const MARGIN = { top: 32, right: 32, bottom: 44, left: 44 };
      const innerW = W - MARGIN.left - MARGIN.right;
      const innerH = H - MARGIN.top - MARGIN.bottom;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H);

      const g = svg
        .append("g")
        .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

      // ── Scales ──────────────────────────────────────────────────────────────
      const minYear = data[0]?.year ?? 1936;
      const maxYear = data[data.length - 1]?.year ?? new Date().getFullYear();
      const maxCount = d3.max(data, (d) => d.count) || 1;

      const xScale = d3
        .scaleLinear()
        .domain([minYear - 1, maxYear + 1])
        .range([0, innerW]);

      // Radius scale based on amount of accidents
      const radiusScale = d3.scaleSqrt().domain([0, maxCount]).range([3, 18]); // Maximum bubble size restricted to prevent complete chaos

      // ── Grid line (Centering) ───────────────────────────────────────────────
      g.append("g")
        .attr("transform", `translate(0,${innerH / 2})`)
        .append("line")
        .attr("x1", 0)
        .attr("x2", innerW)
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

      // ── Axis labels ─────────────────────────────────────────────────────────
      g.append("text")
        .attr("x", innerW / 2)
        .attr("y", innerH + 32)
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .attr("opacity", 0.4)
        .attr("font-size", 10)
        .text("Year");

      // ── Tooltip ─────────────────────────────────────────────────────────────
      const tooltip = d3
        .select(container)
        .append("div")
        .attr("role", "tooltip")
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("opacity", "0")
        .style("background", "rgba(15,23,42,0.92)")
        .style("color", "#f1f5f9")
        .style("border-radius", "8px")
        .style("padding", "10px 14px")
        .style("font-size", "12px")
        .style("line-height", "1.6")
        .style("white-space", "nowrap")
        .style("z-index", "10")
        .style("backdrop-filter", "blur(4px)")
        .style("transform", "translate(-50%, -120%)")
        .style(
          "box-shadow",
          "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        )
        .style("transition", "opacity 0.15s ease");

      // ── Draw Bubbles (Beeswarm) ────────────────────────────────────────────────
      const node = g
        .append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("r", (d) => radiusScale(d.count))
        .attr("fill", (d) => colour(d.severity))
        .attr("opacity", 0.8)
        .attr("stroke", "#fff")
        .attr("stroke-width", 0.5)
        .style("cursor", "crosshair")
        .on("mouseenter", function (event, d) {
          d3.select(this)
            .attr("opacity", 1)
            .attr("stroke", "#fff")
            .attr("stroke-width", 2);

          const [mx, my] = d3.pointer(event, container);
          tooltip
            .style("left", `${mx}px`)
            .style("top", `${my}px`)
            .style("opacity", "1")
            .html(
              `<div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between">
                 <span>${d.year} Overview</span>
                 <span class="px-2 py-0.5 rounded text-[10px] font-bold" style="background: ${colour(d.severity)}; color: #fff;">${d.severity.toUpperCase()} MORTALITY</span>
               </div>` +
                `<div class="flex items-center justify-between gap-6 mb-1"><span class="text-gray-400">Accidents:</span> <strong class="text-gray-100">${d.count}</strong></div>` +
                `<div class="flex items-center justify-between gap-6 mb-1"><span class="text-gray-400">Mortality Rate:</span> <strong class="text-white">${d.mortalityRate.toFixed(1)}%</strong></div>` +
                `<div class="flex items-center justify-between gap-6 mb-1 mt-2"><span style="color: #7AAACE">Caught:</span> <strong>${d.totalCaught}</strong></div>` +
                `<div class="flex items-center justify-between gap-6 mb-1"><span style="color: #F7AC36">Buried:</span> <strong>${d.totalBuried}</strong></div>` +
                `<div class="flex items-center justify-between gap-6"><span style="color: #F43F5E">Dead:</span> <strong>${d.totalDead}</strong></div>`,
            );
        })
        .on("mousemove", function (event) {
          const [mx, my] = d3.pointer(event, container);
          tooltip.style("left", `${mx}px`).style("top", `${my}px`);
        })
        .on("mouseleave", function () {
          d3.select(this).attr("opacity", 0.8).attr("stroke-width", 0.5);
          tooltip.style("opacity", "0");
        });

      // Force Simulation: Keep them properly along the X axis, centered around Y, avoiding collisions
      simulation = d3
        .forceSimulation<YearData>(data)
        .force("x", d3.forceX<YearData>((d) => xScale(d.year)).strength(1))
        .force("y", d3.forceY<YearData>(innerH / 2).strength(0.15))
        .force(
          "collide",
          d3.forceCollide<YearData>((d) => radiusScale(d.count) + 1.5),
        )
        .on("tick", () => {
          node.attr("cx", (d) => d.x!).attr("cy", (d) => d.y!);
        });

      // ── Legend ───────────────────────────────────────────────────────────────
      const legendData = [
        { label: "High Mortality (≥75%)", color: "#F43F5E" },
        { label: "Med Mortality (≥50%)", color: "#F7AC36" },
        { label: "Low Mortality (<50%)", color: "#7AAACE" },
      ];

      // A small explanatory text for the bubbles
      svg
        .append("text")
        .attr("x", innerW / 2 + MARGIN.left)
        .attr("y", MARGIN.top - 12)
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .attr("opacity", 0.4)
        .attr("font-size", 10)
        .text("Bubble size corresponds to the number of accidents.");

      const LEGEND_COL_W = 125;
      const legendTotalW = legendData.length * LEGEND_COL_W;
      const legend = svg
        .append("g")
        .attr(
          "transform",
          `translate(${W - MARGIN.right - legendTotalW + 20},${MARGIN.top - 24})`,
        );

      legendData.forEach((item, i) => {
        const group = legend
          .append("g")
          .attr("transform", `translate(${i * LEGEND_COL_W},0)`);

        group
          .append("circle")
          .attr("cx", 4)
          .attr("cy", 0)
          .attr("r", 4)
          .attr("fill", item.color)
          .attr("opacity", 0.8);

        group
          .append("text")
          .attr("x", 14)
          .attr("dy", "0.35em")
          .attr("font-size", 10)
          .attr("text-anchor", "start")
          .attr("fill", "currentColor")
          .attr("opacity", 0.65)
          .text(item.label);
      });
    }

    render();

    return () => {
      cancelled = true;
      if (simulation) simulation.stop();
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
