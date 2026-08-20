"use client";

import * as React from "react";
import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";

export default function DesignChoicesSection() {
  const { registerSection } = useSectionScroll();

  return (
    <section
      id="design-choices"
      ref={(el) => registerSection("design-choices", el)}
      className="flex min-h-screen w-full snap-start bg-background relative"
    >
      <main className="flex-1 flex flex-col items-center justify-start p-8 text-center min-h-screen">
        <div className="flex flex-col items-center max-w-5xl py-12 w-full">
          {/* Header */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl mb-24 pt-8 px-4">
            <BlurText
              text="Design Choices."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-6xl font-extrabold tracking-tight sm:text-8xl text-center"
            />
            <div className="flex flex-row justify-center items-center pt-4">
              <BlurText
                text="The principles guiding our visualization."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-2xl text-muted-foreground sm:text-4xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "principles" || segment === "visualization."
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-24 w-full text-left px-4 md:px-8">
            {/* Section 1 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  01
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Foundations of visual design
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  Our visualization demonstrates a clean, intuitive layout with
                  clear distinctions between different data sections. The map,
                  charts, and metrics are organized to prioritize usability. The
                  choice of colors is effective, with danger levels
                  transitioning from green to red for intuitive severity
                  grading. Typography is legible, with key statistics
                  prominently highlighted (e.g., total caught people). The use
                  of ample white space reduces cognitive load, while consistent
                  iconography (such as the filter symbol) reinforces
                  understanding and guides user actions.
                </p>
              </div>
            </div>

            {/* Section 2 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  02
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Fundamental principles of analytical design (Tufte)
              </h2>
              <div className="flex flex-col xl:flex-row gap-12 items-start max-w-full">
                <div className="text-muted-foreground leading-relaxed text-xl space-y-4 flex-1 max-w-4xl">
                  <p>
                    Our visualization adheres to Edward Tufte’s principles by
                    maximizing information density while avoiding unnecessary
                    clutter. The map takes center stage, providing spatial
                    context for accidents, while supplementary graphs give
                    temporal, categorical, and quantitative perspectives. The
                    “top 5 most caught people” treemap efficiently combines
                    ranking and proportion in a compact design. Overall, the
                    visualization aligns with Tufte’s emphasis on presenting
                    multi-dimensional data coherently for quick insights and
                    decision-making.
                  </p>
                </div>
                <div className="w-full xl:w-[600px] flex flex-row gap-6 shrink-0">
                  <div className="relative w-1/2 aspect-4/5 overflow-hidden rounded-3xl shadow-lg">
                    <Image
                      src="/Edward_Tufte.jpg"
                      alt="Edward Tufte"
                      fill
                      sizes="(max-width: 1280px) 50vw, 300px"
                      className="object-cover"
                    />
                  </div>
                  <div className="relative w-1/2 aspect-4/5 overflow-hidden rounded-3xl shadow-lg mt-12">
                    <Image
                      src="/Beautiful_Evidence.jpg"
                      alt="Beautiful Evidence"
                      fill
                      sizes="(max-width: 1280px) 50vw, 300px"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  03
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Data-Ink ratio (Tufte)
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  Our visualization optimizes the data-ink ratio by prioritizing
                  essential data over non-informative elements. Non-essential
                  features, like excessive borders or decorative visuals, are
                  intentionally omitted. Instead, ink is devoted to meaningful
                  elements, such as map points, danger level bars, and trend
                  lines. Titles and legends are concise yet informative. This
                  approach ensures that every graphical element contributes
                  directly to understanding the data without unnecessary
                  distractions.
                </p>
              </div>
            </div>

            {/* Section 4 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  04
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Human perception
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  Our visualization leverages Gestalt principles to enhance
                  comprehension. For instance, proximity and similarity group
                  related elements, such as activity distribution and danger
                  levels. Colors are used to distinguish categories and
                  severity, making patterns easily recognizable. The timeline
                  chart uses line thickness and color variation to emphasize
                  trends and relationships, aligning with how humans perceive
                  contrasts. Additionally, interactions strengthen perception by
                  linking map points with hovered chart elements, encouraging
                  exploration and deeper understanding.
                </p>
              </div>
            </div>

            {/* Section 5 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  05
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Tasks in data visualization
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>Our visualization supports several critical tasks:</p>
                <ul className="list-disc pl-6 space-y-3">
                  <li>
                    <strong className="text-foreground font-medium">
                      Overview:
                    </strong>{" "}
                    Users can quickly identify the geographic distribution and
                    severity of accidents across Switzerland.
                  </li>
                  <li>
                    <strong className="text-foreground font-medium">
                      Comparison:
                    </strong>{" "}
                    Charts and maps allow users to compare activity types,
                    danger levels, and regions.
                  </li>
                  <li>
                    <strong className="text-foreground font-medium">
                      Trend identification:
                    </strong>{" "}
                    The timeline chart highlights historical trends and
                    anomalies, such as peaks in accidents.
                  </li>
                  <li>
                    <strong className="text-foreground font-medium">
                      Detail exploration:
                    </strong>{" "}
                    Hovering interactions provide detailed insights into
                    specific data points, such as linked map locations or chart
                    values.
                  </li>
                </ul>
              </div>
            </div>

            {/* Section 6 */}
            <div className="flex flex-col space-y-6">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  06
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Interaction concept
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  The interactivity in our visualization, particularly the
                  brushing and linking, significantly enhances the user
                  experience. When users hover over charts, corresponding points
                  on the map update dynamically, fostering a deeper
                  understanding of spatial and temporal relationships. The
                  filter icon offers customizable views, empowering users to
                  refine their exploration. This dynamic interaction design
                  ensures our visualization is not only informative but also
                  engaging and adaptable to exploratory data analysis.
                </p>
              </div>
            </div>
          </div>

          <div className="pt-32 pb-12 flex flex-wrap gap-6 justify-center w-full">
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
