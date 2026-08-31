"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { ArrowUp, ArrowDown } from "lucide-react";
import { isSectionRoute, sections } from "@/lib/sections";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";

interface PageIndicatorProps {
  items: { link: string; label: string }[];
  hiddenPaths?: string[];
}

export default function PageIndicator({
  items,
  hiddenPaths = [],
}: PageIndicatorProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { activeIndex, scrollToIndex } = useSectionScroll();
  const containerRef = useRef<HTMLDivElement>(null);
  const [tooltip, setTooltip] = useState<{
    label: string;
    x: number;
    y: number;
  } | null>(null);

  const inGroup = isSectionRoute(pathname);

  let currentIndex = items.findIndex((item) => item.link === pathname);
  if (inGroup) {
    // `items` and `sections` are both ordered Home-first, so they line up 1:1.
    currentIndex = activeIndex;
  } else if (currentIndex === -1) {
    currentIndex = 0; // fallback to first page if route not found in array
  }

  useEffect(() => {
    if (containerRef.current && items.length > 0) {
      gsap.to(containerRef.current, {
        yPercent: -currentIndex * (100 / items.length),
        duration: 0.8,
        ease: "power3.inOut",
      });
    }
  }, [currentIndex, items.length]);

  if (hiddenPaths.some((p) => pathname.startsWith(p))) return null;
  if (!items || items.length === 0) return null;

  const totalNum = String(items.length).padStart(2, "0");

  const goToPrev = () => {
    if (inGroup) {
      if (activeIndex > 0) {
        scrollToIndex(activeIndex - 1);
      }
      return;
    }
    if (currentIndex > 0) {
      router.push(items[currentIndex - 1].link);
    }
  };

  const goToNext = () => {
    if (inGroup) {
      if (activeIndex < sections.length - 1) {
        scrollToIndex(activeIndex + 1);
      }
      return;
    }
    if (currentIndex < items.length - 1) {
      router.push(items[currentIndex + 1].link);
    }
  };

  const showTooltip = (label: string) => (e: React.MouseEvent) => {
    setTooltip({ label, x: e.clientX, y: e.clientY });
  };
  const hideTooltip = () => setTooltip(null);

  return (
    <>
      <div className="fixed left-4 lg:left-6 top-1/2 z-40 -translate-y-1/2 flex-col font-mono text-sm tracking-[0.2em] font-light text-black hidden lg:flex items-center gap-4 antialiased">
        {/* Previous page */}
        <button
          onClick={goToPrev}
          onMouseEnter={showTooltip("Previous")}
          onMouseMove={showTooltip("Previous")}
          onMouseLeave={hideTooltip}
          disabled={currentIndex === 0}
          aria-label="Previous page"
          className="group relative pointer-events-auto cursor-pointer flex items-center justify-center w-7 h-7 rounded-full border border-black bg-black transition-colors duration-200 disabled:opacity-20 disabled:pointer-events-none hover:bg-white"
        >
          <ArrowUp
            size={14}
            strokeWidth={1.5}
            className="text-white transition-colors duration-200 group-hover:text-black"
          />
        </button>

        {/* Page counter */}
        <div className="pointer-events-none w-8 h-24 flex items-center justify-center">
          <div className="-rotate-90 flex items-center gap-1 text-lg font-normal text-black">
            {/* Remove explicit width to prevent cutting off the leading zero due to font metrics or letter spacing */}
            <div className="h-[1.2em] overflow-hidden relative min-w-[1.8em]">
              <div
                ref={containerRef}
                className="flex flex-col absolute top-0 left-0 w-full"
              >
                {items.map((_, i) => (
                  <span
                    key={i}
                    className="h-[1.2em] flex items-center justify-center shrink-0"
                  >
                    {String(i + 1).padStart(2, "0")}
                  </span>
                ))}
              </div>
            </div>
            <span>.</span>
            <span>{totalNum}</span>
          </div>
        </div>

        {/* Next page */}
        <button
          onClick={goToNext}
          onMouseEnter={showTooltip("Next")}
          onMouseMove={showTooltip("Next")}
          onMouseLeave={hideTooltip}
          disabled={currentIndex === items.length - 1}
          aria-label="Next page"
          className="group relative pointer-events-auto cursor-pointer flex items-center justify-center w-7 h-7 rounded-full border border-black bg-black transition-colors duration-200 disabled:opacity-20 disabled:pointer-events-none hover:bg-white"
        >
          <ArrowDown
            size={14}
            strokeWidth={1.5}
            className="text-white transition-colors duration-200 group-hover:text-black"
          />
        </button>
      </div>

      {tooltip &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 -translate-y-1/2 whitespace-nowrap rounded bg-black px-2 py-1 text-xs font-medium text-white"
            style={{ left: tooltip.x + 28, top: tooltip.y }}
          >
            {tooltip.label}
          </div>,
          document.body,
        )}
    </>
  );
}
