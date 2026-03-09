"use client";

import * as d3 from "d3";
import { useEffect, useRef } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────
type Severity = "Dead" | "Buried" | "Caught";

interface YearData {
  year: number;
  count: number; // total accidents that year
  totalDead: number;
  totalBuried: number;
  totalCaught: number;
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
      const yearMap = new Map<number, YearData>();

      for (const d of raw) {
        if (!d["date"] || d["date"].length < 4) continue;
        const year = +d["date"].slice(0, 4);
        if (isNaN(year)) continue;

        const dead = +(d["number.dead"] ?? 0) || 0;
        const buried = +(d["number.fully.buried"] ?? 0) || 0;
        const caught = +(d["number.caught"] ?? 0) || 0;

        if (!yearMap.has(year)) {
          yearMap.set(year, {
            year,
            count: 0,
            totalDead: 0,
            totalBuried: 0,
            totalCaught: 0,
          });
        }
        const entry = yearMap.get(year)!;
        entry.count++;
        entry.totalDead += dead;
        entry.totalBuried += buried;
        entry.totalCaught += caught;
      }

      // ── Format data ─────────────────────────────────────────────────────────
      const data: YearData[] = Array.from(yearMap.values()).sort(
        (a, b) => a.year - b.year,
      );

      if (cancelled || !svgRef.current || !containerRef.current) return;

