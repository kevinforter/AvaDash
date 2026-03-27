"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import * as d3 from "d3";

interface DataItem {
  key: string;
  value: number;
}

const DANGER_LEVEL_LABELS: Record<string, string> = {
  "1": "L1: Low",
  "2": "L2: Moderate",
  "3": "L3: Considerable",
  "4": "L4: High",
  "5": "L5: Very High",
};

const PALETTE = ["#C8E8A9", "#FEFF91", "#FDE091", "#FC7F90", "#66001a"];
const PALETTE_HOVER = ["#98CF38", "#FCFF23", "#FAA623", "#F90022", "#9f3c45"];

const BAR_H = 22;
const GAP = 3;
const TOOLTIP_H = 36;
const TOOLTIP_OFFSET = 6;

const StackedBarChart = ({ data = [] }: { data?: any[] }) => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [chartData, setChartData] = useState<DataItem[]>([]);

  useEffect(() => {
    const counts: Record<string, number> = {
      "1": 0,
      "2": 0,
      "3": 0,
      "4": 0,
      "5": 0,
    };

    data.forEach((row) => {
      const rating = row["forecasted.dangerlevel.rating1"]?.trim();
      if (rating && counts[rating] !== undefined) {
        counts[rating]++;
      }
    });

    const chartData: DataItem[] = [
      { key: DANGER_LEVEL_LABELS["1"], value: counts["1"] },
      { key: DANGER_LEVEL_LABELS["2"], value: counts["2"] },
      { key: DANGER_LEVEL_LABELS["3"], value: counts["3"] },
      { key: DANGER_LEVEL_LABELS["4"], value: counts["4"] },
      { key: DANGER_LEVEL_LABELS["5"], value: counts["5"] },
    ];

    setChartData(chartData);
  }, [data]);

  const draw = useCallback((W: number, chartData: DataItem[]) => {
    if (!wrapperRef.current || W <= 0 || chartData.length === 0) return;

    // Clear previous SVG AND HTML tooltips
    d3.select(wrapperRef.current).selectAll("*").remove();

    const colorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE)
      .domain(chartData.map((d) => d.key));

    const hoverColorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE_HOVER)
      .domain(chartData.map((d) => d.key));

    const total = d3.sum(chartData, (d) => d.value);
    const x = d3.scaleLinear().domain([0, total]).range([0, W]);

    // SVG is sized to exactly the bar height; tooltip overflows above via overflow:visible
    const svg = d3
      .select(wrapperRef.current)
      .append("svg")
      .attr("width", W)
      .attr("height", BAR_H)
      .style("overflow", "visible")
      .style("display", "block");

    // HTML Tooltip
    const tooltip = d3
      .select(wrapperRef.current)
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
      .style("z-index", "20")
      .style("backdrop-filter", "blur(4px)")
      .style("transform", "translate(-50%, -100%)")
      .style("margin-top", "-8px")
      .style(
        "box-shadow",
        "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
      )
      .style("transition", "opacity 0.15s ease");

    let currentX = 0;
    const stackData = chartData.map((d) => {
      const x0 = currentX;
      const x1 = currentX + d.value;
      currentX = x1;
      return { ...d, x0, x1 };
    });

    const g = svg
      .selectAll("g.bar-group")
      .data(stackData)
      .enter()
      .append("g")
      .attr("class", "bar-group");

    g.append("rect")
      .attr("x", (d) => x(d.x0))
      .attr("y", BAR_H / 2)
      .attr("height", 0)
      .attr("width", (d, i) => {
        const width = x(d.x1) - x(d.x0);
        const hasNext = stackData.slice(i + 1).some((s) => s.value > 0);
        return width > 0 ? Math.max(0, width - (hasNext ? GAP : 0)) : 0;
      })
      .attr("fill", (d) => colorScale(d.key))
      .attr("opacity", 0.85)
      .attr("rx", 4)
      .attr("ry", 4)
      .style("cursor", "pointer")
      .on("mouseover", function (event, d) {
        if (d.value === 0) return;

        d3.select(this)
          .transition()
          .duration(150)
          .attr("fill", hoverColorScale(d.key))
          .attr("opacity", 1);

        const width = x(d.x1) - x(d.x0);
        const i = stackData.findIndex((sd) => sd.key === d.key);
        const hasNext = stackData.slice(i + 1).some((s) => s.value > 0);
        const segCx = x(d.x0) + (width - (hasNext ? GAP : 0)) / 2;

        const percentage =
          total > 0 ? ((d.value / total) * 100).toFixed(1) : "0";

        // Optional: keep it clamped to avoid screen overflow but transform -50% assumes segCx is left.
        // We'll trust the wrapper has enough space or uses the native translate behavior securely.
        let left = segCx;

        const match = d.key.match(/L(\d+):\s*(.*)/);
        const levelNum = match ? match[1] : "";
        const levelName = match ? match[2].toUpperCase() : d.key.toUpperCase();

        const dangerColors: Record<string, string> = {
          "1": "#C8E8A9",
          "2": "#FEFF91",
          "3": "#FDE091",
          "4": "#FC7F90",
          "5": "#66001a",
        };
        const badgeColor = levelNum
          ? dangerColors[levelNum]
          : hoverColorScale(d.key);

        tooltip
          .style("left", `${left}px`)
          .style("top", `0px`)
          .style("opacity", "0.92")
          .html(
            `<div class="mb-2 border-b border-gray-600/50 pb-2 font-semibold text-gray-50 flex items-center justify-between gap-4">
               <span class="truncate whitespace-nowrap">${levelName}</span>
               <span class="px-2 py-0.5 rounded border border-gray-600/50 text-[10px] font-medium whitespace-nowrap" style="color: ${badgeColor}; background: rgba(255,255,255,0.05);">DANGER LEVEL ${levelNum}</span>
             </div>
             <div class="flex items-center justify-between gap-6 mb-1">
               <span class="text-gray-400">Total Count:</span> 
               <strong class="text-gray-100">${d.value}</strong>
             </div>
             <div class="flex items-center justify-between gap-6">
               <span class="text-gray-400">Percentage:</span> 
               <strong class="text-gray-100">${percentage}%</strong>
             </div>`,
          );
      })
      .on("mouseout", function (event, d) {
        if (d.value === 0) return;

        d3.select(this)
          .transition()
          .duration(150)
          .attr("fill", colorScale(d.key))
          .attr("opacity", 0.85);
        tooltip.style("opacity", "0");
      })
      .transition()
      .duration(700)
      .delay((d, i) => i * 80)
      .ease(d3.easeCubicOut)
      .attr("y", 0)
      .attr("height", BAR_H);
  }, []);

  useEffect(() => {
    if (!wrapperRef.current || chartData.length === 0) return;

    // Draw immediately with measured width
    draw(wrapperRef.current.getBoundingClientRect().width, chartData);

    // Re-draw on every resize so bars always fill the container exactly
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      draw(width, chartData);
    });

    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [draw, chartData]);

  return (
    // Wrapper fills the parent flex cell; SVG is appended inside and sized dynamically
    <div ref={wrapperRef} className="relative w-full" />
  );
};

export default StackedBarChart;
