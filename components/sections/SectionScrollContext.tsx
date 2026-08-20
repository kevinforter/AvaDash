"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";
import { sections } from "@/lib/sections";

interface SectionScrollContextValue {
  activeIndex: number;
  isGroupMounted: boolean;
  registerSection: (id: string, el: HTMLElement | null) => void;
  scrollToIndex: (index: number) => void;
  setActiveIndex: (index: number) => void;
  setGroupMounted: (mounted: boolean) => void;
}

const SectionScrollContext = createContext<SectionScrollContextValue | null>(
  null,
);

export function SectionScrollProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const sectionEls = useRef<Map<string, HTMLElement>>(new Map());
  const [activeIndex, setActiveIndex] = useState(0);
  const [isGroupMounted, setGroupMounted] = useState(false);

  const registerSection = useCallback((id: string, el: HTMLElement | null) => {
    if (el) {
      sectionEls.current.set(id, el);
    } else {
      sectionEls.current.delete(id);
    }
  }, []);

  const scrollToIndex = useCallback((index: number) => {
    const clamped = Math.max(0, Math.min(sections.length - 1, index));
    const target = sections[clamped];
    const el = sectionEls.current.get(target.id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const value = useMemo(
    () => ({
      activeIndex,
      isGroupMounted,
      registerSection,
      scrollToIndex,
      setActiveIndex,
      setGroupMounted,
    }),
    [activeIndex, isGroupMounted, registerSection, scrollToIndex],
  );

  return (
    <SectionScrollContext.Provider value={value}>
      {children}
    </SectionScrollContext.Provider>
  );
}

export function useSectionScroll() {
  const ctx = useContext(SectionScrollContext);
  if (!ctx) {
    throw new Error(
      "useSectionScroll must be used within a SectionScrollProvider",
    );
  }
  return ctx;
}
