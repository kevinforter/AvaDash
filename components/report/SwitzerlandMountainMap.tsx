"use client";

import React from "react";
import Image from "next/image";
import { motion, useTransform, MotionValue } from "motion/react";
import {
  CANTON_PATHS,
  CANTON_CENTROIDS,
  SWITZERLAND_VIEWBOX,
} from "@/lib/switzerlandCantonPaths";

const HIGHLIGHT_COLOR = "#4a8fb5";
const HIGHLIGHT_CANTONS = new Set(["GR", "VS"]);
const [VIEW_W, VIEW_H] = SWITZERLAND_VIEWBOX.split(" ").slice(2).map(Number);

type Range = [number, number];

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

// The reveal is one deliberate sequence, not a simultaneous fade: VS →
// Matterhorn → GR → Piz Bernina. It's driven directly off scroll progress
// (0–1) through the pinned section, rather than off a timer, so the whole
// map, its peak markers, and the two <PeakCard>s (rendered separately on
// the page) all read as one continuous, scrubbable animation. Stages end
// by ~0.72 so the last ~28% of the pinned scroll range is a hold — time to
// see the finished map before the section releases.
const CANTON_RANGE: Record<string, Range> = { VS: [0, 0.08], GR: [0.38, 0.46] };
const CANTON_LABEL_RANGE: Record<string, Range> = {
  VS: [0.04, 0.12],
  GR: [0.42, 0.5],
};
const PEAK_LINE_RANGE: Record<string, Range> = {
  matterhorn: [0.1, 0.22],
  bernina: [0.48, 0.6],
};
const PEAK_MARKER_RANGE: Record<string, Range> = {
  matterhorn: [0.2, 0.28],
  bernina: [0.58, 0.66],
};
export const PEAK_CARD_RANGE: Record<string, Range> = {
  matterhorn: [0.22, 0.34],
  bernina: [0.6, 0.72],
};

export function PeakCard({
  peak,
  progress,
  range,
}: {
  peak: Peak;
  progress: MotionValue<number>;
  range: Range;
}) {
  const opacity = useTransform(progress, range, [0, 1]);
  const scale = useTransform(progress, range, [0.94, 1]);
  const y = useTransform(progress, range, [16, 0]);

  return (
    <motion.div
      className="relative aspect-[4/3] w-full overflow-hidden border-t-2 shadow-sm md:max-w-[200px]"
      style={{ borderColor: HIGHLIGHT_COLOR, opacity, scale, y }}
    >
      <motion.div
        className="relative h-full w-full"
        whileHover={{ scale: 1.08 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      >
        <Image
          src={peak.image}
          alt={`${peak.name} (${peak.elevation} m, ${peak.canton})`}
          fill
          sizes="(min-width: 768px) 22vw, 90vw"
          className="object-cover"
        />
      </motion.div>
    </motion.div>
  );
}

function PeakMapElements({
  peak,
  progress,
}: {
  peak: Peak;
  progress: MotionValue<number>;
}) {
  const lineRange = PEAK_LINE_RANGE[peak.id];
  const markerRange = PEAK_MARKER_RANGE[peak.id];
  const pathLength = useTransform(progress, lineRange, [0, 1]);
  const lineOpacity = useTransform(progress, lineRange, [0, 0.85]);
  const markerOpacity = useTransform(progress, markerRange, [0, 1]);
  const markerScale = useTransform(progress, markerRange, [0, 1]);

  return (
    <>
      <motion.line
        x1={peak.x}
        y1={peak.y}
        x2={peak.edge === "left" ? 0 : VIEW_W}
        y2={peak.y}
        stroke={HIGHLIGHT_COLOR}
        strokeWidth={1.25}
        strokeDasharray="3 3"
        style={{ pathLength, opacity: lineOpacity }}
      />
      <motion.g
        style={{
          opacity: markerOpacity,
          scale: markerScale,
          transformOrigin: `${peak.x}px ${peak.y}px`,
        }}
      >
        <circle
          cx={peak.x}
          cy={peak.y}
          r={7}
          fill="none"
          stroke="#ffffff"
          strokeWidth={1.5}
          opacity={0.6}
        />
        <circle
          cx={peak.x}
          cy={peak.y}
          r={3.5}
          fill="#ffffff"
          stroke={HIGHLIGHT_COLOR}
          strokeWidth={2}
        />
      </motion.g>
    </>
  );
}

function CantonHighlight({
  code,
  d,
  progress,
}: {
  code: string;
  d: string;
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, CANTON_RANGE[code], [0, 1]);
  return (
    <motion.path
      d={d}
      fill={HIGHLIGHT_COLOR}
      stroke="#ffffff"
      strokeWidth={1.5}
      style={{ opacity }}
    />
  );
}

function CantonLabel({
  code,
  progress,
}: {
  code: "GR" | "VS";
  progress: MotionValue<number>;
}) {
  const [x, y] = CANTON_CENTROIDS[code];
  const opacity = useTransform(progress, CANTON_LABEL_RANGE[code], [0, 1]);
  return (
    <motion.text
      x={x}
      y={y}
      textAnchor="middle"
      fontSize={16}
      fontWeight={700}
      fill="#ffffff"
      style={{ opacity }}
    >
      {code}
    </motion.text>
  );
}

export default function SwitzerlandMountainMap({
  progress,
}: {
  progress: MotionValue<number>;
}) {
  return (
    <div className="w-full">
      <div className="relative w-full">
        <svg viewBox={SWITZERLAND_VIEWBOX} className="h-auto w-full">
          {/* Every other canton is already there — just backdrop. Only VS
              and GR, the two this section is about, draw in on scroll. */}
          {Object.entries(CANTON_PATHS).map(([code, d]) =>
            HIGHLIGHT_CANTONS.has(code) ? (
              <CantonHighlight key={code} code={code} d={d} progress={progress} />
            ) : (
              <path
                key={code}
                d={d}
                fill="#9ca3af"
                fillOpacity={0.15}
                stroke="#ffffff"
                strokeWidth={1.5}
              />
            ),
          )}
          {(["GR", "VS"] as const).map((code) => (
            <CantonLabel key={code} code={code} progress={progress} />
          ))}

          {/* Leader lines from each peak out to the map edge, toward its
              picture, plus its marker — both driven by the same scroll
              range per peak. */}
          {PEAKS.map((peak) => (
            <PeakMapElements key={peak.id} peak={peak} progress={progress} />
          ))}
        </svg>
      </div>

      <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
        Fig. 6.1 &mdash; Graubünden and Valais (blue), the two cantons that
        carry most of Switzerland&apos;s high-alpine terrain, with two of their
        landmark 4&apos;000&nbsp;m peaks pinned for reference
      </div>
    </div>
  );
}
