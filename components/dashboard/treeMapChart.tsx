"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

interface DataNode {
  name: string;
  value?: number;
  children?: DataNode[];
}

const mockData: DataNode = {
  name: "Root",
  children: [
    { name: "Design", value: 120 },
    { name: "Engineering", value: 160 },
    { name: "Marketing", value: 80 },
    { name: "Sales", value: 90 },
    { name: "Support", value: 60 },
  ],
};

// Matte flat blue tonal scale — no gradients
const PALETTE = ["#2e6189", "#3a7aad", "#4a8fb5", "#6aa8c8", "#8ec4db"];

const TreeMapChart = () => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    d3.select(chartRef.current).selectAll("*").remove();

    const width = chartRef.current.clientWidth || 300;
    const height = chartRef.current.clientHeight || 250;

    const svg = d3
      .select(chartRef.current)
      .append("svg")
      .attr("width", "100%")
      .attr("height", "100%")
      .attr("viewBox", `0 0 ${width} ${height}`)
      .style("font-family", "inherit");

    const colorScale = d3.scaleOrdinal<string>().range(PALETTE);

    const root = d3
      .hierarchy(mockData)
      // @ts-ignore
      .sum((d) => d.value)
      .sort((a, b) => (b.value || 0) - (a.value || 0));

    d3
      .treemap<DataNode>()
      .size([width, height])
      .padding(5)
      .paddingInner(5)
      .round(true)(root);

    const leaf = svg
      .selectAll("g")
      .data(root.leaves() as d3.HierarchyRectangularNode<DataNode>[])
      .enter()
      .append("g")
      .attr(
        "transform",
        (d) =>
          `translate(${(d as d3.HierarchyRectangularNode<DataNode>).x0},${
            (d as d3.HierarchyRectangularNode<DataNode>).y0
          })`,
      );

    // Flat matte rects
    leaf
      .append("rect")
      .attr("id", (d, i) => `leaf-${i}`)
      .attr("fill", (d, i) => colorScale(i.toString()))
      .attr("fill-opacity", 0)
      .attr("width", (d) => {
        const node = d as d3.HierarchyRectangularNode<DataNode>;
        return Math.max(0, node.x1 - node.x0);
      })
      .attr("height", (d) => {
        const node = d as d3.HierarchyRectangularNode<DataNode>;
        return Math.max(0, node.y1 - node.y0);
      })
      .attr("rx", 7)
      .attr("ry", 7)
      .style("cursor", "pointer")
      .on("mouseover", function () {
        d3.select(this).transition().duration(160).attr("fill-opacity", 1);
      })
      .on("mouseout", function () {
        d3.select(this).transition().duration(160).attr("fill-opacity", 0.82);
      })
      .transition()
      .duration(600)
      .delay((d, i) => i * 70)
      .ease(d3.easeCubicOut)
      .attr("fill-opacity", 0.82);

    // Labels — horizontal if wide enough, rotated 90° if narrow
    leaf.each(function (d) {
      const node = d as d3.HierarchyRectangularNode<DataNode>;
      const w = node.x1 - node.x0;
      const h = node.y1 - node.y0;

      const MIN_W_HORIZ = 52; // min width to show text horizontally
      const MIN_H_HORIZ = 32; // min height to show text horizontally
      const MIN_W_ROTATED = 20; // min width to show rotated text
      const MIN_H_ROTATED = 52; // min height to show rotated text

      const canHoriz = w > MIN_W_HORIZ && h > MIN_H_HORIZ;
      const canRotated = !canHoriz && w > MIN_W_ROTATED && h > MIN_H_ROTATED;

      if (!canHoriz && !canRotated) return;

      const container = d3.select(this as SVGGElement);

      if (canHoriz) {
        // Category name — horizontal
        container
          .append("text")
          .attr("x", 9)
          .attr("y", 21)
          .attr("font-size", "11px")
          .attr("font-weight", "600")
          .attr("letter-spacing", "0.03em")
          .attr("fill", "#ffffff")
          .style("pointer-events", "none")
          .text(d.data.name);

        // Value — horizontal, muted
        if (h > 40) {
          container
            .append("text")
            .attr("x", 9)
            .attr("y", 36)
            .attr("font-size", "10px")
            .attr("font-weight", "400")
            .attr("fill", "rgba(255,255,255,0.5)")
            .style("pointer-events", "none")
            .text(d.value != null ? `${d.value}` : "");
        }
      } else {
        // Rotated 90° clockwise — text flows top → bottom
        const cx = w / 2;

        // Category name — rightmost, with gap from right edge
        container
          .append("text")
          .attr("x", 0)
          .attr("y", 0)
          .attr("transform", `translate(${w - 14}, 9) rotate(90)`)
          .attr("font-size", "10px")
          .attr("font-weight", "600")
          .attr("letter-spacing", "0.03em")
          .attr("fill", "#ffffff")
          .style("pointer-events", "none")
          .text(d.data.name);

        // Value — 13px to the left of the name
        if (w > 30) {
          container
            .append("text")
            .attr("x", 0)
            .attr("y", 0)
            .attr("transform", `translate(${w - 14 - 13}, 9) rotate(90)`)
            .attr("font-size", "9px")
            .attr("font-weight", "400")
            .attr("fill", "rgba(255,255,255,0.5)")
            .style("pointer-events", "none")
            .text(d.value != null ? `${d.value}` : "");
        }
      }
    });
  }, []);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div ref={chartRef} className="h-full w-full min-h-[200px]" />
    </div>
  );
};

export default TreeMapChart;
