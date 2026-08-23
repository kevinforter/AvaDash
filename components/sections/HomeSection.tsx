"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import BlurText from "@/components/BlurText";
import IntroLoader from "@/components/IntroLoader";
import { Github } from "lucide-react";
import { ParallaxHeroImages } from "@/components/ui/parallax-hero-images";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";

const INTRO_KEY = "ava-intro-seen";

const images = [
  "/avalanches/Jan_1968_Lawine_Breitzug_Galerie_Verschuettung_Raeumung_bw.jpg",
  "/avalanches/Lawine_Davos.webp",
  "/avalanches/Lawine_Davos_68.jpg",
  "/avalanches/Lawine_ETH.jpg",
  "/avalanches/SLF_2_05008_F_neg.jpg",
  "/avalanches/csm_194908_Vals_1951_Ausgraben_ArchivSLF_65496d7f15.jpg",
  "/avalanches/csm_Airolo_Lawinenkegel_1951_MFD_SLF_319a9f42ec.jpg",
];

export default function HomeSection() {
  const { registerSection } = useSectionScroll();

  // Always start as false so server & client render the same initial HTML
  const [loaderDone, setLoaderDone] = useState(false);

  // After hydration, skip the loader if already seen this session
  useEffect(() => {
    if (sessionStorage.getItem(INTRO_KEY) === "1") {
      setLoaderDone(true);
    }
  }, []);

  const handleDone = () => {
    sessionStorage.setItem(INTRO_KEY, "1");
    setLoaderDone(true);
  };

  return (
    <section
      id="home"
      ref={(el) => registerSection("home", el)}
      className="flex h-screen w-full bg-background relative overflow-hidden"
    >
      {!loaderDone && <IntroLoader onDone={handleDone} />}
      {loaderDone && <ParallaxHeroImages images={images} />}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center overscroll-none">
        <div className="flex flex-col items-center max-w-3xl space-y-6 drop-shadow-[0_0_20px_rgba(255,255,255,1)] dark:drop-shadow-[0_0_20px_rgba(0,0,0,1)]">
          {loaderDone && (
            <>
              <BlurText
                text="Welcome."
                delay={50}
                animateBy="words"
                direction="bottom"
                onAnimationComplete={() => {}}
                className="text-6xl font-extrabold tracking-tight sm:text-8xl text-neutral-800 dark:text-neutral-100"
              />
              <div className="flex flex-row items-center drop-shadow-[0_0_10px_rgba(255,255,255,0.8)] dark:drop-shadow-[0_0_10px_rgba(0,0,0,0.8)]">
                <BlurText
                  text="To Fabrice and Kevin's DAVI project."
                  delay={50}
                  animateBy="words"
                  direction="bottom"
                  onAnimationComplete={() => {}}
                  className="text-2xl text-neutral-600 dark:text-neutral-400 sm:text-4xl mb-8"
                  segmentClassName={(segment) =>
                    segment === "DAVI" || segment === "project."
                      ? "font-playfair-display italic tracking-tight text-foreground"
                      : ""
                  }
                />
              </div>
              <div className="flex gap-2 justify-center pt-4">
                <Button variant="default">
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
                <Button variant="default" size="icon">
                  <Link href="https://github.com/kevinforter/davi">
                    <Github />
                  </Link>
                </Button>
              </div>
            </>
          )}
        </div>
      </main>
    </section>
  );
}
