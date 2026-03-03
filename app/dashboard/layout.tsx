import type { Metadata } from "next";
import PageTransition from "@/components/PageTransition";

export const metadata: Metadata = {
  title: "DAVI Dashboard",
  description: "Avalanche Data Visualization Dashboard",
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main style={{ overflow: "hidden", width: "100%", height: "100%" }}>
      <PageTransition>{children}</PageTransition>
    </main>
  );
}
