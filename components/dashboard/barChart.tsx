"use client";

import React, { useEffect, useRef } from "react";
import { showNoData } from "@/lib/chartEmpty";
import * as d3 from "d3";

// ─── Activity buckets ─────────────────────────────────────────────────────────
// Each CSV "activity" cell may hold a comma-separated list of activities.
// An accident is counted once per matching bucket it belongs to.
const BUCKETS = [
  { key: "tour", label: "Tour" },
  { key: "offpiste", label: "Offpiste" },
  { key: "transportation.corridor", label: "Transport" },
  { key: "building", label: "Building" },
] as const;

type BucketKey = (typeof BUCKETS)[number]["key"];

const BAR_COLOR = "#4a8fb5";

// ─── Component ────────────────────────────────────────────────────────────────
export type BarSeries = { category: string; value: number }[];

const BarChart = ({
  data: chartRawData = [],
  series,
}: {
  data?: any[];
  /** Precomputed bars; when given, the activity aggregation is skipped. */
  series?: BarSeries;
}) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    if (!series && chartRawData.length === 0) {
      showNoData(chartRef.current);
      return;
    }
    let cancelled = false;

    async function render() {
      if (cancelled || !chartRef.current) return;

      // ── Aggregate counts ────────────────────────────────────────────────────
      // An accident can appear in multiple buckets if its activity field contains
      // more than one activity (e.g. "tour,transportation.corridor").
      const counts: Record<BucketKey, number> = {
        tour: 0,
        offpiste: 0,
        "transportation.corridor": 0,
        building: 0,
      };

      for (const row of chartRawData) {
        const rawActivity = row["activity"] ?? "";
        // Split on comma → check each segment against our bucket keys
        const segments = rawActivity.split(",").map((s: string) => s.trim());
        for (const bucket of BUCKETS) {
          if (segments.includes(bucket.key)) {
            counts[bucket.key]++;
          }
        }
      }

      const chartData =
        series ??
        BUCKETS.map((b) => ({
          category: b.label,
          value: counts[b.key],
        }));

      // ── Draw ────────────────────────────────────────────────────────────────
      d3.select(chartRef.current).selectAll("*").remove();

      const containerWidth = chartRef.current.clientWidth || 300;
      const containerHeight = chartRef.current.clientHeight || 200;

      const margin = { top: 24, right: 16, bottom: 32, left: 48 };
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

      const maxVal = d3.max(chartData, (d) => d.value) || 1;

      // X scale
      const x = d3
        .scaleBand()
        .domain(chartData.map((d) => d.category))
        .rangeRound([0, width])
        .padding(0.35);

      // Y scale
      const y = d3
        .scaleLinear()
        .domain([0, maxVal * 1.15])
        .nice()
        .rangeRound([height, 0]);

      // X axis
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

      // Y axis + grid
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

      // Bars — animated, opacity scales with value
      const bars = svg
        .selectAll("rect.bar")
        .data(chartData)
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
        .on("mouseout", function (_, d) {
          d3.select(this)
            .transition()
            .duration(150)
            .attr("opacity", 0.45 + (d.value / maxVal) * 0.45);
        });

      bars
        .transition()
        .duration(900)
        .delay((_, i) => i * 110)
        .ease(d3.easeCubicOut)
        .attr("y", (d) => y(d.value))
        .attr("height", (d) => height - y(d.value));

      // Value labels
      svg
        .selectAll("text.label")
        .data(chartData)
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
        .delay((_, i) => i * 110 + 500)
        .ease(d3.easeCubicOut)
        .attr("opacity", 0.55);
    }

    render();

    return () => {
      cancelled = true;
    };
  }, [chartRawData, series]);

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
