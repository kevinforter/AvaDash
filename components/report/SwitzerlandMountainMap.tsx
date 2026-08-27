"use client";

import React from "react";
import Image from "next/image";
import {
  CANTON_PATHS,
  CANTON_CENTROIDS,
  SWITZERLAND_VIEWBOX,
} from "@/lib/switzerlandCantonPaths";

const HIGHLIGHT_COLOR = "#4a8fb5";
const HIGHLIGHT_CANTONS = new Set(["GR", "VS"]);
const [VIEW_W, VIEW_H] = SWITZERLAND_VIEWBOX.split(" ").slice(2).map(Number);

type Peak = {
  id: string;
  name: string;
  canton: "GR" | "VS";
  elevation: number;
  note: string;
  x: number;
  y: number;
  edge: "left" | "right";
  image: string;
};

export const PEAKS: Peak[] = [
  {
    id: "matterhorn",
    name: "Matterhorn",
    canton: "VS",
    elevation: 4478,
    note: "Zermatt, on the Swiss–Italian border",
    x: 318,
    y: 462,
    edge: "left",
    image: "/Matterhorn.JPG",
  },
  {
    id: "bernina",
    name: "Piz Bernina",
    canton: "GR",
    elevation: 4049,
    note: "highest summit in Graubünden",
    x: 705,
    y: 352,
    edge: "right",
    image: "/Bernina_Sunrise.jpg",
  },
];

export function PeakCard({ peak }: { peak: Peak }) {
  return (
    <div
      className="relative aspect-[4/3] w-full overflow-hidden border-t-2 shadow-sm"
      style={{ borderColor: HIGHLIGHT_COLOR }}
    >
      <Image
        src={peak.image}
        alt={`${peak.name} (${peak.elevation} m, ${peak.canton})`}
        fill
        sizes="(min-width: 768px) 22vw, 90vw"
        className="object-cover"
      />
    </div>
  );
}

export default function SwitzerlandMountainMap() {
  return (
    <div className="w-full">
      <div className="relative w-full">
        <svg viewBox={SWITZERLAND_VIEWBOX} className="h-auto w-full">
          {Object.entries(CANTON_PATHS).map(([code, d]) => (
            <path
              key={code}
              d={d}
              fill={HIGHLIGHT_CANTONS.has(code) ? HIGHLIGHT_COLOR : "#9ca3af"}
              fillOpacity={HIGHLIGHT_CANTONS.has(code) ? 1 : 0.15}
              stroke="#ffffff"
              strokeWidth={1.5}
            />
          ))}
          {(["GR", "VS"] as const).map((code) => {
            const [x, y] = CANTON_CENTROIDS[code];
            return (
              <text
                key={code}
                x={x}
                y={y}
                textAnchor="middle"
                fontSize={16}
                fontWeight={700}
                fill="#ffffff"
              >
                {code}
              </text>
            );
          })}

          {/* Leader lines from each peak out to the map edge, toward its picture */}
          {PEAKS.map((peak) => (
            <line
              key={`line-${peak.id}`}
              x1={peak.x}
              y1={peak.y}
              x2={peak.edge === "left" ? 0 : VIEW_W}
              y2={peak.y}
              stroke={HIGHLIGHT_COLOR}
              strokeWidth={1.25}
              strokeDasharray="3 3"
              opacity={0.85}
            />
          ))}

          {/* Peak markers */}
          {PEAKS.map((peak) => (
            <g key={`dot-${peak.id}`}>
              <circle cx={peak.x} cy={peak.y} r={7} fill="none" stroke="#ffffff" strokeWidth={1.5} opacity={0.6} />
              <circle cx={peak.x} cy={peak.y} r={3.5} fill="#ffffff" stroke={HIGHLIGHT_COLOR} strokeWidth={2} />
            </g>
          ))}
        </svg>
      </div>

      <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        Fig. 6.1 &mdash; Graubünden and Valais (blue), the two cantons that
        carry most of Switzerland&apos;s high-alpine terrain, with two of
        their landmark 4&apos;000&nbsp;m peaks pinned for reference
      </div>
    </div>
  );
}
