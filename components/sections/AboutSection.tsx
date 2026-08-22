"use client";

import BlurText from "@/components/BlurText";
import AccidentChart from "@/components/about/AccidentChart";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";
import DispatchMeta from "@/components/sections/DispatchMeta";
import SectionEyebrow from "@/components/sections/SectionEyebrow";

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
          {/* Masthead */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl px-4 w-full">
            <DispatchMeta edition="Vol. I / No. 01" section="About" />
            <BlurText
              text="About the Project."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-5xl font-extrabold uppercase tracking-tight sm:text-7xl font-playfair-display"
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
            <div className="flex flex-col justify-center space-y-10 order-2 md:order-1 h-full md:border-r md:border-foreground/15 md:pr-10">
              <div className="flex flex-col space-y-3">
                <SectionEyebrow index="01" label="The Vision" />
                <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
                  The Vision
                </h2>
                <p className="text-muted-foreground leading-relaxed text-base first-letter:font-playfair-display first-letter:text-5xl first-letter:font-extrabold first-letter:text-foreground first-letter:float-left first-letter:leading-[0.8] first-letter:pr-2 first-letter:pt-1">
                  AVA Dash is an interactive platform built to shed light on
                  avalanche accidents in Switzerland. It turns decades of
                  complex incident data into clear, visual stories and factual
                  summaries.
                </p>
              </div>

              <div className="flex flex-col space-y-3">
                <SectionEyebrow index="02" label="The Data" />
                <h2 className="text-2xl font-bold tracking-tight font-playfair-display">
                  The Data
                </h2>
                <p className="text-muted-foreground leading-relaxed text-base">
                  Dive into a geographical map of incidents, analyze outcomes by
                  danger levels, examine severity distributions, and filter by
                  cantons or activities. The unvarnished facts at your
                  fingertips.
                </p>
              </div>
            </div>

            {/* Right Column: Chart */}
            <div className="w-full order-1 md:order-2 overflow-hidden flex flex-col justify-center h-full md:pl-2">
              <div className="p-1">
                <div className="h-[400px]">
                  <AccidentChart />
                </div>
                <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  Fig. 1 &mdash; Cumulative accidents, 1936&ndash;present
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </section>
  );
}
