"use client";

import React, { useMemo } from "react";
import * as d3 from "d3";
import Image from "next/image";

const HIGHLIGHT = "#4a8fb5";

interface AltitudeOverlayProps {
  data?: any[];
}

export default function AltitudeOverlay({
  data: raw = [],
}: AltitudeOverlayProps) {
  const stats = useMemo(() => {
    const elevations: number[] = [];
    for (const row of raw) {
      const e = +row["start.zone.elevation"];
      if (!isNaN(e) && e > 0) elevations.push(e);
    }
    if (elevations.length === 0) return null;

    const minE = Math.floor((d3.min(elevations) as number) / 500) * 500;
    const maxE = Math.ceil((d3.max(elevations) as number) / 500) * 500;
    const lines = d3.range(minE, maxE + 1, 500);

    const bands = lines.slice(0, -1).map((start, i) => {
      const end = lines[i + 1];
      const count = elevations.filter((e) => e >= start && e < end).length;
      return { start, end, count };
    });

    const peak = bands.reduce((a, b) => (b.count > a.count ? b : a));
    const total = elevations.length;

    const toTop = (elevation: number) =>
      ((maxE - elevation) / (maxE - minE)) * 100;

    return { minE, maxE, lines, bands, peak, total, toTop };
  }, [raw]);

  if (!stats) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
        Loading elevation data…
      </div>
    );
  }

  const { lines, peak, total, toTop } = stats;
  const peakShare = Math.round((peak.count / total) * 100);

  return (
    <div className="w-full">
      <div className="relative w-full aspect-3/2 overflow-hidden">
        <Image
          src="/mountain_nbg.png"
          alt="Winter mountain terrain"
          fill
          className="object-cover grayscale"
          priority={false}
        />

        {/* Highlighted band — the elevation range with the most accidents */}
        <div
          className="absolute inset-x-0 border-y"
          style={{
            top: `${toTop(peak.end)}%`,
            height: `${toTop(peak.start) - toTop(peak.end)}%`,
            backgroundColor: `${HIGHLIGHT}33`,
            borderColor: `${HIGHLIGHT}99`,
          }}
        />

        {/* Elevation grid lines */}
        {lines.map((elevation) => (
          <div
            key={elevation}
            className="absolute inset-x-0 flex items-center"
            style={{ top: `${toTop(elevation)}%` }}
          >
            <div
              className="h-px w-full border-t border-dashed"
              style={{ borderColor: `${HIGHLIGHT}` }}
            />
            <span className="absolute left-2 -translate-y-1/2 rounded-sm bg-black/60 px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-white">
              {elevation.toLocaleString("de-CH")} m
            </span>
          </div>
        ))}

        {/* Peak band callout */}
        <div
          className="absolute right-2 -translate-y-1/2 rounded-sm px-2 py-1 font-mono text-[10px] uppercase tracking-widest text-white shadow-sm"
          style={{
            top: `${(toTop(peak.start) + toTop(peak.end)) / 2}%`,
            backgroundColor: HIGHLIGHT,
          }}
        >
          {peak.start}&ndash;{peak.end} m &middot; {peakShare}% of accidents
        </div>
      </div>
      <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        Fig. 4.1 &mdash; Start-zone elevation of every recorded accident, banded
        in 500&nbsp;m steps
      </div>
    </div>
  );
}
