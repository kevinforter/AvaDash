"use client";

import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import AccidentChart from "@/components/about/AccidentChart";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";

export default function AboutSection() {
  const { registerSection } = useSectionScroll();

  return (
    <section
      id="about"
      ref={(el) => registerSection("about", el)}
      className="flex min-h-screen w-full snap-start bg-background relative"
    >
      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-screen w-full">
        <div className="flex flex-col items-center max-w-6xl space-y-8 w-full max-h-full">
          {/* Header */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl px-4">
            <BlurText
              text="About the Project."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-5xl font-extrabold tracking-tight sm:text-7xl"
            />
            <div className="flex flex-row justify-center items-center">
              <BlurText
                text="Visualizing avalanche data to enhance mountain safety."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-xl text-muted-foreground sm:text-3xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "enhance" || segment === "safety."
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          {/* Two Column Layout like Research Page */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left w-full mt-8 flex-1">
            {/* Left Column: Text content */}
            <div className="flex flex-col justify-center space-y-10 order-2 md:order-1 h-full">
              <div className="flex flex-col space-y-3">
                <div className="flex items-center gap-4 mb-1">
                  <span className="text-4xl font-playfair-display italic text-muted-foreground/40">
                    01
                  </span>
                  <div className="h-px w-12 bg-border"></div>
                </div>
                <h2 className="text-2xl font-bold tracking-tight">
                  The Vision
                </h2>
                <p className="text-muted-foreground leading-relaxed text-base">
                  AVA Dash is an interactive platform built to shed light on
                  avalanche accidents in Switzerland. It turns decades of
                  complex incident data into clear, visual stories and factual
                  summaries.
                </p>
              </div>

              <div className="flex flex-col space-y-3">
                <div className="flex items-center gap-4 mb-1">
                  <span className="text-4xl font-playfair-display italic text-muted-foreground/40">
                    02
                  </span>
                  <div className="h-px w-12 bg-border"></div>
                </div>
                <h2 className="text-2xl font-bold tracking-tight">The Data</h2>
                <p className="text-muted-foreground leading-relaxed text-base">
                  Dive into a geographical map of incidents, analyze outcomes by
                  danger levels, examine severity distributions, and filter by
                  cantons or activities. The unvarnished facts at your
                  fingertips.
                </p>
              </div>
            </div>

            {/* Right Column: Chart */}
            <div className="w-full order-1 md:order-2 overflow-hidden flex flex-col justify-center h-full">
              <AccidentChart />
            </div>
          </div>

          <div className="pt-4 flex flex-wrap gap-6 justify-center w-full">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-8 h-12 text-base"
              asChild
            >
              <Link href="/">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Welcome
              </Link>
            </Button>
            <Button
              variant="default"
              size="lg"
              className="rounded-full px-8 h-12 text-base"
              asChild
            >
              <Link href="/dashboard">
                Explore Dashboard
                <ChevronRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
        </div>
      </main>
    </section>
  );
}
