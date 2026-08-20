"use client";

import * as React from "react";
import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ChevronRight, ExternalLink } from "lucide-react";
import Image from "next/image";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";

export default function DataSourceSection() {
  const { registerSection } = useSectionScroll();

  return (
    <section
      id="data-source"
      ref={(el) => registerSection("data-source", el)}
      className="flex min-h-screen w-full snap-start bg-background relative"
    >
      <main className="flex-1 flex flex-col items-center justify-start p-8 text-center min-h-screen">
        <div className="flex flex-col items-center max-w-6xl space-y-16 py-12 w-full">
          {/* Header */}
          <div className="flex flex-col items-center space-y-6 mb-16 pt-8 w-full">
            <BlurText
              text="Data Source."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-6xl font-extrabold tracking-tight sm:text-8xl"
            />
            <div className="flex flex-row justify-center items-center pt-4">
              <BlurText
                text="Background information on avalanche accidents in Switzerland."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-2xl text-muted-foreground sm:text-4xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "avalanche" || segment === "accidents"
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
            <div className="flex flex-col md:flex-row items-center md:items-start justify-between w-full mt-12 gap-12">
              <p className="text-muted-foreground leading-relaxed text-lg flex-1 text-left">
                The datasets on avalanche accidents in Switzerland provide an
                extensive overview of avalanche incidents involving individuals
                from two starting points: one dataset documents all known
                incidents with at least one person involved since 1970/71, while
                the other records fatal avalanches dating back to 1936/37. Each
                dataset is updated annually following the close of the
                hydrological year (October 1 to September 30) to ensure current
                and comprehensive coverage.
              </p>

              <div className="flex flex-col items-center shrink-0">
                <a
                  href="https://www.slf.ch"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relative w-32 h-32 md:w-40 md:h-40 rounded-2xl shadow-xl flex items-center justify-center overflow-hidden transition-all duration-300"
                  style={{ backgroundColor: "#1B5C85" }}
                >
                  <Image
                    src="/SLF-Logo-Colored.svg"
                    alt="SLF Logo"
                    fill
                    className="object-contain p-6"
                  />
                </a>
                <div className="text-center mt-4">
                  <div className="text-xs font-semibold text-primary/80 uppercase tracking-widest mb-1">
                    Data Provider
                  </div>
                  <div className="text-sm font-bold tracking-tight text-foreground leading-snug">
                    {`WSL-Institut für Schnee- und\nLawinenforschung SLF`}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 1 */}
          <div className="grid grid-cols-1 gap-12 text-left w-full mt-24">
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  01
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Dataset 1: Avalanche accidents since 1970/71
              </h2>
              <div className="text-muted-foreground leading-relaxed text-lg space-y-4">
                <p>
                  This dataset covers all avalanche incidents in Switzerland
                  involving at least one person. The record begins on October 1,
                  1970, and continues annually. Detailed information available
                  for each incident includes:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-foreground/80 my-6">
                  <li>
                    <strong>Avalanche Identifier:</strong> A unique ID for each
                    accident
                  </li>
                  <li>
                    <strong>Accident Date and Accuracy:</strong> Date with a
                    range indicating the precision in days
                  </li>
                  <li>
                    <strong>Location Data:</strong> Canton, municipality,
                    latitude, longitude, and accuracy in meters
                  </li>
                  <li>
                    <strong>Terrain Information:</strong> Elevation, slope
                    aspect (main orientation), and steepest slope inclination
                    within the start zone
                  </li>
                  <li>
                    <strong>Forecasted Danger Levels:</strong> Avalanche danger
                    forecasted at the time of the accident, specifying two
                    levels
                  </li>
                  <li>
                    <strong>Accident Zone:</strong> Information on whether the
                    accident was within the most dangerous aspect and elevation
                    mentioned in the forecast
                  </li>
                  <li>
                    <strong>Casualty Details:</strong> Counts of individuals
                    caught, fully buried, and deceased
                  </li>
                  <li>
                    <strong>Activity Context:</strong> The accident party&apos;s
                    activity or location at the time of the incident
                  </li>
                </ul>
                <p>
                  The dataset is a critical resource for understanding avalanche
                  dynamics and human vulnerability in alpine environments.
                  Funding for this dataset is provided by the Swiss Federal
                  Institute for Forest, Snow, and Landscape Research (WSL).
                </p>
                <div className="pt-4">
                  <a
                    href="https://www.envidat.ch/dataset/avalanche-accidents-in-switzerland-since-1970-71"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    Source: Avalanche accidents in switzerland since 1970-71
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2 */}
          <div className="grid grid-cols-1 gap-12 text-left w-full mt-32">
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  02
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Dataset 2: Fatal avalanche accidents since 1936/37
              </h2>
              <div className="text-muted-foreground leading-relaxed text-lg space-y-4">
                <p>
                  The fatal avalanche accident dataset provides records of
                  incidents with at least one fatality, dating back to October
                  1, 1936. This dataset contains similar fields to the first
                  dataset, with a particular focus on fatal events:
                </p>
                <ul className="list-disc pl-6 space-y-2 text-foreground/80 my-6">
                  <li>
                    <strong>Avalanche identifier and accident date:</strong>{" "}
                    Similar to the general accident dataset, with date precision
                  </li>
                  <li>
                    <strong>Hydrological year:</strong> Each record corresponds
                    to a hydrological year from October 1 to September 30
                  </li>
                  <li>
                    <strong>Geolocation data:</strong> Includes canton,
                    municipality, latitude, longitude, accuracy, and elevation
                    of the start zone
                  </li>
                  <li>
                    <strong>Terrain and slope:</strong> Information on slope
                    aspect and inclination
                  </li>
                  <li>
                    <strong>
                      Forecasted Danger Levels and Core Zone Presence:
                    </strong>{" "}
                    Danger levels and whether the incident occurred in the
                    forecasted core danger zone
                  </li>
                  <li>
                    <strong>Fatalities and other casualties:</strong> Counts of
                    deceased, caught, and fully buried individuals
                  </li>
                  <li>
                    <strong>Context of accident party:</strong> Description of
                    the activity or location of those involved at the incident
                    time
                  </li>
                </ul>
                <p>
                  The data provides a historical perspective on avalanche
                  fatalities, aiding in risk assessment and improving safety
                  protocols. This dataset is funded by the Swiss Institute for
                  Snow and Avalanche Research (SLF).
                </p>
                <div className="pt-4">
                  <a
                    href="https://www.envidat.ch/dataset/fatal-avalanche-accidents-in-switzerland-since-1936-37"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center font-medium text-primary hover:text-primary/80 transition-colors"
                  >
                    Source: Avalanche accidents in switzerland since 1936-37
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* Conclusion */}
          <div className="flex flex-col items-center justify-center space-y-16 mt-24 max-w-4xl text-center w-full">
            <p className="text-muted-foreground leading-relaxed text-lg italic text-left">
              Both datasets are bound by Terms of Use that must be adhered to by
              users, ensuring ethical and responsible use of the data. They
              serve as valuable resources for avalanche researchers, safety
              planners, and policymakers working to mitigate avalanche risks and
              improve public safety in avalanche-prone areas.
            </p>
          </div>

          <div className="pt-24 pb-12 flex flex-wrap gap-6 justify-center w-full">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-8 h-12 text-base"
              asChild
            >
              <Link href="/research">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Research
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
