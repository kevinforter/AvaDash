"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

interface DataItem {
  category: string;
  value: number;
}

const mockData: DataItem[] = [
  { category: "Q1", value: 350 },
  { category: "Q2", value: 520 },
  { category: "Q3", value: 410 },
  { category: "Q4", value: 680 },
];

// Matte blue — single flat hue, opacity varies by value
const BAR_COLOR = "#4a8fb5";

const BarChart = () => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    d3.select(chartRef.current).selectAll("*").remove();

    const containerWidth = chartRef.current.clientWidth || 300;
    const containerHeight = chartRef.current.clientHeight || 200;

    const margin = { top: 24, right: 16, bottom: 32, left: 40 };
    const width = containerWidth - margin.left - margin.right;
    const height = containerHeight - margin.top - margin.bottom;

    const svg = d3
      .select(chartRef.current)
      .append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${containerWidth} ${containerHeight}`)
      .append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    const maxVal = d3.max(mockData, (d) => d.value) || 1;

    // X scale
    const x = d3
      .scaleBand()
      .domain(mockData.map((d) => d.category))
      .rangeRound([0, width])
      .padding(0.35);

    // Y scale
    const y = d3
      .scaleLinear()
      .domain([0, maxVal * 1.15])
      .nice()
      .rangeRound([height, 0]);

    // X axis — minimal, no domain line
    svg
      .append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
      .call((g) => g.select(".domain").remove())
      .selectAll("text")
      .attr("fill", "currentColor")
      .attr("opacity", 0.4)
      .attr("font-size", "11px")
      .attr("font-weight", "500")
      .attr("letter-spacing", "0.05em");

    // Y axis — ghost grid only
    svg
      .append("g")
      .call(d3.axisLeft(y).ticks(4).tickSize(-width).tickPadding(10))
      .call((g) => g.select(".domain").remove())
      .call((g) =>
        g
          .selectAll(".tick line")
          .attr("stroke", "currentColor")
          .attr("stroke-opacity", 0.07)
          .attr("stroke-dasharray", "3,4"),
      )
      .call((g) =>
        g
          .selectAll(".tick text")
          .attr("fill", "currentColor")
          .attr("opacity", 0.3)
          .attr("font-size", "10px"),
      );

    // Bars — flat fill, opacity scales with value for depth without gradient
    const bars = svg
      .selectAll("rect.bar")
      .data(mockData)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", (d) => x(d.category) || 0)
      .attr("y", height)
      .attr("width", x.bandwidth())
      .attr("height", 0)
      .attr("fill", BAR_COLOR)
      .attr("opacity", (d) => 0.45 + (d.value / maxVal) * 0.45)
      .attr("rx", 5)
      .attr("ry", 5)
      .style("cursor", "pointer")
      .on("mouseover", function () {
        d3.select(this).transition().duration(150).attr("opacity", 1);
      })
      .on("mouseout", function (event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr("opacity", 0.45 + (d.value / maxVal) * 0.45);
      });

    bars
      .transition()
      .duration(900)
      .delay((d, i) => i * 110)
      .ease(d3.easeCubicOut)
      .attr("y", (d) => y(d.value))
      .attr("height", (d) => height - y(d.value));

    // Value labels
    svg
      .selectAll("text.label")
      .data(mockData)
      .enter()
      .append("text")
      .attr("class", "label")
      .attr("text-anchor", "middle")
      .attr("x", (d) => (x(d.category) || 0) + x.bandwidth() / 2)
      .attr("y", (d) => y(d.value) - 8)
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .attr("letter-spacing", "-0.01em")
      .attr("fill", "currentColor")
      .attr("opacity", 0)
      .text((d) => d.value)
      .transition()
      .duration(600)
      .delay((d, i) => i * 110 + 500)
      .ease(d3.easeCubicOut)
      .attr("opacity", 0.55);
  }, []);

  return (
    <div
      className="flex w-full items-center justify-center"
      style={{ height: "100%", width: "100%" }}
    >
      <div ref={chartRef} className="h-full w-full min-h-[160px]" />
    </div>
  );
};

export default BarChart;
