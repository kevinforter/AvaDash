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

/** First year with data of a country that joins the Swiss series later */
export interface CountryStart {
  label: string;
  year: number;
}

const NO_STARTS: CountryStart[] = [];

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
export default function BeeswarmChart({
  data: raw = [],
  countryStarts = NO_STARTS,
}: {
  data?: any[];
  /** Marked with a dashed line and label where the year is on the axis */
  countryStarts?: CountryStart[];
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;
    if (raw.length === 0) {
      // Empty the SVG; the "no data" note is rendered next to it
      while (svgRef.current.firstChild) svgRef.current.removeChild(svgRef.current.firstChild);
      return;
    }

    let cancelled = false;
    let simulation: d3.Simulation<YearData, undefined>;

    async function render() {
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
        .attr("dy", "2em"); // Increased spacing between axis and year labels

      // ── Tooltip ─────────────────────────────────────────────────────────────
      const tooltip = d3
        .select(container)
        .append("div")
        .attr("role", "tooltip")
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("opacity", "0")
        .style("background", "#1e293b")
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

      // ── Country starts ──────────────────────────────────────────────────────
      // Dashed line just before the first year of each country. Drawn before
      // the bubbles so it stays behind them; the label sits in the free
      // strip between the bubbles and the year labels.
      let prevEnd = -Infinity;
      let prevRow = 0;
      [...countryStarts]
        .filter((c) => c.year >= minYear && c.year <= maxYear)
        .sort((a, b) => a.year - b.year)
        .forEach(({ label, year }) => {
          const x = xScale(year - 0.5);
          const marker = g.append("g").attr("class", "country-start");
          marker
            .append("line")
            .attr("x1", x)
            .attr("x2", x)
            .attr("y1", -14)
            .attr("y2", innerH + 10)
            .attr("stroke", "currentColor")
            .attr("stroke-opacity", 0.45)
            .attr("stroke-dasharray", "4,3");
          const text = marker
            .append("text")
            .attr("fill", "currentColor")
            .attr("opacity", 0.8)
            .attr("font-size", 11)
            .text(`${label} from ${year}`);

          // Label right of the line, left of it at the right edge; one row
          // higher if it would run into the previous label
          const width = text.node()!.getComputedTextLength();
          const flip = x + 5 + width > innerW + MARGIN.right;
          const start = flip ? x - 5 - width : x + 5;
          const row = start < prevEnd + 8 && prevRow === 0 ? 1 : 0;
          text.attr("x", start).attr("y", innerH + 10 - row * 13);
          prevEnd = start + width;
          prevRow = row;
        });

      // ── Draw Bubbles (Beeswarm) ────────────────────────────────────────────────
      const node = g
        .append("g")
        .selectAll("circle")
        .data(data)
        .join("circle")
        .attr("r", (d) => radiusScale(d.count))
        .attr("fill", (d) => colour(d.severity))
        .attr("opacity", 0.6)
        .attr("stroke", (d) => colour(d.severity))
        .attr("stroke-width", 1)
        .style("cursor", "crosshair")
        .on("mouseenter", function (event, d) {
          d3.select(this)
            .attr("opacity", 1)
            .attr("stroke", colour(d.severity))
            .attr("stroke-width", 2);

          const [mx, my] = d3.pointer(event, container);
          tooltip
            .style("left", `${mx}px`)
            .style("top", `${my}px`)
            .style("opacity", "0.92")
            .html(
              `<div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
                 <span class="truncate">${d.year}</span>
                 <span class="px-2 py-0.5 rounded border border-gray-600/50 text-[10px] font-medium whitespace-nowrap" style="color: ${colour(d.severity)}; background: rgba(255,255,255,0.05);">${d.severity.toUpperCase()} MORTALITY</span>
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
          d3.select(this)
            .attr("opacity", 0.6)
            .attr("stroke", (d: any) => colour(d.severity))
            .attr("stroke-width", 1);
          tooltip.style("opacity", "0");
        });

      // Force Simulation: Keep them properly along the X axis, centered *above* the Y middle, avoiding collisions
      simulation = d3
        .forceSimulation<YearData>(data)
        .force("x", d3.forceX<YearData>((d) => xScale(d.year)).strength(1))
        .force("y", d3.forceY<YearData>(innerH / 2 - 15).strength(0.15))
        .force(
          "collide",
          d3.forceCollide<YearData>((d) => radiusScale(d.count) + 1.5),
        )
        .on("tick", () => {
          node.attr("cx", (d) => d.x!).attr("cy", (d) => d.y!);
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
  }, [raw, countryStarts]);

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
      {raw.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-[13px] text-gray-400">
          No accidents for this filter
        </div>
      )}
    </div>
  );
}
