import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

class Simplex {
  constructor() {
    this.p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) this.p[i] = i;
    for (let i = 255; i > 0; i--) {
      const r = Math.floor(Math.random() * (i + 1));
      [this.p[i], this.p[r]] = [this.p[r], this.p[i]];
    }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.perm[i] = this.p[i & 255];
  }

  fade(t) { return t * t * t * (t * (t * 6 - 15) + 10); }
  lerp(t, a, b) { return a + t * (b - a); }
  grad(hash, x, y, z) {
    const h = hash & 15;
    const u = h < 8 ? x : y;
    const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
    return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
  }

  noise2D(x, y) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    x -= Math.floor(x);
    y -= Math.floor(y);
    const u = this.fade(x);
    const v = this.fade(y);
    const A = this.perm[X] + Y, AA = this.perm[A], AB = this.perm[A + 1];
    const B = this.perm[X + 1] + Y, BA = this.perm[B], BB = this.perm[B + 1];

    return this.lerp(v, this.lerp(u, this.grad(this.perm[AA], x, y, 0),
                                           this.grad(this.perm[BA], x - 1, y, 0)),
                                this.lerp(u, this.grad(this.perm[AB], x, y - 1, 0),
                                           this.grad(this.perm[BB], x - 1, y - 1, 0)));
  }
}

