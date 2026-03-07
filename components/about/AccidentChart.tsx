"use client";

import React, { useEffect, useState } from "react";
import * as d3 from "d3";
import { TrendingUp } from "lucide-react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

const chartConfig = {
  cumulative: {
    label: "Total Accidents",
    color: "hsl(var(--primary))",
  },
} satisfies ChartConfig;

export default function AccidentChart() {
  const [data, setData] = useState<{ year: string; cumulative: number }[]>([]);
  const [totalAccidents, setTotalAccidents] = useState<number>(0);

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      const raw = await d3.csv(
        "/avalanche_accidents_fatal_switzerland_since_1936.csv",
      );
      if (cancelled) return;

      setTotalAccidents(raw.length);

      // Group by hydrological.year
      const countsByYear: Record<string, number> = {};
      for (const row of raw) {
        let year = row["hydrological.year"] || "";
        if (!year) {
          const date = row["date"];
          if (date) {
            year = date.split("-")[0];
          } else {
            year = "Unknown";
          }
        }
        if (year !== "Unknown") {
          countsByYear[year] = (countsByYear[year] || 0) + 1;
        }
      }

      // Sort years
      const sortedYears = Object.keys(countsByYear).sort((a, b) =>
        a.localeCompare(b),
      );

      const chartData: { year: string; cumulative: number }[] = [];
      let cumulativeSum = 0;

      for (const year of sortedYears) {
        cumulativeSum += countsByYear[year];
        // format year nicely e.g. "1936/37" -> "1936"
        const displayYear = year.split("/")[0];
        chartData.push({
          year: displayYear,
          cumulative: cumulativeSum,
        });
      }

      // To make the area chart smoother, maybe keep the most recent years or keep all
      setData(chartData);
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  if (data.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center p-8 bg-muted/10 rounded-3xl animate-pulse">
        <span className="text-muted-foreground">Loading chart...</span>
      </div>
    );
  }

  return (
    <div className="relative flex flex-col w-full h-full min-h-[400px] justify-center pt-8">
      <div className="absolute top-4 left-6 z-10 flex flex-col items-start space-y-1">
        <span className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Total Accidents Recorded
        </span>
        <span className="text-5xl md:text-7xl font-extrabold tracking-tighter text-foreground font-mono">
          {totalAccidents.toLocaleString()}
        </span>
      </div>

      <div className="mt-20 w-full grow px-2 md:px-6 h-[300px]">
        <ChartContainer config={chartConfig} className="w-full h-full">
          <AreaChart
            data={data}
            margin={{
              top: 10,
              left: 0,
              right: 0,
              bottom: 0,
            }}
          >
            <defs>
              <linearGradient id="fillCumulative" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="5%"
                  stopColor="var(--color-cumulative)"
                  stopOpacity={0.8}
                />
                <stop
                  offset="95%"
                  stopColor="var(--color-cumulative)"
                  stopOpacity={0.1}
                />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              vertical={false}
              className="stroke-muted"
            />
            <XAxis
              dataKey="year"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value}
              className="text-xs text-muted-foreground"
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              orientation="right"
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
                  className="bg-background/95 backdrop-blur-sm border-muted/50 rounded-xl"
                />
              }
            />
            <Area
              dataKey="cumulative"
              type="monotone"
              fill="url(#fillCumulative)"
              stroke="var(--color-cumulative)"
              strokeWidth={3}
              activeDot={{
                r: 6,
                fill: "var(--color-cumulative)",
                stroke: "var(--background)",
                strokeWidth: 2,
              }}
            />
          </AreaChart>
        </ChartContainer>
      </div>
      <div className="px-6 pb-4 mt-4 flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <TrendingUp className="h-4 w-4 text-primary" />
          <span>Showing cumulative growth since 1936</span>
        </div>
      </div>
    </div>
  );
}