      // ── Layout ─────────────────────────────────────────────────────────────
      const container = containerRef.current!;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const MARGIN = { top: 32, right: 32, bottom: 36, left: 44 };
      const innerW = W - MARGIN.left - MARGIN.right;
      const innerH = H - MARGIN.top - MARGIN.bottom;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H);

      const g = svg
        .append("g")
        .attr("transform", `translate(${MARGIN.left},${MARGIN.top})`);

      // ── Scales ──────────────────────────────────────────────────────────────
      const minYear = data[0].year;
      const maxYear = data[data.length - 1].year;

      const maxVal =
        d3.max(data, (d) =>
          Math.max(d.totalDead, d.totalBuried, d.totalCaught),
        ) ?? 1;

      const xScale = d3
        .scaleLinear()
        .domain([minYear - 1, maxYear + 1])
        .range([0, innerW]);

      const yScale = d3
        .scaleLinear()
        .domain([0, maxVal * 1.05])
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
        .attr("y", -32)
        .attr("text-anchor", "middle")
        .attr("fill", "currentColor")
        .attr("opacity", 0.4)
        .attr("font-size", 10)
        .text("People Count");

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
        .style("padding", "8px 12px")
        .style("font-size", "12px")
        .style("line-height", "1.5")
        .style("white-space", "nowrap")
        .style("z-index", "10")
        .style("backdrop-filter", "blur(4px)")
        .style("transform", "translate(-50%, -120%)")
        .style("transition", "opacity 0.15s ease");

      // ── Elements ─────────────────────────────────────────────────────────────

      // Lines
      const lineDead = d3
        .line<YearData>()
        .curve(d3.curveMonotoneX)
        .x((d) => xScale(d.year))
        .y((d) => yScale(d.totalDead));

      const lineBuried = d3
        .line<YearData>()
        .curve(d3.curveMonotoneX)
        .x((d) => xScale(d.year))
        .y((d) => yScale(d.totalBuried));

      const lineCaught = d3
        .line<YearData>()
        .curve(d3.curveMonotoneX)
        .x((d) => xScale(d.year))
        .y((d) => yScale(d.totalCaught));

      const linesGroup = g.append("g").attr("class", "lines");

      // Caught
      linesGroup
        .append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#7AAACE")
        .attr("stroke-width", 2)
        .attr("stroke-opacity", 0.6)
        .attr("d", lineCaught);

      // Buried
      linesGroup
        .append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#F7AC36")
        .attr("stroke-width", 2.5)
        .attr("d", lineBuried);

      // Dead
      linesGroup
        .append("path")
        .datum(data)
        .attr("fill", "none")
        .attr("stroke", "#F43F5E")
        .attr("stroke-width", 2.5)
        .attr("d", lineDead);

      // ── Custom Hover/Interaction Target ─────────────────────────────────────
      const hoverGroup = g.append("g").attr("class", "hover-targets");

      // Each column receives an invisible rect matching that year's span
      const hoverWidth = innerW / (maxYear - minYear + 2);

      const rule = g
        .append("line")
        .attr("y1", 0)
        .attr("y2", innerH)
        .attr("stroke", "currentColor")
        .attr("stroke-dasharray", "4,4")
        .attr("stroke-opacity", 0.3)
        .style("opacity", 0);

      const focusGroup = g.append("g").style("opacity", 0);

      const focusCaught = focusGroup
        .append("circle")
        .attr("r", 4)
        .attr("fill", "#7AAACE");
      const focusBuried = focusGroup
        .append("circle")
        .attr("r", 4)
        .attr("fill", "#F7AC36");
      const focusDead = focusGroup
        .append("circle")
        .attr("r", 4)
        .attr("fill", "#F43F5E");
      const focusAccident = focusGroup
        .append("circle")
        .attr("r", 4)
        .attr("fill", "currentColor")
        .attr("opacity", 0.5);

      hoverGroup
        .selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", (d) => xScale(d.year) - hoverWidth / 2)
        .attr("y", 0)
        .attr("width", hoverWidth)
        .attr("height", innerH)
        .attr("fill", "transparent")
        .style("cursor", "crosshair")
        .on("mouseenter", function (event, d) {
          const cx = xScale(d.year);
          rule.attr("x1", cx).attr("x2", cx).style("opacity", 1);

          focusGroup.style("opacity", 1);
          focusCaught.attr("cx", cx).attr("cy", yScale(d.totalCaught));
          focusBuried.attr("cx", cx).attr("cy", yScale(d.totalBuried));
          focusDead.attr("cx", cx).attr("cy", yScale(d.totalDead));
          focusAccident.attr("cx", cx).attr("cy", yScale(d.count));

          const [mx, my] = d3.pointer(event, container);
          tooltip
            .style("left", `${mx}px`)
            .style("top", `${my}px`)
            .style("opacity", "1")
            .html(
              `<div class="mb-2 border-b border-gray-600/50 pb-1 font-semibold text-gray-50">${d.year}</div>` +
                `<div class="flex items-center justify-between gap-4 mb-0.5"><span class="text-gray-400">Total Accidents:</span> <strong>${d.count}</strong></div>` +
                `<div class="flex items-center justify-between gap-4 mb-0.5"><span style="color: #7AAACE">Total Caught:</span> <strong>${d.totalCaught}</strong></div>` +
                `<div class="flex items-center justify-between gap-4 mb-0.5"><span style="color: #F7AC36">Total Buried:</span> <strong>${d.totalBuried}</strong></div>` +
                `<div class="flex items-center justify-between gap-4"><span style="color: #F43F5E">Total Dead:</span> <strong>${d.totalDead}</strong></div>`,
            );
        })
        .on("mousemove", function (event) {
          // You ideally might want it to follow the mouse or stick to the year tick.
          const [mx] = d3.pointer(event, container);
          tooltip.style("left", `${mx}px`);
        })
        .on("mouseleave", function () {
          rule.style("opacity", 0);
          focusGroup.style("opacity", 0);
          tooltip.style("opacity", "0");
        });

      // ── Legend ───────────────────────────────────────────────────────────────
      const legendData = [
        { label: "Dead", color: "#F43F5E", type: "line", opacity: 1 },
        { label: "Buried", color: "#F7AC36", type: "line", opacity: 1 },
        { label: "Caught", color: "#7AAACE", type: "line", opacity: 0.6 },
      ];

      const LEGEND_COL_W = 75;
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

        if (item.type === "line") {
          group
            .append("line")
            .attr("x1", 0)
            .attr("x2", 12)
            .attr("y1", 0)
            .attr("y2", 0)
            .attr("stroke", item.color)
            .attr("stroke-width", 2.5)
            .attr("stroke-opacity", item.opacity);
        } else {
          group
            .append("rect")
            .attr("x", 0)
            .attr("y", -4)
            .attr("width", 12)
            .attr("height", 8)
            .attr("fill", item.color)
            .attr("opacity", item.opacity)
            .attr("rx", 1);
        }

        group
          .append("text")
          .attr("x", 18)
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
