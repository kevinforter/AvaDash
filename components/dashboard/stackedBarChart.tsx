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

const PALETTE = ["#2e6189", "#3d7ea6", "#5b9fbf", "#7ab8d4", "#a3cfe0"];
const PALETTE_HOVER = ["#1d3f59", "#265170", "#3a7a99", "#5098b4", "#7ab5cc"];

const BAR_H = 22;
const GAP = 3;
const TOOLTIP_H = 36;
const TOOLTIP_OFFSET = 6;

const StackedBarChart = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<DataItem[]>([]);

  useEffect(() => {
    d3.csv("/avalanche_accidents_fatal_switzerland_since_1936.csv").then(
      (rows) => {
        const counts: Record<string, number> = {
          "1": 0,
          "2": 0,
          "3": 0,
          "4": 0,
          "5": 0,
        };

        rows.forEach((row) => {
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

        setData(chartData);
      },
    );
  }, []);

  const draw = useCallback((W: number, chartData: DataItem[]) => {
    if (!wrapperRef.current || W <= 0 || chartData.length === 0) return;

    // Clear previous SVG
    d3.select(wrapperRef.current).selectAll("svg").remove();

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

    // Tooltip group
    const tooltip = svg
      .append("g")
      .attr("class", "tooltip")
      .style("pointer-events", "none")
      .style("opacity", 0);

    const tooltipRect = tooltip
      .append("rect")
      .attr("rx", 5)
      .attr("ry", 5)
      .attr("fill", "#1e293b")
      .attr("opacity", 0.92);

    const tooltipKey = tooltip
      .append("text")
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .attr("fill", "#ffffff")
      .attr("letter-spacing", "0.02em");

    const tooltipVal = tooltip
      .append("text")
      .attr("font-size", "10px")
      .attr("font-weight", "400")
      .attr("fill", "rgba(255,255,255,0.7)");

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
        const pad = { x: 10, y: 6 };

        const percentage =
          total > 0 ? ((d.value / total) * 100).toFixed(1) : "0";
        tooltipKey.text(d.key);
        tooltipVal.text(`${percentage}%`);

        const keyW =
          (tooltipKey.node() as SVGTextElement)?.getBBox().width ?? 40;
        const valW =
          (tooltipVal.node() as SVGTextElement)?.getBBox().width ?? 30;
        const boxW = Math.max(keyW, valW) + pad.x * 2;

        // Negative y → floats above the bar (overflow:visible makes it visible)
        const ty = -(TOOLTIP_H + TOOLTIP_OFFSET);
        let tx = segCx - boxW / 2;
        tx = Math.max(0, Math.min(W - boxW, tx));

        tooltipRect
          .attr("x", tx)
          .attr("y", ty)
          .attr("width", boxW)
          .attr("height", TOOLTIP_H);

        tooltipKey.attr("x", tx + pad.x).attr("y", ty + 14);
        tooltipVal.attr("x", tx + pad.x).attr("y", ty + 29);

        tooltip.transition().duration(100).style("opacity", 1);
      })
      .on("mouseout", function (event, d) {
        if (d.value === 0) return;

        d3.select(this)
          .transition()
          .duration(150)
          .attr("fill", colorScale(d.key))
          .attr("opacity", 0.85);
        tooltip.transition().duration(100).style("opacity", 0);
      })
      .transition()
      .duration(700)
      .delay((d, i) => i * 80)
      .ease(d3.easeCubicOut)
      .attr("y", 0)
      .attr("height", BAR_H);
  }, []);

  useEffect(() => {
    if (!wrapperRef.current || data.length === 0) return;

    // Draw immediately with measured width
    draw(wrapperRef.current.getBoundingClientRect().width, data);

    // Re-draw on every resize so bars always fill the container exactly
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      draw(width, data);
    });

    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [draw, data]);

  return (
    // Wrapper fills the parent flex cell; SVG is appended inside and sized dynamically
    <div ref={wrapperRef} className="w-full" />
  );
};

export default StackedBarChart;
