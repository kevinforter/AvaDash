"use client";

import { useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getNavDirection, setNavDirection } from "@/lib/navDirection";
import { usePathname } from "next/navigation";

interface PageTransitionProps {
  children: React.ReactNode;
}

export default function PageTransition({ children }: PageTransitionProps) {
  const pathname = usePathname();

  const prevPathnameRef = useRef(pathname);
  const xInRef = useRef<string | number>(0);

  if (pathname !== prevPathnameRef.current) {
    const dir = getNavDirection();
    if (dir === "back") {
      xInRef.current = "-100%"; // back button → previous page slides in from left
    } else if (pathname === "/dashboard") {
      xInRef.current = "100%"; // any link → dashboard slides in from right
    } else {
      xInRef.current = 0; // all other navigations → no animation
    }
    prevPathnameRef.current = pathname;
    setNavDirection("forward"); // reset immediately so it never bleeds into the next nav
  }

  return (
    <div style={{ position: "fixed", inset: 0, overflow: "hidden" }}>
      <AnimatePresence onExitComplete={() => setNavDirection("forward")}>
        <motion.div
          key={pathname}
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
