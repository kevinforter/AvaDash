"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import BlurText from "@/components/BlurText";
import IntroLoader from "@/components/IntroLoader";
import { Github } from "lucide-react";

const INTRO_KEY = "ava-intro-seen";

export default function Home() {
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
    <div className="flex h-screen w-full bg-background relative overflow-hidden">
      {!loaderDone && <IntroLoader onDone={handleDone} />}
      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center overscroll-none">
        <div className="flex flex-col items-center max-w-3xl space-y-6">
          {loaderDone && (
            <>
              <BlurText
                text="Welcome."
                delay={50}
                animateBy="words"
                direction="bottom"
                onAnimationComplete={() => {}}
                className="text-6xl font-extrabold tracking-tight sm:text-8xl"
              />
              <div className="flex flex-row items-center">
                <BlurText
                  text="To Fabrice and Kevin's DAVI project."
                  delay={50}
                  animateBy="words"
                  direction="bottom"
                  onAnimationComplete={() => {}}
                  className="text-2xl text-muted-foreground sm:text-4xl mb-8"
                  segmentClassName={(segment) =>
                    segment === "DAVI" || segment === "project."
                      ? "font-playfair-display italic tracking-tight"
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
    </div>
  );
}
