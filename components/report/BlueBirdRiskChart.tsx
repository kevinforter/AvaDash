"use client";

import React, { useEffect, useId, useRef } from "react";
import * as d3 from "d3";

const LINE_COLOR = "#1B5C85";

export interface RiskPoint {
  daysSinceSnow: number;
  involvementIndex: number;
}

/**
 * Illustrative placeholder — not derived from a joined weather dataset.
 * Shape: relative avalanche-involvement volume by days elapsed since the
 * last significant (~20cm+) overnight snowfall. Swap for real values once
 * accident dates are joined against MeteoSwiss / SLF new-snow station
 * records; the dashed line style below is a deliberate "provisional" cue.
 */
const PLACEHOLDER_DATA: RiskPoint[] = [
  { daysSinceSnow: 0, involvementIndex: 24 },
  { daysSinceSnow: 1, involvementIndex: 71 },
  { daysSinceSnow: 2, involvementIndex: 100 },
  { daysSinceSnow: 3, involvementIndex: 79 },
  { daysSinceSnow: 4, involvementIndex: 55 },
  { daysSinceSnow: 5, involvementIndex: 41 },
  { daysSinceSnow: 6, involvementIndex: 33 },
  { daysSinceSnow: 7, involvementIndex: 28 },
];

interface BlueBirdRiskChartProps {
  data?: RiskPoint[];
}

const BlueBirdRiskChart = ({
  data = PLACEHOLDER_DATA,
}: BlueBirdRiskChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const clipId = `bluebird-reveal-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || data.length === 0) return;
    let cancelled = false;
    let playIn: (() => void) | null = null;

    function render() {
      if (cancelled || !svgRef.current || !containerRef.current) return;

      const container = containerRef.current;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);

      const margin = { top: 30, right: 24, bottom: 32, left: 32 };
      const innerW = W - margin.left - margin.right;
      const innerH = H - margin.top - margin.bottom;

      const g = svg
        .append("g")
        .attr("transform", `translate(${margin.left},${margin.top})`);

      const x = d3
        .scaleLinear()
        .domain(d3.extent(data, (d) => d.daysSinceSnow) as [number, number])
        .range([0, innerW]);

      const y = d3.scaleLinear().domain([0, 108]).range([innerH, 0]);

      g.append("g")
        .call(
          d3
            .axisLeft(y)
            .ticks(3)
            .tickSize(-innerW)
            .tickFormat(() => ""),
        )
        .call((axis) => axis.select(".domain").remove())
        .call((axis) =>
          axis
            .selectAll(".tick line")
            .attr("stroke", "currentColor")
            .attr("stroke-opacity", 0.15)
            .attr("stroke-dasharray", "2,4"),
        );

      g.append("g")
        .attr("transform", `translate(0,${innerH})`)
        .call(
          d3
            .axisBottom(x)
            .ticks(data.length)
            .tickFormat((d) => `${d}`)
            .tickSize(0),
        )
        .call((axis) => axis.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.7)
        .attr("font-size", 10)
        .attr("dy", "1.4em");

      g.append("g")
        .call(d3.axisLeft(y).ticks(3).tickSize(0))
        .call((axis) => axis.select(".domain").remove())
        .selectAll("text")
        .attr("fill", "currentColor")
        .attr("opacity", 0.7)
        .attr("font-size", 10);

      // A clip rect that grows from 0 to full width sweeps the area and
      // line in strictly left to right, matching the trend-line chart in
      // Section 01.
      svg
        .append("clipPath")
        .attr("id", clipId)
        .append("rect")
        .attr("x", 0)
        .attr("y", 0)
        .attr("width", 0)
        .attr("height", innerH);

      const revealGroup = g.append("g").attr("clip-path", `url(#${clipId})`);

      const area = d3
        .area<RiskPoint>()
        .x((d) => x(d.daysSinceSnow))
        .y0(innerH)
        .y1((d) => y(d.involvementIndex))
        .curve(d3.curveMonotoneX);

      revealGroup
        .append("path")
        .datum(data)
        .attr("d", area)
        .attr("fill", LINE_COLOR)
        .attr("opacity", 0.15);

      const line = d3
        .line<RiskPoint>()
        .x((d) => x(d.daysSinceSnow))
        .y((d) => y(d.involvementIndex))
        .curve(d3.curveMonotoneX);

      revealGroup
        .append("path")
        .datum(data)
        .attr("d", line)
        .attr("fill", "none")
        .attr("stroke", LINE_COLOR)
        .attr("stroke-width", 2)
        .attr("stroke-dasharray", "5,4")
        .attr("stroke-linejoin", "round");

      const peak = data.reduce((a, b) =>
        b.involvementIndex > a.involvementIndex ? b : a,
      );
      const peakDot = g
        .append("circle")
        .attr("cx", x(peak.daysSinceSnow))
        .attr("cy", y(peak.involvementIndex))
        .attr("r", 0)
        .attr("fill", LINE_COLOR);
      const peakLabel = g
        .append("text")
        .attr("x", x(peak.daysSinceSnow))
        .attr("y", y(peak.involvementIndex) - 10)
        .attr("text-anchor", "middle")
        .attr("font-family", "monospace")
        .attr("font-size", 10)
        .attr("fill", "currentColor")
        .attr("opacity", 0)
        .text("bluebird peak");

      const illustrativeLabel = svg
        .append("text")
        .attr("x", margin.left)
        .attr("y", 14)
        .attr("font-family", "monospace")
        .attr("font-size", 9.5)
        .attr("letter-spacing", "0.08em")
        .attr("fill", "currentColor")
        .attr("opacity", 0)
        .text("ILLUSTRATIVE — PENDING WEATHER-DATA JOIN");

      // Drawn once the chart actually scrolls into view.
      playIn = () => {
        svg
          .select(`#${clipId} rect`)
          .transition()
          .duration(1200)
          .ease(d3.easeCubicOut)
          .attr("width", innerW);
        peakDot
          .transition()
          .delay(1200)
          .duration(300)
          .ease(d3.easeBackOut.overshoot(2))
          .attr("r", 3.5);
        peakLabel.transition().delay(1300).duration(400).attr("opacity", 0.8);
        illustrativeLabel
          .transition()
          .delay(200)
          .duration(500)
          .attr("opacity", 0.5);
      };
    }

    render();

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          playIn?.();
          observer.disconnect();
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -25% 0px" },
    );
    observer.observe(containerRef.current);

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [data]);

  return (
    <div ref={containerRef} className="relative h-full w-full">
      <svg
        ref={svgRef}
        className="relative h-full w-full text-gray-700 dark:text-gray-300"
      />
    </div>
  );
};

export default BlueBirdRiskChart;
