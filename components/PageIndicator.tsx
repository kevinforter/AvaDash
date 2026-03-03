"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ArrowUp, ArrowDown } from "lucide-react";

interface PageIndicatorProps {
  items: { link: string; label: string }[];
  hiddenPaths?: string[];
}

export default function PageIndicator({
  items,
  hiddenPaths = [],
}: PageIndicatorProps) {
  const pathname = usePathname();

  if (hiddenPaths.some((p) => pathname.startsWith(p))) return null;

  let currentIndex = items.findIndex((item) => item.link === pathname);
  if (currentIndex === -1) {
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

  return (
    <div className="fixed left-2 md:left-8 top-1/2 z-40 -translate-y-1/2 -rotate-90 font-mono text-sm tracking-[0.2em] font-medium text-foreground/60 pointer-events-none flex items-center gap-1">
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
  );
}