const HomePage = () => {
  const canvasRef = useRef(null);
  const [coords, setCoords] = useState({ lat: "46°34'12\" N", lng: "07°55'11\" E" });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    const simplex = new Simplex();

    let width, height;
    let cellSize = 15;
    let cols, rows;
    let grid = [];
    let mouse = { x: -1000, y: -1000, active: false };
    let time = 0;
    let animationId;

    const LEVELS = 14;
    const MOUNTAIN_SCALE = 0.003;
    const DETAIL_SCALE = 0.008;
    const INTERACTION_RADIUS = 160;
    const INTERACTION_STRENGTH = 0.35;
    const BREATHING_SPEED = 0.002;
    const BREATHING_AMP = 0.03;
    const BASE_LAT = 46.5700;
    const BASE_LNG = 7.9100;

    function resize() {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      cols = Math.ceil(width / cellSize) + 1;
      rows = Math.ceil(height / cellSize) + 1;
      grid = new Array(cols).fill(0).map(() => new Array(rows).fill(0));
    }

    function getLerpPoint(v1, v2, threshold, p1, p2) {
      const mu = (threshold - v1) / (v2 - v1);
      return {
        x: p1.x + mu * (p2.x - p1.x),
        y: p1.y + mu * (p2.y - p1.y)
      };
    }

    function drawContour(level) {
      ctx.beginPath();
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

          const p0 = { x: x, y: y };
          const p1 = { x: x + cellSize, y: y };
          const p2 = { x: x + cellSize, y: y + cellSize };
          const p3 = { x: x, y: y + cellSize };

          const e0 = getLerpPoint(v0, v1, level, p0, p1);
          const e1 = getLerpPoint(v1, v2, level, p1, p2);
          const e2 = getLerpPoint(v3, v2, level, p3, p2);
          const e3 = getLerpPoint(v0, v3, level, p0, p3);

          switch (code) {
            case 1: case 14: ctx.moveTo(e0.x, e0.y); ctx.lineTo(e3.x, e3.y); break;
            case 2: case 13: ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y); break;
            case 3: case 12: ctx.moveTo(e1.x, e1.y); ctx.lineTo(e3.x, e3.y); break;
            case 4: case 11: ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y); break;
            case 5:
              ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y);
              ctx.moveTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y);
              break;
            case 6: case 9:  ctx.moveTo(e0.x, e0.y); ctx.lineTo(e2.x, e2.y); break;
            case 7: case 8:  ctx.moveTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y); break;
            case 10:
              ctx.moveTo(e0.x, e0.y); ctx.lineTo(e3.x, e3.y);
              ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y);
              break;
          }
        }
      }
      ctx.stroke();
    }

    function drawContourLabels(threshold, level) {
      if (level % 4 !== 0) return;

      const elevation = Math.floor(1000 + threshold * 1500);

      ctx.font = '10px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const step = 12;
      let placed = 0;
      const maxLabels = width > 800 ? 3 : 1;

      for (let i = step; i < cols - step && placed < maxLabels; i += step) {
        for (let j = step; j < rows - step && placed < maxLabels; j += step) {
          const val = grid[i][j];
          if (Math.abs(val - threshold) < 0.03) {
            const x = i * cellSize;
            const y = j * cellSize;

            ctx.fillStyle = "#f8f7f2";
            ctx.fillRect(x - 14, y - 6, 28, 12);

            ctx.fillStyle = "rgba(26, 26, 26, 0.6)";
            ctx.fillText(elevation + "", x, y);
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
          h += (1 - Math.abs(simplex.noise2D(x * MOUNTAIN_SCALE, y * MOUNTAIN_SCALE))) * 0.7;
          h += (1 - Math.abs(simplex.noise2D(x * DETAIL_SCALE, y * DETAIL_SCALE))) * 0.3;

          h = Math.pow(h, 1.8);

          h += simplex.noise2D(x * 0.005 + time, y * 0.005) * BREATHING_AMP;

          if (mouse.active) {
            const dx = x - mouse.x;
            const dy = y - mouse.y;
            const distSq = dx * dx + dy * dy;
            const radiusSq = INTERACTION_RADIUS * INTERACTION_RADIUS;

            if (distSq < radiusSq) {
              const dist = Math.sqrt(distSq);
              const force = Math.exp(-distSq / (radiusSq * 0.5)) * INTERACTION_STRENGTH;
              h -= force;
            }
          }

          grid[i][j] = h;
        }
      }
    }

    function render() {
      ctx.fillStyle = "#f8f7f2";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "rgba(26, 26, 26, 0.05)";
      for(let i=0; i<width; i+=100) {
        for(let j=0; j<height; j+=100) {
          ctx.beginPath();
          ctx.arc(i, j, 1, 0, Math.PI*2);
          ctx.fill();
        }
      }

      for (let l = 1; l <= LEVELS; l++) {
        const threshold = l / (LEVELS + 1);

        if (l % 4 === 0) {
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = "rgba(26, 26, 26, 0.35)";
        } else {
          ctx.lineWidth = 0.4;
          ctx.strokeStyle = "rgba(26, 26, 26, 0.12)";
        }

        drawContour(threshold);
        drawContourLabels(threshold, l);
      }

      if (mouse.active) {
        ctx.strokeStyle = "rgba(26, 26, 26, 0.15)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mouse.x - 12, mouse.y);
        ctx.lineTo(mouse.x + 12, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 12);
        ctx.lineTo(mouse.x, mouse.y + 12);
        ctx.stroke();
      }
    }

    function loop() {
      update();
      render();
      animationId = requestAnimationFrame(loop);
    }

    function handleMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom && e.clientX >= rect.left && e.clientX <= rect.right) {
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

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    resize();
    animationId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="w-full h-full flex flex-col justify-end">
      <footer className="relative w-full h-full border-t border-[#1a1a1a]/10 bg-[#f8f7f2] text-[#1a1a1a] cursor-crosshair overflow-hidden">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />
        <div className="relative z-10 w-full h-full p-8 md:p-10 flex flex-col justify-between pointer-events-none">
          <div className="flex flex-col md:flex-row justify-between items-start gap-8 w-full">
            <div className="pointer-events-auto">
              <h2 className="text-xl md:text-2xl font-semibold tracking-[0.2em] uppercase mb-1">High Alpine</h2>
              <p className="font-['JetBrains_Mono',monospace] text-xs text-[#1a1a1a]/60 tracking-wider">Spatial Data Systems</p>
            </div>
            <div className="flex gap-12 md:gap-24 pointer-events-auto">
              <div className="flex flex-col gap-3">
                <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.15em] font-semibold text-[#1a1a1a]/40 mb-2">Platform</span>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">Visualization</a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">Datasets</a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">API Access</a>
              </div>
              <div className="flex flex-col gap-3">
                <span className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.15em] font-semibold text-[#1a1a1a]/40 mb-2">Company</span>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">About Us</a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">Research</a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors">Contact</a>
              </div>
            </div>
          </div>
          <div className="flex flex-col-reverse md:flex-row justify-between items-end gap-8 w-full">
            <div className="font-['JetBrains_Mono',monospace] text-[10px] leading-relaxed text-[#1a1a1a]/50 tracking-wide uppercase">
              SWISS TOPOGRAPHIC SURVEY<br />
              EDITION 2024.11 / SECTOR-07<br />
              PROJECTION: CH1903+ / LV95
            </div>
            <div className="flex flex-col items-center gap-4 pointer-events-auto">
              <div className="flex gap-8">
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect x="2" y="9" width="4" height="12"></rect><circle cx="4" cy="4" r="2"></circle></svg>
                  <span className="sr-only">LinkedIn</span>
                </a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z"></path></svg>
                  <span className="sr-only">Twitter</span>
                </a>
                <a href="#" onClick={(e) => e.preventDefault()} className="text-sm font-medium hover:text-[#1a1a1a]/50 transition-colors flex items-center gap-2">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.51" y2="6.5"></line></svg>
                  <span className="sr-only">Instagram</span>
                </a>
              </div>
              <div className="text-[11px] text-[#1a1a1a]/40 font-['JetBrains_Mono',monospace]">
                © 2024 High Alpine. All rights reserved.
              </div>
            </div>
            <div className="flex flex-col items-end gap-3">
              <div className="font-['JetBrains_Mono',monospace] text-[11px] text-right tracking-widest text-[#1a1a1a]">
                {coords.lat}<br />{coords.lng}
              </div>
              <div className="flex flex-col items-end gap-1.5 mt-2">
                <span className="font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-widest text-[#1a1a1a]/60">Scale 1:25,000</span>
                <div className="w-24 h-[2px] bg-[#1a1a1a] relative">
                  <div className="absolute left-1/2 -top-[3px] w-[1px] h-[8px] bg-[#1a1a1a]"></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App = () => {
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      body, html, #root {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background-color: #f8f7f2;
        font-family: 'Inter', sans-serif;
        overflow: hidden;
      }
      ::-webkit-scrollbar {
        display: none;
      }
    `;
    document.head.appendChild(style);

    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600&family=JetBrains+Mono:wght@300;400&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    return () => {
      document.head.removeChild(style);
      document.head.removeChild(link);
    };
  }, []);

  return (
    <Router basename="/">
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </Router>
  );
};

export default App;