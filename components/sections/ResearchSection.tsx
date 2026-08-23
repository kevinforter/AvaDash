"use client";

import * as React from "react";
import BlurText from "@/components/BlurText";
import Image from "next/image";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";
import DispatchMeta from "@/components/sections/DispatchMeta";
import SectionEyebrow from "@/components/sections/SectionEyebrow";

export default function ResearchSection() {
  const { registerSection } = useSectionScroll();
  const [api, setApi] = React.useState<CarouselApi>();
  const [current, setCurrent] = React.useState(0);
  const [count, setCount] = React.useState(0);

  const plugin = React.useRef(
    Autoplay({ delay: 4000, stopOnInteraction: true }),
  );

  const sectionRef = React.useRef<HTMLElement | null>(null);
  const setSectionRef = (el: HTMLElement | null) => {
    sectionRef.current = el;
    registerSection("research", el);
  };

  React.useEffect(() => {
    if (!api) {
      return;
    }

    setCount(api.scrollSnapList().length);
    setCurrent(api.selectedScrollSnap() + 1);

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap() + 1);
    });
  }, [api]);

  // Pause the carousel autoplay while this section is scrolled out of view.
  React.useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          plugin.current.reset();
        } else {
          plugin.current.stop();
        }
      },
      { threshold: 0.2 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="research"
      ref={setSectionRef}
      className="flex min-h-screen w-full bg-background relative"
    >
      <main className="flex-1 flex flex-col items-center justify-start p-8 text-center min-h-screen">
        <div className="flex flex-col items-center max-w-4xl 2xl:max-w-6xl space-y-10 py-8 w-full">
          {/* Masthead */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl pt-4 px-4 w-full">
            <DispatchMeta edition="Vol. I / No. 02" section="Research" />
            <BlurText
              text="The Process."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-6xl font-extrabold uppercase tracking-tight sm:text-8xl font-playfair-display"
            />
            <div className="flex flex-row justify-center items-center pt-4">
              <BlurText
                text="From early sketches to an interactive dashboard."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-2xl text-muted-foreground sm:text-4xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "interactive" || segment === "dashboard."
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          {/* Section 1: The Beginning */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left w-full">
            <div className="flex flex-col space-y-6 order-2 md:order-1">
              <SectionEyebrow index="01" label="The Beginning" />
              <h2 className="text-4xl font-bold tracking-tight font-playfair-display">
                The Beginning
              </h2>
              <div className="text-muted-foreground leading-relaxed text-lg space-y-4">
                <p className="first-letter:font-playfair-display first-letter:text-6xl first-letter:font-extrabold first-letter:text-foreground first-letter:float-left first-letter:leading-[0.75] first-letter:pr-3 first-letter:pt-1">
                  As a keen winter sports enthusiast, Kevin is not only
                  interested in skiing but also in the statistics of winter
                  sports. He is particularly fond of off-piste skiing and the
                  associated risk of avalanches. When he wanted to find out what
                  had happened in recent years, he only came across a confusing
                  table and a map with lots of points.
                </p>
                <p>
                  In the beginning, we only wanted to improve the map once. Our
                  points were simple. Firstly, we wanted to be able to filter.
                  It should be possible to specify which danger level and
                  activity should be displayed. It should also be possible to
                  specify a range of the year. The map should be extended with a
                  bar chart to the right of it, which brings even more detail to
                  light.
                </p>
              </div>
            </div>
            <div className="w-full order-1 md:order-2 p-1">
              <div className="relative w-full aspect-4/3 md:aspect-3/2 overflow-hidden">
                <Image
                  src="/sketch_dashboard_3.jpg"
                  alt="Early Sketch of the Dashboard"
                  fill
                  className="object-cover contrast-125"
                />
              </div>
              <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Fig. 2.1 &mdash; First sketch of the dashboard
              </div>
            </div>
          </div>

          {/* Section 2: The Review */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left w-full">
            <div className="w-full order-1 flex flex-col items-center">
              <Carousel
                setApi={setApi}
                className="w-full"
                opts={{
                  align: "start",
                  loop: true,
                }}
                plugins={[plugin.current]}
                onMouseEnter={plugin.current.stop}
                onMouseLeave={plugin.current.reset}
                onClickCapture={plugin.current.stop}
              >
                <CarouselContent>
                  <CarouselItem>
                    <div className="w-full p-1">
                      <div className="relative w-full aspect-4/3 md:aspect-3/2 overflow-hidden">
                        <Image
                          src="/sketch_dashboard_4.jpg"
                          alt="Refined Sketch of the Dashboard"
                          fill
                          className="object-contain bg-background/50 contrast-125"
                        />
                      </div>
                      <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        Fig. 2.2 &mdash; Refined sketch of the dashboard
                      </div>
                    </div>
                  </CarouselItem>
                  <CarouselItem>
                    <div className="w-full p-1">
                      <div className="relative w-full aspect-4/3 md:aspect-3/2 overflow-hidden">
                        <Image
                          src="/giphy.gif"
                          alt="Giphy animation"
                          fill
                          className="object-contain bg-background/50"
                          unoptimized
                        />
                      </div>
                      <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                        Fig. 2.3 &mdash; Early prototype in motion
                      </div>
                    </div>
                  </CarouselItem>
                </CarouselContent>
                <div className="flex items-center justify-center gap-6 py-2 mt-2">
                  <CarouselPrevious
                    variant="ghost"
                    className="static translate-y-0 rounded-none shrink-0"
                  />
                  <span className="text-center font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                    Slide {current} of {count}
                  </span>
                  <CarouselNext
                    variant="ghost"
                    className="static translate-y-0 rounded-none shrink-0"
                  />
                </div>
              </Carousel>
            </div>
            <div className="flex flex-col space-y-6 order-2">
              <SectionEyebrow index="02" label="The Review" />
              <h2 className="text-4xl font-bold tracking-tight font-playfair-display">The Review</h2>
              <div className="text-muted-foreground leading-relaxed text-lg space-y-4">
                <p>
                  However, we quickly realized that our sketch was very rough.
                  Obviously. We did some research on the Internet and with our
                  good old friend Google to find out how best to design a
                  dashboard with a map.
                </p>
                <p>
                  We quickly came to the conclusion that we were missing charts
                  on our dashboard. Fine, we have a map and a bar chart. But
                  there's still a certain spice missing. A line chart here, a
                  column chart there and another donut chart. And et voilà, now
                  it looks much more attractive. But it still lacks a certain
                  ✨interactivity✨. The idea: when you click on a canton, it is
                  automatically zoomed in and the diagrams on the right-hand
                  side adapt dynamically.
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: The Design */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center text-left w-full">
            <div className="flex flex-col space-y-6 order-2 md:order-1">
              <SectionEyebrow index="03" label="The Design" />
              <h2 className="text-4xl font-bold tracking-tight font-playfair-display">The Design</h2>
              <div className="text-muted-foreground leading-relaxed text-lg space-y-4">
                <p>
                  When we were reasonably satisfied with our sketch, we sent it
                  to Halldor and Victor to see if it met their expectations.
                </p>
                <p>
                  In the meantime, we set about making a first mockup. For this
                  we used FIGMA to create a very similar representation of how
                  it should look in the end. We added additional interactions,
                  such as the ability to collapse the page navigation to add
                  more space for the diagrams.
                </p>
                <p>
                  We decided that we wanted to show the hazard levels in a
                  stacked diagram to save more space. This will be equipped with
                  a hover effect so that more information can be displayed. We
                  have moved the line diagram to the bottom to make it easier to
                  read.
                </p>
              </div>
            </div>
            <div className="w-full order-1 md:order-2 p-1">
              <div className="relative w-full aspect-4/3 md:aspect-3/2 overflow-hidden">
                <Image
                  src="/mockup_dashboard.png"
                  alt="Mockup Dashboard"
                  fill
                  className="object-cover contrast-125"
                />
              </div>
              <div className="px-3 py-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                Fig. 2.4 &mdash; Figma mockup of the final dashboard
              </div>
            </div>
          </div>
        </div>
      </main>
    </section>
  );
}
