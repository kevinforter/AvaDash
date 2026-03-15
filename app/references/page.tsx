"use client";

import * as React from "react";
import BlurText from "@/components/BlurText";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, ChevronRight } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { AnimatePresence, motion } from "motion/react";
import Autoplay from "embla-carousel-autoplay";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const carouselData = [
  {
    id: 1,
    src: "/Lawinengefahr_Bandbreite_DE_neu.jpg",
    alt: "Bandbreite der Lawinengefahr",
    title: "Bandbreite der Lawinengefahr",
    description:
      "Understanding the exponential nature of avalanche danger levels.",
    content:
      "Over the last few years, SLF has discovered that avalanche levels are not linear but exponential. This means, especially for danger level 3, that avalanches can be much more extreme than indicated. For example, danger level 3 is announced in the morning, but what nobody knows at this point is whether it is closer to level 2 or 4. This is why winter sports enthusiasts take the most risks at this danger level.",
  },
  {
    id: 2,
    src: "/gefahrenstufenverteilung_10jahre_interpretationshilfe_DEU.png",
    alt: "Gefahrenstufenverteilung",
    title: "Gefahrenstufenverteilung (10 Jahre)",
    description: "Distribution of danger levels over a 10-year period.",
    content:
      "This chart shows how often each danger level is forecast. Danger level 3 (Considerable) is frequently issued during the winter season and coincides with the highest number of avalanche fatalities. Understanding this distribution helps in recognizing the prevalent conditions in the Swiss Alps.",
  },
  {
    id: 3,
    src: "/csm_gefahrenstufe_stabilitaet_DE_4b252a373a.png",
    alt: "Gefahrenstufe und Stabilität",
    title: "Schneedeckenstabilität (Zusatzbelastung)",
    description: "Snowpack stability and additional loads.",
    content:
      "This is mainly due to the stability of the snow. At a low level, the snow cover is still stable on all layers. This changes at level 3. The stability of the snowpack is mainly weak to very weak. An additional load on the snowpack then causes an avalanche.",
  },
];

