"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionValue, useSpring } from "motion/react";

export default function IntroLoader({ onDone }: { onDone?: () => void } = {}) {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);
  const [active, setActive] = useState(false);
  const spanRef = useRef<HTMLSpanElement>(null);

  // Spring-based count exactly like CountUp
  const motionValue = useMotionValue(0);
  const springValue = useSpring(motionValue, { damping: 25, stiffness: 60 });

  useEffect(() => {
    // Trigger the SVG draw animation on the next frame
    const rafId = requestAnimationFrame(() => setActive(true));

    // Start counting shortly after mount
    const startTimer = setTimeout(() => {
      motionValue.set(100);
    }, 120);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(startTimer);
    };
  }, [motionValue]);

  useEffect(() => {
    const unsubscribe = springValue.on("change", (latest) => {
      if (spanRef.current) {
        spanRef.current.textContent = Math.round(latest).toString();
      }
      if (Math.round(latest) >= 100) {
        setLeaving(true);
        setTimeout(() => {
          setVisible(false);
          onDone?.();
        }, 700);
      }
    });
    return () => unsubscribe();
  }, [springValue]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        backgroundColor: "var(--background)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        opacity: leaving ? 0 : 1,
        transition: leaving ? "opacity 0.65s ease-out" : "none",
        pointerEvents: leaving ? "none" : "all",
      }}
    >
      {/* Centered SVG with draw-on animation */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "1.5rem",
        }}
      >
        <svg
          viewBox="0 0 81 87"
          className={active ? "active" : ""}
          style={{
            width: "72px",
            height: "72px",
            filter: "drop-shadow(0 0 18px rgba(54,57,166,0.35))",
            overflow: "visible",
          }}
          preserveAspectRatio="xMidYMid meet"
        >
          <path
            className="svg-elem-1"
            d="m 12.8712,45.9567 c 3.5819,-0.5093 6.308,-0.5111 6.3645,3.6002 0.0454,3.3036 -0.6281,6.608 -0.8229,9.904 -0.4171,7.0566 -0.4629,12.6463 4.6343,17.7432 9.3251,9.3246 26.0767,9.8241 37.7076,5.4848 7.1667,-2.6738 13.5124,-8.405 17.3135,-15.0004 2.6954,-4.6769 2.1984,-7.954 -1.642,-11.5967 C 72.0712,51.961 67.4279,48.1904 67.0597,41.7158 66.6423,34.374 70.685,28.1183 72.9716,21.4091 74.7614,16.1575 75.4912,9.43892 71.2989,5.07469 66.1453,-0.290242 59.1517,0.30946 52.8643,2.86602 46.1254,5.60612 40.6447,10.8242 33.6144,12.9014 27.9547,14.5737 22.2595,13.4785 16.5512,14.4656 10.3367,15.5403 5.23288,18.9391 2.72595,24.8252 1.01796,28.8354 0.348828,33.9445 1.89154,38.104 c 0.84739,2.2848 2.80608,3.6026 5.00836,4.3253 2.82025,0.9255 4.7991,2.7851 7.8876,3.1476"
            stroke="#000000"
            strokeWidth="1.70404"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Count-up — pinned to the bottom-right */}
      <div
        style={{
          position: "absolute",
          right: "2.5rem",
          bottom: "2.5rem",
          display: "flex",
          alignItems: "baseline",
          gap: "2px",
          animation: "introFadeIn 0.5s ease-out forwards",
        }}
      >
        <span
          style={{
            fontSize: "clamp(1rem, 2vw, 1.5rem)",
            fontWeight: 500,
            color: "var(--muted-foreground)",
            marginLeft: "2px",
          }}
        >
          Loading
        </span>
        <span
          style={{
            fontSize: "clamp(2.5rem, 5vw, 4rem)",
            fontWeight: 700,
            lineHeight: 1,
            color: "var(--foreground)",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span ref={spanRef}>0</span>
        </span>
        <span
          style={{
            fontSize: "clamp(1rem, 2vw, 1.5rem)",
            fontWeight: 500,
            color: "var(--muted-foreground)",
            marginLeft: "2px",
          }}
        >
          %
        </span>
      </div>

      <style>{`
        svg .svg-elem-1 {
          stroke-dashoffset: 278.23980712890625px;
          stroke-dasharray: 278.23980712890625px;
          fill: transparent;
          transition: stroke-dashoffset 2s cubic-bezier(0.47, 0, 0.745, 0.715) 0s,
                      fill 1.4s cubic-bezier(0.47, 0, 0.745, 0.715) 0.8s;
        }
        svg.active .svg-elem-1 {
          stroke-dashoffset: 0;
          fill: rgb(0, 0, 0);
        }
        @keyframes introFadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to   { opacity: 1; transform: translateY(0);   }
        }
      `}</style>
    </div>
  );
}
