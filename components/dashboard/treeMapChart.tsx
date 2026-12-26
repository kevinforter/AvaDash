"use client";

import React, { useEffect, useRef } from "react";
import { showNoData } from "@/lib/chartEmpty";
import { regionCodes, regionLabel } from "@/lib/regions";
import * as d3 from "d3";

interface DataNode {
  name: string;
  value?: number;
  children?: DataNode[];
}

// Matte flat blue tonal scale — no gradients
const PALETTE = ["#2e6189", "#3a7aad", "#4a8fb5", "#6aa8c8", "#8ec4db"];

export type PlaceView = "municipality" | "region" | "country";

const COUNTRY_NAMES: Record<string, string> = {
  CH: "Switzerland",
  AT: "Austria",
  FR: "France",
  IT: "Italy",
};

/** Names a row is counted under: several for "OW / LU", none if unknown. */
function placesOf(row: Record<string, string>, view: PlaceView): string[] {
  if (view === "region") return regionCodes(row).map(regionLabel);
  const value = (view === "country" ? row.country : row.municipality) ?? "";
  const name = value.trim();
  if (!name) return [];
  return [view === "country" ? (COUNTRY_NAMES[name] ?? name) : name];
}

// How many top places to show (keeps tiles legible)
const TOP_N = 5;

const TreeMapChart = ({
  viewType = "municipality",
  data = [],
}: {
  viewType?: PlaceView;
  data?: any[];
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    if (data.length === 0) {
      showNoData(chartRef.current);
      return;
    }
    let cancelled = false;

    async function render() {
      if (cancelled || !chartRef.current) return;

      // Count accidents
      const counts = new Map<string, number>();
      for (const row of data) {
        for (const name of placesOf(row, viewType)) {
          counts.set(name, (counts.get(name) ?? 0) + 1);
        }
      }
      if (counts.size === 0) {
        showNoData(chartRef.current);
        return;
      }

      // Sort descending, take top N
      const sorted = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, TOP_N);

      const treeData: DataNode = {
        name: "Root",
        children: sorted.map(([name, value]) => ({ name, value })),
      };

      // ── Draw ────────────────────────────────────────────────────────────────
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
        .hierarchy(treeData)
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
        .attr("id", (_, i) => `leaf-${i}`)
        .attr("fill", (_, i) => colorScale(i.toString()))
        .attr("fill-opacity", 0)
        .attr("width", (d) =>
          Math.max(
            0,
            (d as d3.HierarchyRectangularNode<DataNode>).x1 -
              (d as d3.HierarchyRectangularNode<DataNode>).x0,
          ),
        )
        .attr("height", (d) =>
          Math.max(
            0,
            (d as d3.HierarchyRectangularNode<DataNode>).y1 -
              (d as d3.HierarchyRectangularNode<DataNode>).y0,
          ),
        )
        .attr("rx", 7)
        .attr("ry", 7)
        .on("mouseover", function () {
          d3.select(this).transition().duration(160).attr("fill-opacity", 1);
        })
        .on("mouseout", function () {
          d3.select(this).transition().duration(160).attr("fill-opacity", 0.82);
        })
        .transition()
        .duration(600)
        .delay((_, i) => i * 30)
        .ease(d3.easeCubicOut)
        .attr("fill-opacity", 0.82);

      // Labels — same logic as before: horizontal if wide enough, rotated if narrow
      leaf.each(function (d) {
        const node = d as d3.HierarchyRectangularNode<DataNode>;
        const w = node.x1 - node.x0;
        const h = node.y1 - node.y0;

        const MIN_W_HORIZ = 52;
        const MIN_H_HORIZ = 26;
        const MIN_W_ROTATED = 20;
        const MIN_H_ROTATED = 52;

        const canHoriz = w > MIN_W_HORIZ && h > MIN_H_HORIZ;
        const canRotated = !canHoriz && w > MIN_W_ROTATED && h > MIN_H_ROTATED;

        if (!canHoriz && !canRotated) return;

        const container = d3.select(this as SVGGElement);

        if (canHoriz) {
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
    }

    render();

    return () => {
      cancelled = true;
    };
  }, [viewType, data]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div ref={chartRef} className="relative h-full w-full min-h-[200px]" />
    </div>
  );
};

export default TreeMapChart;
