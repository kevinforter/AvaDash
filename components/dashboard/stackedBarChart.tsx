"use client";

import React, { useCallback, useEffect, useRef } from "react";
import * as d3 from "d3";

interface DataItem {
  key: string;
  value: number;
}

const mockData: DataItem[] = [
  { key: "Phishing", value: 35 },
  { key: "Malware", value: 25 },
  { key: "Insider", value: 20 },
  { key: "DDoS", value: 15 },
  { key: "Other", value: 5 },
];

const PALETTE = ["#2e6189", "#3d7ea6", "#5b9fbf", "#7ab8d4", "#a3cfe0"];
const PALETTE_HOVER = ["#1d3f59", "#265170", "#3a7a99", "#5098b4", "#7ab5cc"];

const BAR_H = 22;
const GAP = 3;
const TOOLTIP_H = 36;
const TOOLTIP_OFFSET = 6;

const StackedBarChart = () => {
  const wrapperRef = useRef<HTMLDivElement>(null);

  const draw = useCallback((W: number) => {
    if (!wrapperRef.current || W <= 0) return;

    // Clear previous SVG
    d3.select(wrapperRef.current).selectAll("svg").remove();

    const colorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE)
      .domain(mockData.map((d) => d.key));

    const hoverColorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE_HOVER)
      .domain(mockData.map((d) => d.key));

    const total = d3.sum(mockData, (d) => d.value);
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
    const stackData = mockData.map((d) => {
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
      .attr("width", (d, i) =>
        Math.max(0, x(d.x1) - x(d.x0) - (i < stackData.length - 1 ? GAP : 0)),
      )
      .attr("fill", (d) => colorScale(d.key))
      .attr("opacity", 0.85)
      .attr("rx", 4)
      .attr("ry", 4)
      .style("cursor", "pointer")
      .on("mouseover", function (event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("fill", hoverColorScale(d.key))
          .attr("opacity", 1);

        const segCx = x(d.x0) + (x(d.x1) - x(d.x0) - GAP) / 2;
        const pad = { x: 10, y: 6 };

        tooltipKey.text(d.key);
        tooltipVal.text(`${d.value}%`);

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

        tooltipKey.attr("x", tx + pad.x).attr("y", ty + pad.y + 11);
        tooltipVal.attr("x", tx + pad.x).attr("y", ty + pad.y + 26);

        tooltip.transition().duration(100).style("opacity", 1);
      })
      .on("mouseout", function (event, d) {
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
    if (!wrapperRef.current) return;

    // Draw immediately with measured width
    draw(wrapperRef.current.getBoundingClientRect().width);

    // Re-draw on every resize so bars always fill the container exactly
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width ?? 0;
      draw(width);
    });

    ro.observe(wrapperRef.current);
    return () => ro.disconnect();
  }, [draw]);

  return (
    // Wrapper fills the parent flex cell; SVG is appended inside and sized dynamically
    <div ref={wrapperRef} className="w-full" />
  );
};

export default StackedBarChart;
