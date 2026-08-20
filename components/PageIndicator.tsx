"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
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

  if (hiddenPaths.some((p) => pathname.startsWith(p))) return null;

  const inGroup = isSectionRoute(pathname);
  const { activeIndex, scrollToIndex } = useSectionScroll();

  let currentIndex = items.findIndex((item) => item.link === pathname);
  if (inGroup) {
    // `items` is prefixed with a "Home" entry that sits before the merged
    // section group, so offset by one to line up with its position there.
    currentIndex = activeIndex + 1;
  } else if (currentIndex === -1) {
    currentIndex = 0; // fallback to first page if route not found in array
  }

  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current && items.length > 0) {
      gsap.to(containerRef.current, {
        yPercent: -currentIndex * (100 / items.length),
        duration: 0.8,
        ease: "power3.inOut",
      });
    }
  }, [currentIndex, items.length]);

  if (!items || items.length === 0) return null;

  const totalNum = String(items.length).padStart(2, "0");

  const goToPrev = () => {
    if (inGroup) {
      if (activeIndex > 0) {
        scrollToIndex(activeIndex - 1);
      } else if (currentIndex > 0) {
        // Already at the first section (About) — step out of the group.
        router.push(items[currentIndex - 1].link);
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

  return (
    <div className="fixed -left-4 lg:-left-4 top-1/2 z-40 -translate-y-1/2 -rotate-90 font-mono text-sm tracking-[0.2em] font-medium text-foreground/60 hidden lg:flex items-center gap-3">
      {/* Arrow Up — navigates to previous page */}
      <button
        onClick={goToNext}
        disabled={currentIndex === items.length - 1}
        aria-label="Next page"
        className="rotate-90 pointer-events-auto cursor-pointer transition-opacity duration-200 disabled:opacity-20 hover:text-foreground hover:opacity-100"
      >
        <ArrowDown size={14} strokeWidth={2} />
      </button>

      {/* Page counter */}
      <div className="pointer-events-none flex items-center gap-1">
        {/* Remove explicit width to prevent cutting off the leading zero due to font metrics or letter spacing */}
        <div className="h-[1.2em] overflow-hidden relative min-w-[1.6em]">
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

      {/* Arrow Down — navigates to next page */}
      <button
        onClick={goToPrev}
        disabled={currentIndex === 0}
        aria-label="Previous page"
        className="rotate-90 pointer-events-auto cursor-pointer transition-opacity duration-200 disabled:opacity-20 hover:text-foreground hover:opacity-100"
      >
        <ArrowUp size={14} strokeWidth={2} />
      </button>
    </div>
  );
}
