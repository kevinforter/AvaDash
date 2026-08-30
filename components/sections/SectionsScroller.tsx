"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import Lenis from "lenis";
import { sectionIndexForPath, sections } from "@/lib/sections";
import { setLastSectionPath } from "@/lib/lastSection";
import { Button } from "@/components/ui/button";
import { useSectionScroll } from "@/components/sections/SectionScrollContext";
import HomeSection from "@/components/sections/HomeSection";
import AboutSection from "@/components/sections/AboutSection";
import ResearchSection from "@/components/sections/ResearchSection";
import DataSourceSection from "@/components/sections/DataSourceSection";
import DesignChoicesSection from "@/components/sections/DesignChoicesSection";
import ReferencesSection from "@/components/sections/ReferencesSection";
import ContactSection from "@/components/sections/ContactSection";
import Footer from "@/components/Footer";

interface SectionsScrollerProps {
  initialSection: string;
}

export default function SectionsScroller({
  initialSection,
}: SectionsScrollerProps) {
  const { setActiveIndex, setGroupMounted } = useSectionScroll();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const contentRef = React.useRef<HTMLDivElement>(null);
  const prevInitialSectionRef = React.useRef(initialSection);

  // Land instantly on the requested section before paint, and announce
  // the group as mounted so PageIndicator can switch to scroll mode.
  React.useLayoutEffect(() => {
    setGroupMounted(true);
    // The browser URL was kept in sync with free-scroll position via
    // history.replaceState (see the IntersectionObserver effect below). If
    // it disagrees with initialSection, this mount is restoring a stale
    // cached route tree — e.g. returning via the dashboard's Back button
    // after scrolling to a different section — so trust the URL instead.
    const pathIndex = sectionIndexForPath(window.location.pathname);
    const targetSection =
      pathIndex !== -1 ? sections[pathIndex].id : initialSection;
    const index = sections.findIndex((s) => s.id === targetSection);
    if (index !== -1) {
      setActiveIndex(index);
      setLastSectionPath(sections[index].path);
    }
    // Deferred a frame: Next.js can settle the restored route in two quick
    // successive commits when returning from outside the group (its own
    // internal history bookkeeping re-dispatches a restore), and scrolling
    // during the first, transient commit gets discarded by the second.
    const raf = requestAnimationFrame(() => {
      const el = document.getElementById(targetSection);
      el?.scrollIntoView({ behavior: "instant", block: "start" });
    });

    return () => {
      cancelAnimationFrame(raf);
      setGroupMounted(false);
    };
    // Only run on mount/unmount — subsequent initialSection changes are
    // handled by the effect below (a smooth scroll, not an instant jump).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A real navigation to a different in-group route (e.g. a StaggeredMenu
  // link) changes the `initialSection` prop without remounting this
  // component (PageTransition keys the whole group together). Smooth-scroll
  // to the new target instead of jumping.
  React.useEffect(() => {
    if (initialSection !== prevInitialSectionRef.current) {
      prevInitialSectionRef.current = initialSection;
      document
        .getElementById(initialSection)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [initialSection]);

  // Track which section is centered in the viewport as the user free-scrolls,
  // and sync the address bar without going through Next's router (a
  // router.replace here causes a remount of this whole group on every
  // section crossing, resetting Lenis/scroll state — raw history.replaceState
  // avoids that entirely since it doesn't touch React/Next at all).
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // On the way back from /dashboard, AnimatePresence briefly mounts a
    // couple of short-lived instances of this component before the final
    // one settles (a framer-motion quirk when a key both disappears and
    // reappears in the same update). Deferring setup a frame means the
    // throwaway instances' rAF gets cancelled by cleanup before it fires,
    // so only the instance that's still around when the DOM has settled
    // ever creates a real observer.
    let observer: IntersectionObserver | null = null;
    const raf = requestAnimationFrame(() => {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries.filter((entry) => entry.isIntersecting);
          if (visible.length === 0) return;

          const top = visible.reduce((a, b) =>
            a.intersectionRatio >= b.intersectionRatio ? a : b,
          );
          const index = sections.findIndex((s) => s.id === top.target.id);
          if (index === -1) return;

          setActiveIndex(index);
          const path = sections[index].path;
          setLastSectionPath(path);
          if (window.location.pathname !== path) {
            window.history.replaceState(null, "", path);
          }
        },
        {
          root: container,
          rootMargin: "-45% 0px -45% 0px",
          threshold: 0,
        },
      );
      sections.forEach((s) => {
        const el = document.getElementById(s.id);
        if (el) observer!.observe(el);
      });
    });

    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, []);

  // Smooth-scroll the sections container with Lenis, and blur the hero
  // out as it scrolls past (mirrors the fade used in
  // components/blur_herosection_whilescroll.js).
  React.useEffect(() => {
    const wrapper = containerRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;

    const lenis = new Lenis({
      wrapper,
      content,
      autoRaf: true,
      lerp: 0.1,
    });

    const hero = document.getElementById("home");

    const handleScroll = () => {
      if (!hero) return;
      const progress = Math.min(1, wrapper.scrollTop / window.innerHeight);
      hero.style.filter = `blur(${progress * 16}px)`;
      hero.style.opacity = `${1 - progress * 0.6}`;
    };

    handleScroll();
    lenis.on("scroll", handleScroll);

    return () => {
      lenis.destroy();
    };
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto overscroll-y-contain scroll-smooth"
      >
        <div ref={contentRef}>
          <HomeSection />
          <AboutSection />
          <ResearchSection />
          <DataSourceSection />
          <DesignChoicesSection />
          <ReferencesSection />
          <ContactSection />
          <Footer />
        </div>
      </div>
      <Button
        variant="default"
        size="lg"
        className="fixed bottom-6 right-6 z-40 rounded-full px-6 h-12 text-base shadow-2xl"
        asChild
      >
        <Link href="/dashboard">
          <LayoutDashboard className="mr-2 h-4 w-4" />
          Dashboard
        </Link>
      </Button>
    </>
  );
}
