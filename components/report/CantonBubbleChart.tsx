"use client";

import React, { useEffect, useRef } from "react";
import * as d3 from "d3";
import { CANTON_NAMES } from "@/lib/cantons";

const HIGHLIGHT_COLOR = "#4a8fb5";
const HIGHLIGHT_CANTONS = new Set(["GR", "VS"]);

interface CantonBubbleChartProps {
  data?: any[];
}

interface MuniLeaf {
  municipality: string;
  canton: string;
  count: number;
  dead: number;
}

interface CantonGroup {
  canton: string;
  children: MuniLeaf[];
}

const CantonBubbleChart = ({ data: raw = [] }: CantonBubbleChartProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current || raw.length === 0) return;
    let cancelled = false;
    let playIn: (() => void) | null = null;

    function render() {
      if (cancelled || !svgRef.current || !containerRef.current) return;

      // ── Aggregate accidents per canton → municipality ────────────────────
      const cantons = new Map<
        string,
        Map<string, { count: number; dead: number }>
      >();
      for (const row of raw) {
        const canton = row["canton"];
        if (!canton) continue;
        const municipality = row["municipality"] || "Unknown";
        const munis = cantons.get(canton) ?? new Map();
        const entry = munis.get(municipality) ?? { count: 0, dead: 0 };
        entry.count += 1;
        entry.dead += +(row["number.dead"] ?? 0) || 0;
        munis.set(municipality, entry);
        cantons.set(canton, munis);
      }

      const groups: CantonGroup[] = Array.from(cantons, ([canton, munis]) => ({
        canton,
        children: Array.from(munis, ([municipality, v]) => ({
          municipality,
          canton,
          count: v.count,
          dead: v.dead,
        })),
      }));
      if (groups.length === 0) return;

      const container = containerRef.current;
      const W = container.clientWidth;
      const H = container.clientHeight;
      if (W === 0 || H === 0) return;

      // ── Two-level circle pack: canton clusters → municipality bubbles ────
      const root = d3
        .hierarchy<{ children: CantonGroup[] }>({ children: groups } as any)
        .sum((d: any) => d.count ?? 0)
        .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));

      const pack = d3
        .pack<any>()
        .size([W, H])
        .padding((d: any) => (d.depth === 0 ? 10 : 1.5));
      pack(root as any);

      const cantonNodes = (root as any).children ?? [];
      const leaves = (root as any).leaves();

      const svg = d3.select(svgRef.current);
      svg.selectAll("*").remove();
      svg.attr("width", W).attr("height", H).attr("viewBox", `0 0 ${W} ${H}`);

      // ── Tooltip ───────────────────────────────────────────────────────────
      const tooltip = d3
        .select(container)
        .append("div")
        .attr("role", "tooltip")
        .style("position", "absolute")
        .style("pointer-events", "none")
        .style("opacity", "0")
        .style("background", "#1e293b")
        .style("color", "#f1f5f9")
        .style("border-radius", "8px")
        .style("padding", "8px 12px")
        .style("font-size", "12px")
        .style("line-height", "1.5")
        .style("white-space", "nowrap")
        .style("z-index", "10")
        .style("transform", "translate(-50%, -120%)")
        .style(
          "box-shadow",
          "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
        )
        .style("transition", "opacity 0.15s ease");

      // ── Canton cluster outlines (drawn first, underneath) ─────────────────
      svg
        .append("g")
        .selectAll("circle")
        .data(cantonNodes)
        .join("circle")
        .attr("cx", (d: any) => d.x)
        .attr("cy", (d: any) => d.y)
        .attr("r", (d: any) => d.r)
        .attr("fill", "none")
        .attr("stroke", (d: any) =>
          HIGHLIGHT_CANTONS.has(d.data.canton)
            ? HIGHLIGHT_COLOR
            : "currentColor",
        )
        .attr("stroke-opacity", (d: any) =>
          HIGHLIGHT_CANTONS.has(d.data.canton) ? 0.4 : 0.15,
        )
        .attr("stroke-width", 1);

      cantonNodes.forEach((d: any) => {
        if (d.r < 26) return;
        svg
          .append("text")
          .attr("x", d.x)
          .attr("y", d.y - d.r - 6)
          .attr("text-anchor", "middle")
          .attr("font-size", 11)
          .attr("font-weight", 700)
          .attr("letter-spacing", "0.08em")
          .attr(
            "fill",
            HIGHLIGHT_CANTONS.has(d.data.canton)
              ? HIGHLIGHT_COLOR
              : "currentColor",
          )
          .attr("opacity", HIGHLIGHT_CANTONS.has(d.data.canton) ? 1 : 0.5)
          .text(`${d.data.canton} · ${d.value}`);
      });

      // ── Municipality bubbles ────────────────────────────────────────────
      const node = svg
        .append("g")
        .selectAll("g")
        .data(leaves)
        .join("g")
        .attr("transform", (d: any) => `translate(${d.x},${d.y})`)
        .style("cursor", "pointer")
        .on("mouseenter", function (event, d: any) {
          const [mx, my] = d3.pointer(event, container);
          tooltip
            .style("left", `${mx}px`)
            .style("top", `${my}px`)
            .style("opacity", "0.95")
            .html(
              `<div class="font-semibold">${d.data.municipality}</div>` +
                `<div class="text-gray-300">${CANTON_NAMES[d.data.canton] ?? d.data.canton} (${d.data.canton})</div>` +
                `<div class="text-gray-400">${d.data.count} accidents · ${d.data.dead} fatalities</div>`,
            );
        })
        .on("mousemove", function (event) {
          const [mx, my] = d3.pointer(event, container);
          tooltip.style("left", `${mx}px`).style("top", `${my}px`);
        })
        .on("mouseleave", function () {
          tooltip.style("opacity", "0");
        });

      // Gray municipality bubbles are already there — only GR and VS, the
      // two cantons the section is actually about, animate in on scroll.
      const highlighted = (d: any) => HIGHLIGHT_CANTONS.has(d.data.canton);

      node
        .filter((d: any) => !highlighted(d))
        .append("circle")
        .attr("r", (d: any) => d.r)
        .attr("fill", "currentColor")
        .attr("opacity", 0.18);

      const highlightCircles = node
        .filter(highlighted)
        .append("circle")
        .attr("r", 0)
        .attr("fill", HIGHLIGHT_COLOR)
        .attr("opacity", 0.85);

      node
        .filter((d: any) => !highlighted(d) && d.r > 13)
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "0.32em")
        .attr("font-size", (d: any) => Math.min(11, d.r * 0.3))
        .attr("font-weight", 600)
        .attr("fill", "currentColor")
        .attr("opacity", 0.6)
        .text((d: any) =>
          d.data.municipality.length > 12
            ? `${d.data.municipality.slice(0, 11)}…`
            : d.data.municipality,
        );

      const highlightLabels = node
        .filter((d: any) => highlighted(d) && d.r > 13)
        .append("text")
        .attr("text-anchor", "middle")
        .attr("dy", "0.32em")
        .attr("font-size", (d: any) => Math.min(11, d.r * 0.3))
        .attr("font-weight", 600)
        .attr("fill", "#ffffff")
        .attr("opacity", 0)
        .text((d: any) =>
          d.data.municipality.length > 12
            ? `${d.data.municipality.slice(0, 11)}…`
            : d.data.municipality,
        );

      playIn = () => {
        highlightCircles
          .transition()
          .duration(500)
          .delay((_: any, i: number) => i * 5)
          .ease(d3.easeBackOut.overshoot(1.4))
          .attr("r", (d: any) => d.r);

        highlightLabels
          .transition()
          .delay(350)
          .duration(400)
          .attr("opacity", 1);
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
      if (containerRef.current) {
        d3.select(containerRef.current).selectAll("[role='tooltip']").remove();
      }
    };
  }, [raw]);

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full text-gray-400 dark:text-gray-600"
    >
      <svg ref={svgRef} className="h-full w-full" />
    </div>
  );
};

export default CantonBubbleChart;
