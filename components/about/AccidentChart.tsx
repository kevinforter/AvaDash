"use client";

import React, { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { useInView } from "motion/react";
import { TrendingUp } from "lucide-react";
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { NumberTicker } from "@/components/ui/number-ticker";
import CountUp from "@/components/CountUp";

import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const chartConfig = {
  cumulative: {
    label: "Total Accidents",
    color: "var(--primary)",
  },
} satisfies ChartConfig;

export default function AccidentChart() {
  const [data, setData] = useState<{ year: number; cumulative: number }[]>([]);
  const [totalAccidents, setTotalAccidents] = useState<number>(0);
  const chartWrapperRef = useRef<HTMLDivElement>(null);
  const isChartInView = useInView(chartWrapperRef, { once: true, margin: "0px" });

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      const raw = await d3.csv(
        "/avalanche_accidents_fatal_switzerland_since_1936.csv",
      );
      if (cancelled) return;

      setTotalAccidents(raw.length);

      // Group by integer year directly
      const countsByYear: Record<number, number> = {};
      for (const row of raw) {
        let yearStr = row["hydrological.year"] || "";
        if (!yearStr) {
          const date = row["date"];
          if (date) {
            yearStr = date.split("-")[0];
          }
        }

        if (yearStr) {
          const parsedYear = parseInt(yearStr.split("/")[0], 10);
          if (!isNaN(parsedYear)) {
            countsByYear[parsedYear] = (countsByYear[parsedYear] || 0) + 1;
          }
        }
      }

      // Sort years
      const sortedYears = Object.keys(countsByYear)
        .map(Number)
        .sort((a, b) => a - b);

      const chartData: { year: number; cumulative: number }[] = [];
      let cumulativeSum = 0;

      for (const year of sortedYears) {
        cumulativeSum += countsByYear[year];
        chartData.push({
          year: year,
          cumulative: cumulativeSum,
        });
      }

      setData(chartData);
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div
      ref={chartWrapperRef}
      className="relative flex flex-col w-full h-full min-h-[400px] justify-center pt-8"
    >
      {data.length === 0 ? (
        <div className="flex h-full w-full items-center justify-center p-8 bg-muted/10 rounded-3xl animate-pulse">
          <span className="text-muted-foreground">Loading chart...</span>
        </div>
      ) : (
        <>
          <div className="absolute top-4 left-6 z-10 flex flex-col items-start space-y-1">
            <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
              Total Accidents Recorded
            </span>
            <span className="text-5xl md:text-7xl font-extrabold tracking-tighter text-foreground font-mono">
              <CountUp from={1000} to={totalAccidents} separator="." duration={1} />
            </span>
          </div>

          <div className="mt-20 w-full grow px-2 md:px-6 h-[300px]">
            {isChartInView && (
              <ChartContainer config={chartConfig} className="w-full h-full">
                <LineChart
                  data={data}
                  margin={{
                    top: 10,
                    left: 0,
                    right: 0,
                    bottom: 10,
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    className="stroke-muted"
                  />
                  <XAxis
                    dataKey="year"
                    type="category"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={12}
                    interval="preserveStartEnd"
                    ticks={
                      data.length > 0 ? [1936, data[data.length - 1].year] : []
                    }
                    tickFormatter={(value) => String(value)}
                    className="text-xs text-muted-foreground"
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    orientation="right"
                    type="number"
                    ticks={[0, 1400]}
                    domain={[0, 1400]}
                    className="text-xs text-muted-foreground"
                  />
                  <ChartTooltip
                    cursor={{
                      stroke: "var(--color-cumulative)",
                      strokeWidth: 2,
                      strokeDasharray: "4 4",
                    }}
                    content={
                      <ChartTooltipContent
                        indicator="dot"
                        hideLabel
                        className="bg-background/95 backdrop-blur-sm border-muted/50 rounded-xl"
                      />
                    }
                  />
                  <Line
                    dataKey="cumulative"
                    type="monotone"
                    stroke="var(--color-cumulative)"
                    strokeWidth={3}
                    dot={false}
                    animationDuration={3200}
                    animationEasing="ease-in-out"
                    activeDot={{
                      r: 6,
                      fill: "var(--color-cumulative)",
                      stroke: "var(--background)",
                      strokeWidth: 2,
                    }}
                  />
                </LineChart>
              </ChartContainer>
            )}
          </div>
          <div className="px-6 pb-4 mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span>Showing cumulative growth since 1936</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
