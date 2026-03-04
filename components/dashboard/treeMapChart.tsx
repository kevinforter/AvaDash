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

    // Category name
    leaf
      .append("text")
      .attr("x", 10)
      .attr("y", 22)
      .attr("font-size", "11px")
      .attr("font-weight", "600")
      .attr("letter-spacing", "0.03em")
      .attr("fill", "#ffffff")
      .text((d) => d.data.name)
      .style("opacity", (d) => {
        const node = d as d3.HierarchyRectangularNode<DataNode>;
        return node.x1 - node.x0 > 52 && node.y1 - node.y0 > 32 ? 1 : 0;
      });

    // Value — muted
    leaf
      .append("text")
      .attr("x", 10)
      .attr("y", 38)
      .attr("font-size", "10px")
      .attr("font-weight", "400")
      .attr("letter-spacing", "0.01em")
      .attr("fill", "rgba(255,255,255,0.5)")
      .text((d) => (d.value != null ? `${d.value}` : ""))
      .style("opacity", (d) => {
        const node = d as d3.HierarchyRectangularNode<DataNode>;
        return node.x1 - node.x0 > 52 && node.y1 - node.y0 > 48 ? 1 : 0;
      });
  }, []);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div ref={chartRef} className="h-full w-full min-h-[200px]" />
    </div>
  );
};

export default TreeMapChart;
