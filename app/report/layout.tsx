import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Report",
  description:
    "The findings: ninety years of avalanche fatalities in Switzerland, by trend, altitude, region, activity, danger level and climate.",
};

export default function ReportLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
