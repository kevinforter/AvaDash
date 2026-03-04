"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

// ─── Mock Data ────────────────────────────────────────────────────────────────
// Each point represents a "reach event": a date and the absolute number of
// unique users reached during that event.
interface ReachEvent {
  date: Date;
  value: number;
  region: string;
}

const REGIONS = ["North America", "Europe", "Asia", "Latam", "Africa"] as const;

function generateMockData(): ReachEvent[] {
  const start = new Date("2024-01-01");
  const end = new Date("2024-12-31");
  const rng = d3.randomNormal(0, 1);

  return Array.from({ length: 220 }, (_, i) => {
    const t = Math.random();
    const date = new Date(
      start.getTime() + t * (end.getTime() - start.getTime()),
    );
    // Cluster values around a seasonal trend with noise
    const month = date.getMonth(); // 0-11
    const seasonal = 5000 + 3000 * Math.sin((month / 11) * Math.PI);
    const value = Math.max(500, Math.round(seasonal + rng() * 2000));
    const region = REGIONS[Math.floor(Math.random() * REGIONS.length)];
    return { date, value, region };
  });
}

const MOCK_DATA = generateMockData();

// ─── Colour scale (region) ────────────────────────────────────────────────────
const colour = d3
  .scaleOrdinal<string>()
  .domain(REGIONS)
  .range(["#355872", "#7AAACE", "#9CD5FF", "#F7F8F0", "#F43F5E"]);

// ─── Component ────────────────────────────────────────────────────────────────
export default function BeeswarmChart() {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const container = containerRef.current;
    const W = container.clientWidth;
    const H = container.clientHeight;

    const MARGIN = { top: 24, right: 24, bottom: 30, left: 30 };
    const innerW = W - MARGIN.left - MARGIN.right;
    const innerH = H - MARGIN.top - MARGIN.bottom;

    // Clear previous render
    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove();

    svg.attr("width", W).attr("height", H);

    const g = svg
      .append("g")
      .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

    // ── Scales ──────────────────────────────────────────────────────────────
    const xScale = d3
      .scaleTime()
      .domain(d3.extent(MOCK_DATA, (d) => d.date) as [Date, Date])
      .range([0, innerW]);

    const yScale = d3
      .scaleLinear()
      .domain([0, (d3.max(MOCK_DATA, (d) => d.value) ?? 12000) * 1.1])
      .nice()
      .range([innerH, 0]);

    // ── Grid lines ──────────────────────────────────────────────────────────
    g.append("g")
      .attr("class", "grid")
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

    // ── Axes ────────────────────────────────────────────────────────────────
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(d3.timeMonth.every(1))
      .tickFormat(d3.timeFormat("%b") as (d: Date | d3.NumberValue) => string)
      .tickSize(0);

    g.append("g")
      .attr("transform", `translate(0,${innerH})`)
      .call(xAxis)
      .call((axis) => axis.select(".domain").remove())
      .selectAll("text")
      .attr("fill", "currentColor")
      .attr("opacity", 0.55)
      .attr("font-size", 11)
      .attr("dy", "1.2em");

    const yAxis = d3
      .axisLeft(yScale)
      .ticks(5)
      .tickFormat((d) => `${(+d / 1000).toFixed(0)}k`)
      .tickSize(0);

    g.append("g")
      .call(yAxis)
      .call((axis) => axis.select(".domain").remove())
      .selectAll("text")
      .attr("fill", "currentColor")
      .attr("opacity", 0.55)
      .attr("font-size", 11)
      .attr("dx", "-0.5em");

    // ── Beeswarm simulation ──────────────────────────────────────────────────
    const RADIUS = 4;
    const PADDING = 1.5;

    // Snapshot x/y positions for simulation
    const nodes: (ReachEvent & { x: number; y: number; originalY: number })[] =
      MOCK_DATA.map((d) => ({
        ...d,
        x: xScale(d.date),
        y: yScale(d.value),
        originalY: yScale(d.value),
      }));

    // Force simulation: fix x, allow y to resolve collisions
    const simulation = d3
      .forceSimulation(nodes)
      .force("x", d3.forceX((d: (typeof nodes)[0]) => d.x).strength(1))
      .force("collide", d3.forceCollide(RADIUS + PADDING))
      .stop();

    // Run simulation ticks synchronously (no animation needed for layout)
    for (let i = 0; i < 120; i++) simulation.tick();

    // ── Tooltip ─────────────────────────────────────────────────────────────
    const tooltip = d3
      .select(container)
      .append("div")
      .attr("role", "tooltip")
      .style("position", "absolute")
      .style("pointer-events", "none")
      .style("opacity", "0")
      .style("background", "rgba(15,23,42,0.85)")
      .style("color", "#f1f5f9")
      .style("border-radius", "6px")
      .style("padding", "6px 10px")
      .style("font-size", "12px")
      .style("line-height", "1.4")
      .style("white-space", "nowrap")
      .style("z-index", "10")
      .style("transform", "translate(-50%, -110%)");

    const fmt = d3.timeFormat("%d %b %Y");

    // ── Draw dots ────────────────────────────────────────────────────────────
    g.selectAll("circle")
      .data(nodes)
      .join("circle")
      .attr("cx", (d) => d.x)
      .attr("cy", (d) => Math.min(Math.max(d.y, 0), innerH))
      .attr("r", RADIUS)
      .attr("fill", (d) => colour(d.region))
      .attr("opacity", 0.75)
      .attr("stroke", "none")
      .style("cursor", "pointer")
      .on("mouseover", function (event, d) {
        d3.select(this)
          .attr("opacity", 1)
          .attr("r", RADIUS + 2)
          .attr("stroke", "#fff")
          .attr("stroke-width", 1);

        const [mx, my] = d3.pointer(event, container);
        tooltip
          .style("left", `${mx}px`)
          .style("top", `${my}px`)
          .style("opacity", "1")
          .html(
            `<strong>${d.region}</strong><br/>${fmt(d.date)}<br/>Reach: <strong>${d.value.toLocaleString()}</strong>`,
          );
      })
      .on("mouseout", function () {
        d3.select(this)
          .attr("opacity", 0.75)
          .attr("r", RADIUS)
          .attr("stroke", "none");
        tooltip.style("opacity", "0");
      });

    // ── Legend (top-right, horizontal row) ───────────────────────────────────
    const LEGEND_COL_W = 100;
    const legendTotalW = REGIONS.length * LEGEND_COL_W;
    const legend = svg
      .append("g")
      .attr(
        "transform",
        `translate(${W - MARGIN.right - legendTotalW}, ${MARGIN.top - 20})`,
      );

    REGIONS.forEach((region, i) => {
      const item = legend
        .append("g")
        .attr("transform", `translate(${i * LEGEND_COL_W}, 0)`);
      item
        .append("circle")
        .attr("r", 4)
        .attr("cx", 0)
        .attr("cy", 0)
        .attr("fill", colour(region))
        .attr("opacity", 0.8);
      item
        .append("text")
        .attr("x", 8)
        .attr("dy", "0.35em")
        .attr("font-size", 10)
        .attr("text-anchor", "start")
        .attr("fill", "currentColor")
        .attr("opacity", 0.65)
        .text(region);
    });

    // ── Cleanup ──────────────────────────────────────────────────────────────
    return () => {
      tooltip.remove();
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
