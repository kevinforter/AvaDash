"use client";

import React from "react";
import { motion, useTransform, MotionValue } from "motion/react";

export interface HeroStat {
  label: string;
  value: string | number;
}

function formatValue(value: string | number) {
  return typeof value === "number"
    ? value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")
    : value;
}

// Four fixed keyframe sets, one per stat, each spanning the full 0-1 scroll
// track so the edges resolve cleanly: the first stat is already fully
// visible at progress 0 (nothing to scroll into yet) and the last stays
// fully visible at progress 1 (nothing left to scroll past). The interior
// stats cross-fade in a ±0.06 blend window centered on each quarter
// boundary (.25/.5/.75).
const STAT_FRAMES = [
  { input: [0, 0.19, 0.31], opacity: [1, 1, 0], y: [0, 0, -16] },
  { input: [0.19, 0.31, 0.44, 0.56], opacity: [0, 1, 1, 0], y: [16, 0, 0, -16] },
  { input: [0.44, 0.56, 0.69, 0.81], opacity: [0, 1, 1, 0], y: [16, 0, 0, -16] },
  { input: [0.69, 0.81, 1], opacity: [0, 1, 1], y: [16, 0, 0] },
] as const;

function StatFrame({
  stat,
  frame,
  progress,
}: {
  stat: HeroStat;
  frame: (typeof STAT_FRAMES)[number];
  progress: MotionValue<number>;
}) {
  const opacity = useTransform(progress, [...frame.input], [...frame.opacity]);
  const y = useTransform(progress, [...frame.input], [...frame.y]);

  return (
    <motion.div
      style={{ opacity, y }}
      className="absolute inset-0 flex flex-col items-center gap-1 text-center md:items-start md:text-left"
    >
      <span className="text-6xl font-bold tracking-tight font-playfair-display text-foreground sm:text-7xl">
        {formatValue(stat.value)}
      </span>
      <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        {stat.label}
      </span>
    </motion.div>
  );
}

export default function HeroStatCycler({
  stats,
  progress,
}: {
  stats: HeroStat[];
  progress: MotionValue<number>;
}) {
  return (
    <div className="relative h-[110px] w-full sm:h-[130px]">
      {stats.slice(0, STAT_FRAMES.length).map((stat, i) => (
        <StatFrame key={stat.label} stat={stat} frame={STAT_FRAMES[i]} progress={progress} />
      ))}
    </div>
  );
}
