"use client";

import React, { useEffect, useRef } from "react";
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

// Matte steel-blue scale — flat, no gradients
const PALETTE = ["#2e6189", "#3d7ea6", "#5b9fbf", "#7ab8d4", "#a3cfe0"];

// Darkened hover versions
const PALETTE_HOVER = ["#1d3f59", "#265170", "#3a7a99", "#5098b4", "#7ab5cc"];

const StackedBarChart = () => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    d3.select(chartRef.current).selectAll("*").remove();

    const containerWidth = chartRef.current.clientWidth || 400;
    const containerHeight = chartRef.current.clientHeight || 80;

    const width = containerWidth;
    const height = containerHeight;

    const colorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE)
      .domain(mockData.map((d) => d.key));

    const hoverColorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE_HOVER)
      .domain(mockData.map((d) => d.key));

    const total = d3.sum(mockData, (d) => d.value);
    const x = d3.scaleLinear().domain([0, total]).range([0, width]);

    const svg = d3
      .select(chartRef.current)
      .append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${containerWidth} ${containerHeight}`)
      .style("overflow", "visible");

    // Tooltip group (rendered last so it appears on top)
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
      .attr("fill", "rgba(255,255,255,0.6)");

    let currentX = 0;
    const stackData = mockData.map((d) => {
      const x0 = currentX;
      const x1 = currentX + d.value;
      currentX = x1;
      return { ...d, x0, x1 };
    });

    const barHeight = Math.min(height * 0.55, 28);
    const barY = (height - barHeight) / 2;
    const gap = 3;

    const g = svg
      .selectAll("g.bar-group")
      .data(stackData)
      .enter()
      .append("g")
      .attr("class", "bar-group");

    g.append("rect")
      .attr("x", (d) => x(d.x0))
      .attr("y", barY + barHeight / 2)
      .attr("height", 0)
      .attr("width", (d) => Math.max(0, x(d.x1) - x(d.x0) - gap))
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

        // Position tooltip above the hovered segment
        const segCx = x(d.x0) + (x(d.x1) - x(d.x0) - gap) / 2;
        const tooltipY = barY - 36;
        const pad = { x: 10, y: 6 };

        tooltipKey.text(d.key);
        tooltipVal.text(`${d.value}%`);

        const keyW =
          (tooltipKey.node() as SVGTextElement)?.getBBox().width ?? 40;
        const valW =
          (tooltipVal.node() as SVGTextElement)?.getBBox().width ?? 30;
        const boxW = Math.max(keyW, valW) + pad.x * 2;
        const boxH = 38;

        let tx = segCx - boxW / 2;
        // clamp inside svg
        tx = Math.max(4, Math.min(containerWidth - boxW - 4, tx));

        tooltipRect
          .attr("x", tx)
          .attr("y", tooltipY)
          .attr("width", boxW)
          .attr("height", boxH);

        tooltipKey.attr("x", tx + pad.x).attr("y", tooltipY + pad.y + 11);

        tooltipVal.attr("x", tx + pad.x).attr("y", tooltipY + pad.y + 26);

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
      .attr("y", barY)
      .attr("height", barHeight);
  }, []);

  return (
    <div className="flex h-[72px] w-full items-center justify-center px-1">
      <div ref={chartRef} className="h-full w-full" />
    </div>
  );
};

export default StackedBarChart;
