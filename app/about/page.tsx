"use client";

import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import AccidentChart from "@/components/about/AccidentChart";

export default function About() {
  return (
    <div className="flex h-screen w-full bg-background relative overflow-y-auto scroll-smooth">
      <main className="flex-1 flex flex-col items-center justify-start p-8 text-center min-h-screen">
        <div className="flex flex-col items-center max-w-6xl space-y-16 py-12 w-full">
          {/* Header */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl mb-8 pt-8 px-4">
            <BlurText
              text="About the Project."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-6xl font-extrabold tracking-tight sm:text-8xl"
            />
            <div className="flex flex-row justify-center items-center pt-4">
              <BlurText
                text="Visualizing avalanche data to enhance mountain safety."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-2xl text-muted-foreground sm:text-4xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "enhance" || segment === "safety."
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          {/* Two Column Layout like Research Page */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start text-left w-full mt-16">
            {/* Left Column: Text content replacing the 3 cards */}
            <div className="flex flex-col space-y-12 order-2 md:order-1">
              <div className="flex flex-col space-y-4">
                <div className="flex items-center gap-4 mb-2">
                  <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                    01
                  </span>
                  <div className="h-px w-12 bg-border"></div>
                </div>
                <h2 className="text-3xl font-bold tracking-tight">
                  The Vision
                </h2>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  AVA Dash is an interactive platform built to shed light on
                  avalanche accidents in Switzerland. It turns decades of
                  complex incident data into clear, visual stories and factual
                  summaries.
                </p>
              </div>

              <div className="flex flex-col space-y-4">
                <div className="flex items-center gap-4 mb-2">
                  <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                    02
                  </span>
                  <div className="h-px w-12 bg-border"></div>
                </div>
                <h2 className="text-3xl font-bold tracking-tight">
                  The Audience
                </h2>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  Engineered for freeriders, ski tourers, and winter alpinists.
                  Whether you're a seasoned guide or a casual backcountry
                  enthusiast, the insights here empower you to make safer,
                  data-informed decisions.
                </p>
              </div>

              <div className="flex flex-col space-y-4">
                <div className="flex items-center gap-4 mb-2">
                  <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                    03
                  </span>
                  <div className="h-px w-12 bg-border"></div>
                </div>
                <h2 className="text-3xl font-bold tracking-tight">The Data</h2>
                <p className="text-muted-foreground leading-relaxed text-lg">
                  Dive into a geographical map of incidents, analyze outcomes by
                  danger levels, examine severity distributions, and filter by
                  cantons or activities. The unvarnished facts at your
                  fingertips.
                </p>
              </div>
            </div>

            {/* Right Column: Chart */}
            <div className="sticky top-8 w-full rounded-3xl bg-muted/20 border border-muted/50 shadow-2xl order-1 md:order-2 overflow-hidden flex flex-col">
              <AccidentChart />
            </div>
          </div>

          <div className="pt-24 pb-12 flex flex-wrap gap-6 justify-center w-full">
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
    </div>
  );
}
