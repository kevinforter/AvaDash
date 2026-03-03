import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "DAVI Dashboard",
  description: "Avalanche Data Visualization Dashboard",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <main>{children}</main>;
}
