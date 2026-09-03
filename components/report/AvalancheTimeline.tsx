"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";

type TimelineEntry = {
  id: number;
  year: string;
  title: string;
  caption: string;
  img: string;
  mono?: boolean;
  height: number;
  width: number;
  lineHeight: number;
  gapClass: string;
  last?: boolean;
};

const TIMELINE: TimelineEntry[] = [
  {
    id: 1,
    year: "1936",
    title: "Where the Record Begins",
    caption:
      "A wooden hut on the Weissfluhjoch becomes Switzerland's first snow laboratory — buried every winter, holding a steady −5 to −7°C. The year this dataset's record starts, too.",
    img: "/avalanches/SLF_2_05008_F_neg.jpg",
    mono: true,
    height: 300,
    width: 230,
    lineHeight: 45,
    gapClass: "w-12",
  },
  {
    id: 2,
    year: "1951",
    title: "Vals, January",
    caption:
      "Digging out after the first of two catastrophic storm cycles that winter — a single slide above Vals killed 19.",
    img: "/avalanches/csm_194908_Vals_1951_Ausgraben_ArchivSLF_65496d7f15.jpg",
    mono: true,
    height: 255,
    width: 220,
    lineHeight: 40,
    gapClass: "w-12",
  },
  {
    id: 3,
    year: "1951",
    title: "Airolo, February",
    caption:
      "Three weeks later, from the opposite direction: the Vallascia avalanche's debris reaching to the edge of the village. The winter's toll: 98 dead nationwide.",
    img: "/avalanches/csm_Airolo_Lawinenkegel_1951_MFD_SLF_319a9f42ec.jpg",
    mono: true,
    height: 320,
    width: 255,
    lineHeight: 95,
    gapClass: "w-14",
  },
  {
    id: 4,
    year: "1950s",
    title: "Reading the Snowpack",
    caption:
      "1951 turns snow science into a discipline — hardness profiles and weak-layer testing become routine fieldwork at the institute founded fifteen years earlier.",
    img: "/avalanches/Lawine_ETH.jpg",
    mono: true,
    height: 230,
    width: 215,
    lineHeight: 40,
    gapClass: "w-12",
  },
  {
    id: 5,
    year: "1968",
    title: "Landwassertal, Cut Off",
    caption:
      "The Breitzug avalanche buries the road and rail line below Davos, cutting the institute itself off from the outside world for three weeks.",
    img: "/avalanches/Jan_1968_Lawine_Breitzug_Galerie_Verschuettung_Raeumung_bw.jpg",
    mono: true,
    height: 280,
    width: 265,
    lineHeight: 120,
    gapClass: "w-14",
  },
  {
    id: 6,
    year: "1968",
    title: "A House in the Path",
    caption:
      "The same storm cycle tears open a building on the edge of Davos — the danger the institute up the mountain was founded to forecast, still finding gaps.",
    img: "/avalanches/Lawine_Davos_68.jpg",
    mono: true,
    height: 245,
    width: 205,
    lineHeight: 45,
    gapClass: "w-12",
  },
  {
    id: 7,
    year: "1997/98",
    title: "Vallée de la Sionne",
    caption:
      "A new test site in the Valais lets researchers trigger and film real avalanches on command, turning avalanche dynamics from theory into recorded footage.",
    img: "/pictures_timeline/Lawinentestgelände im Februar 1999.jpg",
    height: 290,
    width: 230,
    lineHeight: 35,
    gapClass: "w-12",
  },
  {
    id: 8,
    year: "1999",
    title: "Across the Border",
    caption:
      "That February, a catastrophic slide buries the Austrian village of Galtür, killing 31 — the same storm systems that hit Switzerland don't stop at the border, even where the bulletins do.",
    img: "/pictures_timeline/galtuer-ischgl-lawine_1999.jpg",
    height: 255,
    width: 255,
    lineHeight: 100,
    gapClass: "w-14",
  },
  {
    id: 9,
    year: "2013",
    title: "White Risk Goes Online",
    caption:
      "SLF and Suva's offline avalanche-prevention tool moves to the web, bundling explainers, e-learning and tour planning into one public platform.",
    img: "/pictures_timeline/Startseite von White Risk im 2013.jpg",
    height: 215,
    width: 260,
    lineHeight: 40,
    gapClass: "w-12",
  },
  {
    id: 10,
    year: "2019",
    title: "Brienzerhorn",
    caption:
      "Rega helicopters land at the base of a slide near the Brienzerhorn — proof avalanche risk doesn't stay confined to remote backcountry, even this close to the lifts.",
    img: "/pictures_timeline/lawine_skipiste_brienzerhorn 2019.jpeg",
    height: 300,
    width: 205,
    lineHeight: 105,
    gapClass: "w-14",
  },
  {
    id: 11,
    year: "2019/20",
    title: "Thirteen Months on the Ice",
    caption:
      "SLF researchers join MOSAiC, the largest Arctic expedition ever mounted, spending nearly thirteen months aboard the icebound Polarstern studying snow on sea ice.",
    img: "/pictures_timeline/20191025-094811-ACT_HA-MarcOggier-2048_resized2.jpeg",
    height: 290,
    width: 230,
    lineHeight: 35,
    gapClass: "w-12",
  },
  {
    id: 12,
    year: "2025",
    title: "The SnowImager",
    caption:
      "A device developed at the SLF reads snowpack layers with infrared light instead of a shovel — patented this year, and headed into series production.",
    img: "/pictures_timeline/SnowImager.jpg",
    height: 245,
    width: 270,
    lineHeight: 30,
    gapClass: "w-10",
    last: true,
  },
];

