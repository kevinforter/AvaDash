"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";

interface DonutChartProps {
  percentage: number;
  color?: string;
}

const DonutChart = ({ percentage, color = "#5b8db8" }: DonutChartProps) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;

    d3.select(chartRef.current).selectAll("*").remove();

    const size = Math.min(
      chartRef.current.clientWidth || 130,
      chartRef.current.clientHeight || 130,
    );
    const width = size;
    const height = size;
    const radius = size / 2 - 8;
    const thickness = 8;

    const svg = d3
      .select(chartRef.current)
      .append("svg")
      .attr("width", width)
      .attr("height", height)
      .append("g")
      .attr("transform", `translate(${width / 2},${height / 2})`);

    // Frosted track
    const trackArc = d3
      .arc<any, any>()
      .innerRadius(radius - thickness)
      .outerRadius(radius)
      .startAngle(0)
      .endAngle(2 * Math.PI)
      .cornerRadius(thickness);

    svg
      .append("path")
      .attr("d", trackArc)
      .attr("fill", color)
      .attr("opacity", 0.12);

    const angle = (percentage / 100) * 2 * Math.PI;

    // Flat foreground arc — no gradient
    const path = svg
      .append("path")
      .attr(
        "d",
        d3
          .arc<any, any>()
          .innerRadius(radius - thickness)
          .outerRadius(radius)
          .startAngle(0)
          .endAngle(0)
          .cornerRadius(thickness)(null as any) as string,
      )
      .attr("fill", color)
      .attr("opacity", 0.8);

    path
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .attrTween("d", function () {
        const interpolate = d3.interpolate(0, angle);
        return function (t) {
          const varyingArc = d3
            .arc<any, any>()
            .innerRadius(radius - thickness)
            .outerRadius(radius)
            .startAngle(0)
            .endAngle(interpolate(t))
            .cornerRadius(thickness);
          return varyingArc(null as any) as string;
        };
      });

    // Percentage text
    svg
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "-0.1em")
      .attr("font-size", `${Math.round(size * 0.18)}px`)
      .attr("font-weight", "600")
      .attr("letter-spacing", "-0.02em")
      .attr("fill", "currentColor")
      .text("0%")
      .transition()
      .duration(1200)
      .ease(d3.easeCubicOut)
      .tween("text", function () {
        const selection = d3.select(this);
        const interpolate = d3.interpolate(0, percentage);
        return function (t) {
          selection.text(`${Math.round(interpolate(t))}%`);
        };
      });

    // Subtle RATE sublabel
    svg
      .append("text")
      .attr("text-anchor", "middle")
      .attr("dy", "1.2em")
      .attr("font-size", `${Math.round(size * 0.09)}px`)
      .attr("font-weight", "500")
      .attr("letter-spacing", "0.04em")
      .attr("fill", "currentColor")
      .attr("opacity", 0.35)
      .text("RATE");
  }, [percentage, color]);

  return (
    <div className="flex h-full w-full items-center justify-center">
      <div ref={chartRef} className="h-[130px] w-[130px]" />
    </div>
  );
};

export default DonutChart;
