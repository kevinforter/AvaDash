"use client";

import * as React from "react";
import BlurText from "@/components/BlurText";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";
import DispatchMeta from "@/components/sections/DispatchMeta";

export default function ContactSection() {
  const { registerSection } = useSectionScroll();

  return (
    <section
      id="contact"
      ref={(el) => registerSection("contact", el)}
      className="flex min-h-screen w-full snap-start bg-background relative"
    >
      <main className="flex-1 flex flex-col items-center justify-center p-4 text-center min-h-screen w-full">
        <div className="flex flex-col items-center max-w-4xl py-2 w-full">
          {/* Masthead */}
          <div className="flex flex-col items-center space-y-4 mb-6 px-4 w-full">
            <DispatchMeta edition="Vol. I / No. 06" section="Contact" />
            <BlurText
              text="The 🧠 of the project"
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-5xl font-extrabold tracking-tight sm:text-7xl text-center font-playfair-display"
            />
            <div className="flex flex-row justify-center items-center pt-2">
              <BlurText
                text="Hic aliquid debet esse, sed quid nescimus, et propterea hic textus latine est, quod sonum reddit callidum."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-xl text-muted-foreground sm:text-2xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "latine" || segment === "callidum."
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          {/* Profiles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mt-4 w-full max-w-4xl px-4">
            {/* Kevin */}
            <div className="flex flex-col items-center space-y-4 p-6 border border-foreground/20">
              <div className="w-40 h-40 overflow-hidden relative bg-white">
                <img
                  src="/Kevin.png"
                  alt="Kevin Forter"
                  className="w-full h-full object-cover contrast-125"
                />
              </div>
              <div className="text-center flex flex-col items-center w-full">
                <div className="space-y-1 mb-4">
                  <h2 className="text-3xl font-bold tracking-tight font-playfair-display">
                    Kevin Forter
                  </h2>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#1B5C85] font-medium">
                    BSc in Computer Science
                  </p>
                </div>
                <div className="h-px w-12 bg-foreground/20 mb-4"></div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-base italic text-muted-foreground leading-relaxed max-w-xs font-playfair-display">
                    &quot;Artificial Intelligence usually beats natural
                    stupidity.&quot;
                  </p>
                </div>
              </div>
            </div>

            {/* Fabrice */}
            <div className="flex flex-col items-center space-y-4 p-6 border border-foreground/20">
              <div className="w-40 h-40 overflow-hidden relative bg-white">
                <img
                  src="/Fabrice.png"
                  alt="Fabrice von Jüchen"
                  className="w-full h-full object-cover contrast-125"
                />
              </div>
              <div className="text-center flex flex-col items-center w-full">
                <div className="space-y-1 mb-4">
                  <h2 className="text-3xl font-bold tracking-tight font-playfair-display">
                    Fabrice von J&uuml;chen
                  </h2>
                  <p className="font-mono text-[10px] uppercase tracking-widest text-[#1B5C85] font-medium">
                    BSc in Computer Science
                  </p>
                </div>
                <div className="h-px w-12 bg-foreground/20 mb-4"></div>
                <div className="flex-1 flex items-center justify-center">
                  <p className="text-base italic text-muted-foreground leading-relaxed max-w-xs font-playfair-display">
                    &quot;If at first you don&apos;t succeed; call it version
                    1.0&quot;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </section>
  );
}
