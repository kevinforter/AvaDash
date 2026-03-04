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

const StackedBarChart = () => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    d3.select(chartRef.current).selectAll("*").remove();

    const containerWidth = chartRef.current.clientWidth || 400;
    const containerHeight = chartRef.current.clientHeight || 80;

    const margin = { top: 0, right: 0, bottom: 0, left: 0 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    const colorScale = d3
      .scaleOrdinal<string>()
      .range(PALETTE)
      .domain(mockData.map((d) => d.key));

    const total = d3.sum(mockData, (d) => d.value);
    const x = d3.scaleLinear().domain([0, total]).range([0, width]);

    const svg = d3
      .select(chartRef.current)
      .append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${containerWidth} ${containerHeight}`)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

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
      .attr("opacity", 0.82)
      .attr("rx", 4)
      .attr("ry", 4)
      .on("mouseover", function () {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("opacity", 1)
          .attr("y", barY - 2)
          .attr("height", barHeight + 4);
      })
      .on("mouseout", function () {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("opacity", 0.82)
          .attr("y", barY)
          .attr("height", barHeight);
      })
      .transition()
      .duration(700)
      .delay((d, i) => i * 80)
      .ease(d3.easeCubicOut)
      .attr("y", barY)
      .attr("height", barHeight);

    // Key label inside
    g.append("text")
      .attr("x", (d) => x(d.x0) + (x(d.x1) - x(d.x0) - gap) / 2)
      .attr("y", barY + barHeight / 2)
      .attr("dy", "0.35em")
      .attr("text-anchor", "middle")
      .text((d) => d.key)
      .attr("font-size", "9px")
      .attr("font-weight", "600")
      .attr("letter-spacing", "0.06em")
      .attr("fill", "#ffffff")
      .attr("opacity", 0)
      .style("pointer-events", "none")
      .transition()
      .duration(400)
      .delay((d, i) => i * 80 + 500)
      .style("opacity", (d) => (x(d.x1) - x(d.x0) - gap > 52 ? 0.9 : 0));

    // Value label above
    g.append("text")
      .attr("x", (d) => x(d.x0) + (x(d.x1) - x(d.x0) - gap) / 2)
      .attr("y", barY - 7)
      .attr("text-anchor", "middle")
      .text((d) => `${d.value}%`)
      .attr("font-size", "9px")
      .attr("font-weight", "500")
      .attr("fill", "currentColor")
      .attr("opacity", 0)
      .style("pointer-events", "none")
      .transition()
      .duration(400)
      .delay((d, i) => i * 80 + 500)
      .style("opacity", (d) => (x(d.x1) - x(d.x0) - gap > 52 ? 0.4 : 0));
  }, []);

  return (
    <div className="flex h-[72px] w-full items-center justify-center px-1">
      <div ref={chartRef} className="h-full w-full" />
    </div>
  );
};

export default StackedBarChart;
