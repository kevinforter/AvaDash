"use client";

import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getNavDirection, setNavDirection } from "@/lib/navDirection";
import { usePathname } from "next/navigation";
import { isSectionRoute } from "@/lib/sections";

interface PageTransitionProps {
  children: React.ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();
  // The six merged section pages share one key so moving between them
  // (via scroll, PageIndicator, or a direct link) never remounts/slides —
  // only entering or leaving the group as a whole does.
  const transitionKey = isSectionRoute(pathname) ? "sections-group" : pathname;

  const prevKeyRef = useRef(transitionKey);
  const xInRef = useRef<string | number>(0);

  if (transitionKey !== prevKeyRef.current) {
    const dir = getNavDirection();
    if (dir === "back") {
      xInRef.current = "-100%"; // back button → previous page slides in from left
    } else if (pathname === "/dashboard") {
      xInRef.current = "100%"; // any link → dashboard slides in from right
    } else {
      xInRef.current = 0; // all other navigations → no animation
    }
    prevKeyRef.current = transitionKey;
    setNavDirection("forward"); // reset immediately so it never bleeds into the next nav
  }

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <AnimatePresence onExitComplete={() => setNavDirection("forward")}>
        <motion.div
          key={transitionKey}
          initial={{ x: xInRef.current }}
          animate={{ x: 0 }}
          /* No exit — old page unmounts instantly, only one page visible at a time */
          transition={{ type: "tween", duration: 0.55, ease: [0.4, 0, 0.2, 1] }}
          style={{ position: "absolute", inset: 0, overflowY: "auto" }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