const GapDot = ({ widthClass }: { widthClass: string }) => (
  <div className={`${widthClass} relative flex h-full justify-center`}>
    <div className="absolute -bottom-[3px] h-1.5 w-1.5 rounded-full bg-foreground/30" />
  </div>
);

const TimelineCard = ({
  item,
  cardRef,
}: {
  item: TimelineEntry;
  cardRef: (el: HTMLDivElement | null) => void;
}) => (
  <div
    ref={cardRef}
    className="group relative flex shrink-0 flex-col items-center"
    style={{ width: item.width }}
  >
    <div className="relative z-20 flex w-full flex-col items-center">
      <div
        className="relative mb-4 w-full overflow-hidden"
        style={{ height: item.height }}
      >
        <Image
          src={encodeURI(item.img)}
          alt={item.title}
          fill
          quality={90}
          sizes={`${item.width * 2}px`}
          className={
            item.mono ? "object-cover grayscale contrast-[1.08] brightness-95" : "object-cover"
          }
        />
      </div>
      <div className="mb-2 bg-foreground px-3 py-1 text-[11px] tracking-wider text-background shadow-md transition-colors duration-300 group-hover:bg-[#1B5C85]">
        {item.year}
      </div>
      <h3 className="mb-1 text-center text-[13px] font-bold leading-tight tracking-tight text-foreground">
        {item.title}
      </h3>
      <p className="min-h-[56px] text-center text-[11px] leading-relaxed text-muted-foreground">
        {item.caption}
      </p>
    </div>
    <div
      className="mt-3 w-px bg-foreground/25 transition-colors duration-300 group-hover:bg-[#1B5C85]"
      style={{ height: item.lineHeight }}
    />
    <div
      className={`absolute -bottom-[4px] h-[9px] w-[9px] rounded-full border border-background bg-foreground shadow-sm transition-all duration-300 group-hover:scale-[1.6] group-hover:bg-[#1B5C85] z-20 ${
        item.last ? "left-1/2 -translate-x-1/2" : ""
      }`}
    />
  </div>
);

export default function AvalancheTimeline() {
  const sliderRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLDivElement | null)[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isDown, setIsDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const scrollToIndex = (index: number) => {
    const clamped = Math.max(0, Math.min(TIMELINE.length - 1, index));
    setActiveIndex(clamped);
    itemRefs.current[clamped]?.scrollIntoView({
      behavior: "smooth",
      inline: "start",
      block: "nearest",
    });
  };

  const handleScroll = () => {
    const el = sliderRef.current;
    if (!el) return;
    let closest = 0;
    let closestDist = Infinity;
    itemRefs.current.forEach((node, i) => {
      if (!node) return;
      const dist = Math.abs(node.offsetLeft - el.scrollLeft);
      if (dist < closestDist) {
        closestDist = dist;
        closest = i;
      }
    });
    setActiveIndex(closest);
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!sliderRef.current) return;
    setIsDown(true);
    setStartX(e.pageX - sliderRef.current.offsetLeft);
    setScrollLeft(sliderRef.current.scrollLeft);
  };

  const handleMouseLeave = () => setIsDown(false);
  const handleMouseUp = () => setIsDown(false);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDown || !sliderRef.current) return;
    e.preventDefault();
    const x = e.pageX - sliderRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    sliderRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!sliderRef.current) return;
    setIsDown(true);
    setStartX(e.touches[0].pageX - sliderRef.current.offsetLeft);
    setScrollLeft(sliderRef.current.scrollLeft);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDown || !sliderRef.current) return;
    const x = e.touches[0].pageX - sliderRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    sliderRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => setIsDown(false);

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={() => scrollToIndex(activeIndex - 1)}
        disabled={activeIndex === 0}
        aria-label="Previous year"
        className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-background/90 text-foreground backdrop-blur transition-all hover:bg-foreground hover:text-background disabled:opacity-0"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <div className="relative min-w-0 flex-1">
        <div
          ref={sliderRef}
          onScroll={handleScroll}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative w-full cursor-grab overflow-x-auto overflow-y-hidden pb-2 active:cursor-grabbing [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          <div className="relative flex min-w-max items-end">
            <div className="absolute bottom-[36px] left-0 right-0 z-0 h-px bg-foreground/20" />
            <div className="relative z-10 flex items-end pb-[36px]">
              <GapDot widthClass="w-16" />
              {TIMELINE.map((item, i) => (
                <React.Fragment key={item.id}>
                  <TimelineCard
                    item={item}
                    cardRef={(el) => {
                      itemRefs.current[i] = el;
                    }}
                  />
                  {i < TIMELINE.length - 1 && (
                    <GapDot widthClass={item.gapClass} />
                  )}
                </React.Fragment>
              ))}
              <div className="w-24" />
            </div>
          </div>
        </div>

        <div className="pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-background to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-background to-transparent" />
      </div>

      <button
        type="button"
        onClick={() => scrollToIndex(activeIndex + 1)}
        disabled={activeIndex === TIMELINE.length - 1}
        aria-label="Next year"
        className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-foreground/15 bg-background/90 text-foreground backdrop-blur transition-all hover:bg-foreground hover:text-background disabled:opacity-0"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