export default function References() {
  const plugin = React.useRef(
    Autoplay({ delay: 3000, stopOnInteraction: true }),
  );
  const [active, setActive] = React.useState<
    (typeof carouselData)[number] | boolean | null
  >(null);
  const tooltipRef = React.useRef<HTMLDivElement>(null);
  const [isHoveringImage, setIsHoveringImage] = React.useState(false);

  React.useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (tooltipRef.current) {
        tooltipRef.current.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 16}px)`;
      }
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  return (
    <div className="flex h-screen w-full bg-background relative overflow-x-hidden overflow-y-auto scroll-smooth">
      <Dialog
        open={active !== null && typeof active === "object"}
        onOpenChange={(open) => !open && setActive(null)}
      >
        <DialogContent className="sm:max-w-[700px] p-0 overflow-hidden bg-card border-none pointer-events-auto">
          {active && typeof active === "object" && (
            <div className="flex flex-col h-full md:h-fit max-h-[85vh]">
              <div className="bg-white/50 dark:bg-black/50 p-4 shrink-0 flex items-center justify-center">
                <img
                  src={active.src}
                  alt={active.alt}
                  className="w-full h-64 lg:h-80 object-contain object-center sm:rounded-tr-lg sm:rounded-tl-lg"
                />
              </div>

              <div className="p-6 overflow-y-auto w-full">
                <DialogHeader className="text-left w-full">
                  <DialogTitle className="font-bold text-2xl text-foreground text-left w-full">
                    {active.title}
                  </DialogTitle>
                  <DialogDescription className="text-muted-foreground mt-2 text-left w-full">
                    {active.description}
                  </DialogDescription>
                </DialogHeader>
                <div className="mt-6 text-foreground text-sm md:text-base leading-relaxed flex flex-col items-start gap-4 text-left font-normal w-full">
                  {active.content}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <main className="flex-1 flex flex-col items-center justify-start p-4 md:p-8 text-center min-h-screen w-full min-w-0">
        <div className="flex flex-col items-center max-w-5xl py-12 w-full min-w-0">
          {/* Header */}
          <div className="flex flex-col items-center space-y-6 max-w-4xl mb-24 pt-8 px-4">
            <BlurText
              text="Findings in data."
              delay={40}
              animateBy="words"
              direction="bottom"
              className="text-6xl font-extrabold tracking-tight sm:text-8xl text-center"
            />
            <div className="flex flex-row justify-center items-center pt-4">
              <BlurText
                text="Insights and inconsistencies in the avalanche data."
                delay={50}
                animateBy="words"
                direction="bottom"
                className="text-2xl text-muted-foreground sm:text-4xl text-center max-w-2xl mx-auto leading-tight"
                segmentClassName={(segment) =>
                  segment === "insights" || segment === "inconsistencies"
                    ? "font-playfair-display italic tracking-tight text-foreground"
                    : ""
                }
              />
            </div>
          </div>

          <div className="flex flex-col gap-24 w-full text-left px-4 md:px-8 min-w-0">
            {/* Section 1: Inconsistencies */}
            <div className="flex flex-col space-y-6 w-full min-w-0">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  01
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Data inconsistencies
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  What is certainly interesting is that the data is very
                  inconsistent. The avalanche danger levels have only been
                  recorded since 2004. One might think that there were no
                  avalanche danger levels before that. According to the
                  Wikipedia article, however, the{" "}
                  <a
                    href="https://de.wikipedia.org/wiki/Europ%C3%A4ische_Gefahrenskala_f%C3%BCr_Lawinen"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-foreground font-medium underline underline-offset-4 hover:text-muted-foreground transition-colors"
                  >
                    European avalanche danger level scale
                  </a>{" "}
                  has been in existence since 1993.
                </p>
                <p>
                  But it is still the case that even after 2004 there have been
                  accidents in which no danger levels were documented. This
                  makes it difficult to visualize detailed and accurate data for
                  the hazard levels.
                </p>

                <div className="mt-8 rounded-xl border bg-card/50 overflow-hidden shadow-sm">
                  <Table className="text-left w-full">
                    <TableHeader className="bg-muted/50">
                      <TableRow>
                        <TableHead className="font-semibold text-foreground text-lg py-4 px-6">
                          Period
                        </TableHead>
                        <TableHead className="font-semibold text-foreground text-lg py-4 px-6 text-right">
                          Total Fatal Accidents
                        </TableHead>
                        <TableHead className="font-semibold text-foreground text-lg py-4 px-6 text-right">
                          Missing Danger Level
                        </TableHead>
                        <TableHead className="font-semibold text-foreground text-lg py-4 px-6 text-right">
                          % Missing
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium text-foreground py-4 px-6 text-lg align-top">
                          Before 1993
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          861
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          861
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right text-destructive font-medium">
                          100%
                        </TableCell>
                      </TableRow>
                      <TableRow className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium text-foreground py-4 px-6 text-lg align-top">
                          1993 - 2003
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          183
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          183
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right text-destructive font-medium">
                          100%
                        </TableCell>
                      </TableRow>
                      <TableRow className="hover:bg-muted/30 transition-colors">
                        <TableCell className="font-medium text-foreground py-4 px-6 text-lg align-top">
                          2004 - Present
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          344
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right">
                          34
                        </TableCell>
                        <TableCell className="text-muted-foreground py-4 px-6 text-lg align-top text-right font-medium">
                          10%
                        </TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </div>

                <div className="pt-6">
                  <p className="text-muted-foreground leading-relaxed text-xl mb-4">
                    Here are some example excerpts from the dataset
                    demonstrating this missing data. Note the contiguous empty
                    values (
                    <code className="text-sm bg-muted px-1.5 py-0.5 rounded text-foreground">
                      ,,,
                    </code>
                    ) where danger levels would normally be documented:
                  </p>
                  <div className="rounded-xl border bg-card/50 overflow-x-auto shadow-sm">
                    <Table className="text-left w-full whitespace-nowrap min-w-max">
                      <TableHeader className="bg-muted/50">
                        <TableRow>
                          <TableHead className="font-semibold text-foreground py-3 px-4">
                            Date
                          </TableHead>
                          <TableHead className="font-semibold text-foreground py-3 px-4">
                            Canton
                          </TableHead>
                          <TableHead className="font-semibold text-foreground py-3 px-4">
                            Municipality
                          </TableHead>
                          <TableHead className="font-semibold text-destructive py-3 px-4">
                            Danger Level 1
                          </TableHead>
                          <TableHead className="font-semibold text-destructive py-3 px-4">
                            Danger Level 2
                          </TableHead>
                          <TableHead className="font-semibold text-foreground py-3 px-4">
                            Activity
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <TableRow className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            1936-11-15
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            BE
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            Därstetten
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            tour
                          </TableCell>
                        </TableRow>
                        <TableRow className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            1937-01-10
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            UR / NW
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            Isenthal / Beckenried
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            tour
                          </TableCell>
                        </TableRow>
                        <TableRow className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            1940-12-12
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            UR
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            Spiringen
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            building
                          </TableCell>
                        </TableRow>
                        <TableRow className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            1941-01-10
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            BE
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            Grindelwald
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            tour
                          </TableCell>
                        </TableRow>
                        <TableRow className="hover:bg-muted/30 transition-colors">
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            1952-11-10
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            VS
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            Bagnes
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 italic text-sm text-destructive/70">
                            NULL
                          </TableCell>
                          <TableCell className="text-muted-foreground py-3 px-4 font-mono text-sm">
                            transportation.corridor
                          </TableCell>
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: Visualization Points */}
            <div className="flex flex-col space-y-6 w-full min-w-0">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  02
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                Potential visualizations
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-4 max-w-4xl">
                <p>
                  In addition, we have found the following points with which we
                  could do our visualizations.
                </p>

                <div className="mt-8">
                  <ul className="list-none space-y-8">
                    <li className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-primary/60"></div>
                        <strong className="text-foreground text-xl">
                          Temporal trends
                        </strong>
                      </div>
                      <span className="text-muted-foreground text-lg leading-relaxed pl-5">
                        We could analyze fatal avalanche accidents over time to
                        see if there is an increase or decrease in incidents,
                        particularly in relation to weather changes, tourism
                        growth, or safety improvements over the decades.
                      </span>
                    </li>

                    <li className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-primary/60"></div>
                        <strong className="text-foreground text-xl">
                          Geographical patterns
                        </strong>
                      </div>
                      <span className="text-muted-foreground text-lg leading-relaxed pl-5">
                        By examining the &quot;canton&quot; and
                        &quot;municipality&quot; fields, we can map accident
                        occurrences across different regions in Switzerland.
                        This may reveal high-risk areas, such as certain cantons
                        or municipalities with frequent accidents.
                      </span>
                    </li>

                    <li className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-primary/60"></div>
                        <strong className="text-foreground text-xl">
                          Elevation and aspect
                        </strong>
                      </div>
                      <span className="text-muted-foreground text-lg leading-relaxed pl-5">
                        The data includes information on the elevation and slope
                        aspect (e.g., north-facing, south-facing slopes).
                        Analysis of these factors could help determine if
                        certain slope orientations or elevations are more prone
                        to avalanches, especially in combination with specific
                        weather conditions.
                      </span>
                    </li>

                    <li className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-primary/60"></div>
                        <strong className="text-foreground text-xl">
                          Activity types
                        </strong>
                      </div>
                      <span className="text-muted-foreground text-lg leading-relaxed pl-5">
                        The &quot;activity&quot; field categorizes accidents
                        based on activities like skiing, snowboarding,
                        transportation, and touring. This allows us to identify
                        which activities are most associated with avalanche
                        risks, which could inform safety guidelines or highlight
                        the need for targeted safety campaigns.
                      </span>
                    </li>

                    <li className="flex flex-col gap-2">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-2 rounded-full bg-primary/60"></div>
                        <strong className="text-foreground text-xl">
                          Severity indicators
                        </strong>
                      </div>
                      <span className="text-muted-foreground text-lg leading-relaxed pl-5">
                        The &quot;number.dead,&quot; &quot;number.caught,&quot;
                        and &quot;number.fully.buried&quot; fields provide
                        insights into the severity of incidents. Analyzing these
                        metrics might uncover patterns in accident outcomes,
                        such as higher fatalities in certain conditions or for
                        specific activities.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Section 3: References of SLF */}
            <div className="flex flex-col space-y-6 w-full min-w-0">
              <div className="flex items-center gap-4 mb-2">
                <span className="text-5xl font-playfair-display italic text-muted-foreground/40">
                  03
                </span>
                <div className="h-px w-12 bg-border"></div>
              </div>
              <h2 className="text-4xl font-bold tracking-tight">
                References of SLF
              </h2>
              <div className="text-muted-foreground leading-relaxed text-xl space-y-16 max-w-4xl">
                <div className="space-y-6">
                  <p>
                    Over the last few years, SLF has discovered that avalanche
                    levels are not linear but exponential. This means,
                    especially for danger level 3, that avalanches can be much
                    more extreme than indicated. For example, danger level 3 is
                    announced in the morning, but what nobody knows at this
                    point is whether it is closer to level 2 or 4. This is why
                    winter sports enthusiasts take the most risks at this danger
                    level.
                  </p>
                  <div>
                    <span className="font-semibold text-foreground">
                      Source:{" "}
                    </span>
                    <a
                      href="https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/gefahrenstufen/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground font-medium underline underline-offset-4 hover:text-muted-foreground transition-colors break-all"
                    >
                      Gefahrenstufen
                    </a>
                  </div>

                  <div className="pt-8">
                    <Carousel
                      opts={{
                        align: "start",
                        loop: true,
                      }}
                      plugins={[plugin.current]}
                      onMouseEnter={plugin.current.stop}
                      onMouseLeave={plugin.current.reset}
                      onClickCapture={plugin.current.stop}
                      className="w-full relative"
                    >
                      <CarouselContent className="-ml-4 h-full">
                        {carouselData.map((item) => (
                          <CarouselItem
                            key={item.id}
                            className="pl-4 basis-[80%] md:basis-[40%] flex"
                          >
                            <div
                              onClick={() => setActive(item)}
                              className="cursor-none rounded-xl bg-card transition-all overflow-hidden flex flex-col items-center justify-between border shadow-sm p-6 w-full h-[500px] hover:shadow-md"
                              onMouseEnter={() => setIsHoveringImage(true)}
                              onMouseLeave={() => setIsHoveringImage(false)}
                            >
                              <div className="w-full h-full flex flex-col items-center justify-center overflow-hidden">
                                <img
                                  src={item.src}
                                  alt={item.alt}
                                  className="w-[90%] h-[90%] object-contain rounded-lg"
                                />
                              </div>
                              <div className="w-full">
                                <h3 className="mt-4 text-sm text-muted-foreground font-medium text-center">
                                  {item.title}
                                </h3>
                                <p className="hidden">{item.description}</p>
                              </div>
                            </div>
                          </CarouselItem>
                        ))}
                      </CarouselContent>
                      <div className="hidden md:block">
                        <CarouselPrevious className="-left-6 bg-background" />
                        <CarouselNext className="-right-6 bg-background" />
                      </div>
                    </Carousel>
                  </div>
                </div>

                <div className="space-y-6 pt-4 border-t border-border/50">
                  <p>
                    This is mainly due to the stability of the snow. As you can
                    see in the third image above, at a low level the snow cover
                    is still stable on all layers. This changes at level 3. The
                    stability of the snowpack is mainly weak to very weak. An
                    additional load on the snowpack then causes an avalanche.
                  </p>
                  <div>
                    <span className="font-semibold text-foreground">
                      Source:{" "}
                    </span>
                    <a
                      href="https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/zusatzbelastung/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground font-medium underline underline-offset-4 hover:text-muted-foreground transition-colors break-all"
                    >
                      Zusatzbelastung
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Following Tooltip */}
          <AnimatePresence>
            {isHoveringImage && !active && (
              <motion.div
                ref={tooltipRef}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.15 }}
                className="fixed top-0 left-0 pointer-events-none z-[110] flex items-center gap-2 bg-background py-2 px-4 rounded-full text-foreground shadow-2xl backdrop-blur-sm border border-foreground/10"
              >
                <span className="font-medium text-sm whitespace-nowrap">
                  Click for more information
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="pt-32 pb-12 flex flex-wrap gap-6 justify-center w-full">
            <Button
              variant="outline"
              size="lg"
              className="rounded-full px-8 h-12 text-base"
              asChild
            >
              <Link href="/design-choices">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Design Choices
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
