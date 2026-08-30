"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import { useScroll, MotionValue } from "motion/react";

// The page scrolls inside PageTransition's own overflow-y:auto div, not
// window — so useScroll needs that element as its `container`, or its
// progress never tracks anything. We find it once by walking up from our
// own node rather than threading a ref down from the page, so this
// component stays reusable anywhere in the scroll tree.
function findScrollAncestor(node: HTMLElement | null): HTMLElement | null {
  let el = node?.parentElement ?? null;
  while (el && el !== document.documentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(el).overflowY)) return el;
    el = el.parentElement;
  }
  return null;
}

interface ScrollFreezeSectionProps {
  /** Total scroll-track height, as a multiple of the viewport. The content
   * stays pinned for (heightVh - 100)vh of extra scroll before releasing. */
  heightVh?: number;
  className?: string;
  /** "center" (default) vertically centers the focal element in the
   * viewport while pinned — see the focalRef note below. "top" pins the
   * block flush to the top of the viewport instead, like a masthead, and
   * ignores focalRef entirely. */
  align?: "center" | "top";
  /** `focalRef` should be attached to whichever child is the actual
   * graphic (the map, the chart) — the thing that should end up centered
   * in the viewport while pinned. Heading/paragraph text usually sits
   * above it in the same frozen block; centering the *block* as a whole
   * would drag the graphic below center along with that text. Centering
   * on the focal element instead keeps the graphic where the user expects
   * it regardless of how much text rides along above it. Unused when
   * `align="top"`. */
  children: (
    progress: MotionValue<number>,
    focalRef: React.RefObject<HTMLDivElement | null>,
  ) => React.ReactNode;
}

export default function ScrollFreezeSection({
  heightVh = 260,
  className,
  align = "center",
  children,
}: ScrollFreezeSectionProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLElement | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const focalRef = useRef<HTMLDivElement>(null);
  const [topOffset, setTopOffset] = useState(0);

  useLayoutEffect(() => {
    containerRef.current = findScrollAncestor(trackRef.current);
  }, []);

  // Position the block with `top` (not a transform — see note below) so
  // that the focal element's own midpoint lands on the viewport's
  // midpoint, never letting the block's top go negative (so heading text
  // above the focal element never gets clipped above the viewport).
  //
  // A transform-based center (top-1/2 + -translate-y-1/2) shifts the box
  // visually *before* it's actually stuck — transforms paint regardless of
  // sticky state — which makes it overlap whatever precedes it in normal
  // flow. A plain `top` offset only takes effect once the element is
  // genuinely pinned, so the approach/release phases render at their real
  // flow position instead.
  useLayoutEffect(() => {
    if (align === "top") {
      setTopOffset(0);
      return;
    }

    const contentEl = contentRef.current;
    if (!contentEl) return;

    const update = () => {
      const viewportHeight = containerRef.current?.clientHeight ?? window.innerHeight;
      const focalEl = focalRef.current;
      const focalMidpoint = focalEl
        ? focalEl.offsetTop + focalEl.offsetHeight / 2
        : contentEl.offsetHeight / 2;
      setTopOffset(Math.max(viewportHeight / 2 - focalMidpoint, 0));
    };
    update();

    const ro = new ResizeObserver(update);
    ro.observe(contentEl);
    if (focalRef.current) ro.observe(focalRef.current);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", update);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [align]);

  const { scrollYProgress } = useScroll({
    target: trackRef,
    container: containerRef as React.RefObject<HTMLElement>,
    offset: ["start start", "end end"],
  });

  return (
    <div
      ref={trackRef}
      style={{ height: `${heightVh}vh` }}
      className={`relative w-full ${className ?? ""}`}
    >
      <div
        ref={contentRef}
        className="sticky w-full"
        style={{ top: `${topOffset}px` }}
      >
        {children(scrollYProgress, focalRef)}
      </div>
    </div>
  );
}
