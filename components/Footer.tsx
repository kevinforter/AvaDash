"use client";

import * as React from "react";
import Link from "next/link";
import { Github, Linkedin, Twitter } from "lucide-react";
import { sections } from "@/lib/sections";

// Deterministic-enough simplex noise generator used to grow the contour
// map that lives behind the footer content.
class Simplex {
  private perm = new Uint8Array(512);

  constructor() {
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const r = Math.floor(Math.random() * (i + 1));
      [p[i], p[r]] = [p[r], p[i]];
    }
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  private fade(t: number) {
    return t * t * t * (t * (t * 6 - 15) + 10);
  }

  private lerp(t: number, a: number, b: number) {
    return a + t * (b - a);
  }

  private grad(hash: number, x: number, y: number, z: number) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  noise2D(x: number, y: number) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = this.fade(x);
    const v = this.fade(y);
    const A = this.perm[X] + Y,
      AA = this.perm[A],
      AB = this.perm[A + 1];
    const B = this.perm[X + 1] + Y,
      BA = this.perm[B],
      BB = this.perm[B + 1];

    return this.lerp(
      v,
      this.lerp(
        u,
        this.grad(this.perm[AA], x, y, 0),
        this.grad(this.perm[BA], x - 1, y, 0),
      ),
      this.lerp(
        u,
        this.grad(this.perm[AB], x, y - 1, 0),
        this.grad(this.perm[BB], x - 1, y - 1, 0),
      ),
    );
  }
}

const footerNav = [
  {
    heading: "Explore",
    links: sections.slice(0, 3),
  },
  {
    heading: "Project",
    links: sections.slice(3),
  },
];

const socialLinks = [
  {
    label: "GitHub",
    href: "https://github.com/kevinforter/davi",
    icon: Github,
  },
  { label: "LinkedIn", href: "https://linkedin.com", icon: Linkedin },
  { label: "Twitter", href: "https://twitter.com", icon: Twitter },
];

