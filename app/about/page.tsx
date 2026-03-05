"use client";

import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";

export default function About() {
  return (
    <div className="flex min-h-screen w-full bg-background relative overflow-y-auto">
      <main className="flex-1 flex flex-col items-center justify-center p-8 text-center min-h-[100vh]">
        <div className="flex flex-col items-center max-w-5xl space-y-16 py-12">
          <div className="space-y-6 max-w-3xl">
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
                className="text-xl text-muted-foreground sm:text-3xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-left mt-16 w-full">
            <div className="flex flex-col space-y-4 p-6 bg-muted/30 rounded-3xl border border-muted/50 backdrop-blur-sm transition-all hover:bg-muted/50 hover:-translate-y-1 duration-300">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <span className="text-xl font-bold text-primary">01</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">The Vision</h2>
              <p className="text-muted-foreground leading-relaxed text-lg">
                AVA Dash is an interactive platform built to shed light on
                avalanche accidents in Switzerland. It turns decades of complex
                incident data into clear, visual stories and factual summaries.
              </p>
            </div>

            <div className="flex flex-col space-y-4 p-6 bg-muted/30 rounded-3xl border border-muted/50 backdrop-blur-sm transition-all hover:bg-muted/50 hover:-translate-y-1 duration-300">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <span className="text-xl font-bold text-primary">02</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">
                The Audience
              </h2>
              <p className="text-muted-foreground leading-relaxed text-lg">
                Engineered for freeriders, ski tourers, and winter alpinists.
                Whether you're a seasoned guide or a casual backcountry
                enthusiast, the insights here empower you to make safer,
                data-informed decisions.
              </p>
            </div>

            <div className="flex flex-col space-y-4 p-6 bg-muted/30 rounded-3xl border border-muted/50 backdrop-blur-sm transition-all hover:bg-muted/50 hover:-translate-y-1 duration-300">
              <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center mb-2">
                <span className="text-xl font-bold text-primary">03</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight">The Data</h2>
              <p className="text-muted-foreground leading-relaxed text-lg">
                Dive into a geographical map of incidents, analyze outcomes by
                danger levels, examine severity distributions, and filter by
                cantons or activities. The unvarnished facts at your fingertips.
              </p>
            </div>
          </div>

          <div className="pt-12 flex flex-wrap gap-6 justify-center w-full">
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
