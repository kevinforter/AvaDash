"use client";

import * as React from "react";
import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { sections } from "@/lib/sections";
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
  const prevInitialSectionRef = React.useRef(initialSection);

  // Land instantly on the requested section before paint, and announce
  // the group as mounted so PageIndicator can switch to scroll mode.
  React.useLayoutEffect(() => {
    setGroupMounted(true);
    const index = sections.findIndex((s) => s.id === initialSection);
    if (index !== -1) {
      setActiveIndex(index);
    }
    const el = document.getElementById(initialSection);
    el?.scrollIntoView({ behavior: "instant", block: "start" });

    return () => setGroupMounted(false);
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
  // and sync the address bar without going through Next's router.
  React.useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const observer = new IntersectionObserver(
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
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <>
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-auto overscroll-y-contain scroll-smooth"
      >
        <HomeSection />
        <AboutSection />
        <ResearchSection />
        <DataSourceSection />
        <DesignChoicesSection />
        <ReferencesSection />
        <ContactSection />
        <Footer />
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