export default function Footer() {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const [coords, setCoords] = React.useState({
    lat: "46°34'12\" N",
    lng: "07°55'11\" E",
  });

  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;
    const simplex = new Simplex();

    let width = 0;
    let height = 0;
    const cellSize = 15;
    let cols = 0;
    let rows = 0;
    let grid: number[][] = [];
    const mouse = { x: -1000, y: -1000, active: false };
    let time = 0;
    let animationId = 0;

    const LEVELS = 14;
    const MOUNTAIN_SCALE = 0.003;
    const DETAIL_SCALE = 0.008;
    const INTERACTION_RADIUS = 160;
    const INTERACTION_STRENGTH = 0.35;
    const BREATHING_SPEED = 0.002;
    const BREATHING_AMP = 0.03;
    const BASE_LAT = 46.57;
    const BASE_LNG = 7.91;

    function resize() {
      const parent = canvas!.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = window.devicePixelRatio || 1;
      canvas!.width = width * dpr;
      canvas!.height = height * dpr;
      ctx!.setTransform(1, 0, 0, 1, 0, 0);
      ctx!.scale(dpr, dpr);
      cols = Math.ceil(width / cellSize) + 1;
      rows = Math.ceil(height / cellSize) + 1;
      grid = new Array(cols).fill(0).map(() => new Array(rows).fill(0));
    }

    function getLerpPoint(
      v1: number,
      v2: number,
      threshold: number,
      p1: { x: number; y: number },
      p2: { x: number; y: number },
    ) {
      const mu = (threshold - v1) / (v2 - v1);
      return {
        x: p1.x + mu * (p2.x - p1.x),
        y: p1.y + mu * (p2.y - p1.y),
      };
    }

    function drawContour(level: number) {
      ctx!.beginPath();
      for (let i = 0; i < cols - 1; i++) {
        for (let j = 0; j < rows - 1; j++) {
          const x = i * cellSize;
          const y = j * cellSize;

          const v0 = grid[i][j];
          const v1 = grid[i + 1][j];
          const v2 = grid[i + 1][j + 1];
          const v3 = grid[i][j + 1];

          let code = 0;
          if (v0 >= level) code |= 1;
          if (v1 >= level) code |= 2;
          if (v2 >= level) code |= 4;
          if (v3 >= level) code |= 8;

          if (code === 0 || code === 15) continue;

          const p0 = { x, y };
          const p1 = { x: x + cellSize, y };
          const p2 = { x: x + cellSize, y: y + cellSize };
          const p3 = { x, y: y + cellSize };

          const e0 = getLerpPoint(v0, v1, level, p0, p1);
          const e1 = getLerpPoint(v1, v2, level, p1, p2);
          const e2 = getLerpPoint(v3, v2, level, p3, p2);
          const e3 = getLerpPoint(v0, v3, level, p0, p3);

          switch (code) {
            case 1:
            case 14:
              ctx!.moveTo(e0.x, e0.y);
              ctx!.lineTo(e3.x, e3.y);
              break;
            case 2:
            case 13:
              ctx!.moveTo(e0.x, e0.y);
              ctx!.lineTo(e1.x, e1.y);
              break;
            case 3:
            case 12:
              ctx!.moveTo(e1.x, e1.y);
              ctx!.lineTo(e3.x, e3.y);
              break;
            case 4:
            case 11:
              ctx!.moveTo(e1.x, e1.y);
              ctx!.lineTo(e2.x, e2.y);
              break;
            case 5:
              ctx!.moveTo(e0.x, e0.y);
              ctx!.lineTo(e1.x, e1.y);
              ctx!.moveTo(e2.x, e2.y);
              ctx!.lineTo(e3.x, e3.y);
              break;
            case 6:
            case 9:
              ctx!.moveTo(e0.x, e0.y);
              ctx!.lineTo(e2.x, e2.y);
              break;
            case 7:
            case 8:
              ctx!.moveTo(e2.x, e2.y);
              ctx!.lineTo(e3.x, e3.y);
              break;
            case 10:
              ctx!.moveTo(e0.x, e0.y);
              ctx!.lineTo(e3.x, e3.y);
              ctx!.moveTo(e1.x, e1.y);
              ctx!.lineTo(e2.x, e2.y);
              break;
          }
        }
      }
      ctx!.stroke();
    }

    function drawContourLabels(threshold: number, level: number) {
      if (level % 4 !== 0) return;

      const elevation = Math.floor(1000 + threshold * 1500);

      ctx!.font = '10px "Geist Mono", monospace';
      ctx!.textAlign = "center";
      ctx!.textBaseline = "middle";

      const step = 12;
      let placed = 0;
      const maxLabels = width > 800 ? 3 : 1;

      for (let i = step; i < cols - step && placed < maxLabels; i += step) {
        for (let j = step; j < rows - step && placed < maxLabels; j += step) {
          const val = grid[i][j];
          if (Math.abs(val - threshold) < 0.03) {
            const x = i * cellSize;
            const y = j * cellSize;

            ctx!.fillStyle = "#f8f7f2";
            ctx!.fillRect(x - 14, y - 6, 28, 12);

            ctx!.fillStyle = "rgba(26, 26, 26, 0.6)";
            ctx!.fillText(elevation + "", x, y);
            placed++;

            i += step * 2;
            break;
          }
        }
      }
    }

    function update() {
      time += BREATHING_SPEED;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * cellSize;
          const y = j * cellSize;

          let h = 0;
          h +=
            (1 -
              Math.abs(
                simplex.noise2D(x * MOUNTAIN_SCALE, y * MOUNTAIN_SCALE),
              )) *
            0.7;
          h +=
            (1 -
              Math.abs(simplex.noise2D(x * DETAIL_SCALE, y * DETAIL_SCALE))) *
            0.3;

          h = Math.pow(h, 1.8);

          h += simplex.noise2D(x * 0.005 + time, y * 0.005) * BREATHING_AMP;

          if (mouse.active) {
            const dx = x - mouse.x;
            const dy = y - mouse.y;
            const distSq = dx * dx + dy * dy;
            const radiusSq = INTERACTION_RADIUS * INTERACTION_RADIUS;

            if (distSq < radiusSq) {
              const force =
                Math.exp(-distSq / (radiusSq * 0.5)) * INTERACTION_STRENGTH;
              h -= force;
            }
          }

          grid[i][j] = h;
        }
      }
    }

    function render() {
      ctx!.fillStyle = "#f8f7f2";
      ctx!.fillRect(0, 0, width, height);

      ctx!.fillStyle = "rgba(26, 26, 26, 0.05)";
      for (let i = 0; i < width; i += 100) {
        for (let j = 0; j < height; j += 100) {
          ctx!.beginPath();
          ctx!.arc(i, j, 1, 0, Math.PI * 2);
          ctx!.fill();
        }
      }

      for (let l = 1; l <= LEVELS; l++) {
        const threshold = l / (LEVELS + 1);

        if (l % 4 === 0) {
          ctx!.lineWidth = 0.8;
          ctx!.strokeStyle = "rgba(26, 26, 26, 0.35)";
        } else {
          ctx!.lineWidth = 0.4;
          ctx!.strokeStyle = "rgba(26, 26, 26, 0.12)";
        }

        drawContour(threshold);
        drawContourLabels(threshold, l);
      }

      if (mouse.active) {
        ctx!.strokeStyle = "rgba(26, 26, 26, 0.15)";
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        ctx!.moveTo(mouse.x - 12, mouse.y);
        ctx!.lineTo(mouse.x + 12, mouse.y);
        ctx!.moveTo(mouse.x, mouse.y - 12);
        ctx!.lineTo(mouse.x, mouse.y + 12);
        ctx!.stroke();
      }
    }

    function loop() {
      update();
      render();
      animationId = requestAnimationFrame(loop);
    }

    function handleMouseMove(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      if (
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom &&
        e.clientX >= rect.left &&
        e.clientX <= rect.right
      ) {
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.active = true;
        const lat = (BASE_LAT + (mouse.y / height) * 0.05).toFixed(4);
        const lng = (BASE_LNG + (mouse.x / width) * 0.05).toFixed(4);
        setCoords({ lat: `${lat}° N`, lng: `${lng}° E` });
      } else {
        mouse.active = false;
      }
    }

    function handleMouseLeave() {
      mouse.active = false;
    }

    window.addEventListener("resize", resize);
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseleave", handleMouseLeave);

    resize();
    animationId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener("resize", resize);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseleave", handleMouseLeave);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <footer className="relative w-full border-t border-border bg-background text-foreground overflow-hidden">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />
      <div className="relative z-10 w-full p-8 md:p-10 flex flex-col gap-16 pointer-events-none">
        <div className="flex flex-col md:flex-row justify-between items-start gap-8 w-full">
          <div className="pointer-events-auto">
            <h2 className="text-xl md:text-2xl font-semibold tracking-[0.2em] uppercase mb-1">
              DAVI
            </h2>
            <p className="font-mono text-xs text-muted-foreground tracking-wider">
              Avalanche Data Visualization
            </p>
          </div>
          <div className="flex gap-12 md:gap-24 pointer-events-auto">
            {footerNav.map((group) => (
              <div key={group.heading} className="flex flex-col gap-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.15em] font-semibold text-muted-foreground/70 mb-2">
                  {group.heading}
                </span>
                {group.links.map((link) => (
                  <Link
                    key={link.id}
                    href={link.path}
                    className="text-sm font-medium hover:text-muted-foreground transition-colors"
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-col-reverse md:flex-row justify-between items-end gap-8 w-full">
          <div className="font-mono text-[10px] leading-relaxed text-muted-foreground tracking-wide uppercase">
            SWISS AVALANCHE ARCHIVE
            <br />
            SOURCE: SLF / WSL, SINCE 1936
            <br />
            PROJECTION: CH1903+ / LV95
          </div>
          <div className="flex flex-col items-center gap-4 pointer-events-auto">
            <div className="flex gap-8">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium hover:text-muted-foreground transition-colors flex items-center gap-2"
                >
                  <Icon size={16} strokeWidth={2} />
                  <span className="sr-only">{label}</span>
                </a>
              ))}
            </div>
            <div className="font-mono text-[11px] text-muted-foreground">
              © 2026 DAVI — Fabrice von Jüchen &amp; Kevin Forter
            </div>
          </div>
          <div className="flex flex-col items-end gap-3">
            <div className="font-mono text-[11px] text-right tracking-widest">
              {coords.lat}
              <br />
              {coords.lng}
            </div>
            <div className="flex flex-col items-end gap-1.5 mt-2">
              <span className="font-mono text-[9px] uppercase tracking-widest text-muted-foreground">
                Scale 1:25,000
              </span>
              <div className="w-24 h-[2px] bg-foreground relative">
                <div className="absolute left-1/2 -top-[3px] w-[1px] h-[8px] bg-foreground" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
