"use client";

import React, { useEffect, useState } from "react";
import type Lenis from "lenis";
import { ChevronUp, ChevronDown } from "lucide-react";

export type SectionNavItem = {
  id: string;
  index: string;
  label: string;
};

export default function SectionNav({
  sections,
  scrollRootRef,
  lenisRef,
}: {
  sections: readonly SectionNavItem[];
  scrollRootRef: React.RefObject<HTMLElement | null>;
  lenisRef: React.RefObject<Lenis | null>;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  // A center-band IntersectionObserver (the pattern used elsewhere on this
  // page) misses markers that sit inside ScrollFreezeSection's sticky-pinned
  // content — those stay fixed near the top of the viewport rather than
  // sweeping through center, so they'd never register as intersecting. We
  // instead track which marker is the last one to have crossed a fixed
  // offset from the container's top — matching where goTo() lands a target
  // after a click — driven directly off scroll position rather than
  // viewport-relative intersection.
  useEffect(() => {
    const container = scrollRootRef.current?.parentElement;
    if (!container) return;

    const topThreshold = 220;
    let raf = 0;

    const update = () => {
      raf = 0;
      const containerTop = container.getBoundingClientRect().top;
      let idx = 0;
      for (let i = 0; i < sections.length; i++) {
        const el = document.getElementById(sections[i].id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top - containerTop;
        if (top <= topThreshold) idx = i;
        else break;
      }
      setActiveIndex(idx);
    };

    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(update);
    };

    update();
    container.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      container.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections, scrollRootRef]);

  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -96, duration: 1.4 });
    } else {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const goRelative = (dir: -1 | 1) => {
    const next = Math.min(Math.max(activeIndex + dir, 0), sections.length - 1);
    goTo(sections[next].id);
  };

  return (
    <nav
      aria-label="Report sections"
      className="fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 xl:flex xl:flex-col xl:items-end"
    >
      <div className="mb-4 flex w-9 justify-center">
        <button
          type="button"
          onClick={() => goRelative(-1)}
          disabled={activeIndex === 0}
          aria-label="Previous section"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground/50 transition hover:border-foreground/50 hover:text-foreground disabled:opacity-20 disabled:hover:border-foreground/20 disabled:hover:text-foreground/50"
        >
          <ChevronUp className="h-4 w-4" />
        </button>
      </div>

      <ol className="flex flex-col items-end gap-3">
        {sections.map((section, i) => {
          const isActive = i === activeIndex;
          return (
            <li key={section.id}>
              <button
                type="button"
                onClick={() => goTo(section.id)}
                aria-current={isActive ? "true" : undefined}
                className="group flex items-center gap-3 py-0.5"
              >
                <span
                  className={`whitespace-nowrap font-mono text-xs uppercase tracking-[0.15em] transition-all duration-300 ${
                    isActive
                      ? "translate-x-0 text-[#1B5C85] opacity-100"
                      : "translate-x-1 text-muted-foreground opacity-0 group-hover:translate-x-0 group-hover:opacity-100"
                  }`}
                >
                  {section.index} — {section.label}
                </span>
                <span className="flex w-9 shrink-0 justify-center">
                  <span
                    className={`h-px bg-current transition-all duration-300 ${
                      isActive
                        ? "w-10 text-[#1B5C85]"
                        : "w-5 text-foreground/25 group-hover:w-7 group-hover:text-foreground/50"
                    }`}
                  />
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex w-9 justify-center">
        <button
          type="button"
          onClick={() => goRelative(1)}
          disabled={activeIndex === sections.length - 1}
          aria-label="Next section"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/20 text-foreground/50 transition hover:border-foreground/50 hover:text-foreground disabled:opacity-20 disabled:hover:border-foreground/20 disabled:hover:text-foreground/50"
        >
          <ChevronDown className="h-4 w-4" />
        </button>
      </div>
    </nav>
  );
}
