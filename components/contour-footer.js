import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

class SimplexNoise {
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

const useGlobalStyles = () => {
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse-fast {
        0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 62, 0, 0.7); }
        70% { transform: scale(1); box-shadow: 0 0 0 6px rgba(255, 62, 0, 0); }
        100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(255, 62, 0, 0); }
      }
      .live-pulse { animation: pulse-fast 2s infinite; }
      ::-webkit-scrollbar { width: 6px; }
      ::-webkit-scrollbar-track { background: #05070a; }
      ::-webkit-scrollbar-thumb { background: rgba(244, 247, 245, 0.4); }
    `;
    document.head.appendChild(style);

    const fontLink = document.createElement('link');
    fontLink.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;900&family=JetBrains+Mono:wght@300;400;700&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);

    document.title = 'Avalanche Topographic Footer';

    return () => {
      document.head.removeChild(style);
      document.head.removeChild(fontLink);
    };
  }, []);
};

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
      <div 
        className="relative bg-[#05070a] border border-white/10 p-6 md:p-8 max-w-lg w-full shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <h3 className="text-lg md:text-xl font-black tracking-tighter uppercase text-[#f4f7f5] font-['Inter',sans-serif] flex items-center gap-2">
            <span className="w-2 h-2 bg-[#FF3E00] rounded-full live-pulse" />
            {title}
          </h3>
          <button 
            onClick={onClose}
            className="text-[10px] font-['JetBrains_Mono',monospace] text-white/40 hover:text-[#FF3E00] transition-colors uppercase tracking-widest"
          >
            [CLOSE]
          </button>
        </div>
        <div className="text-sm font-light text-white/70 leading-relaxed font-['Inter',sans-serif]">
          {children}
        </div>
      </div>
    </div>
  );
};

const linkGroups = [
  {
    title: 'Telemetry',
    links: [
      { label: 'Sensor Network', content: 'Active sensor array monitoring snowpack stability across 12 nodes.' },
      { label: 'Snowpack History', content: 'Historical data archive dating back to 1987. Layer compression and temperature gradients available.' },
      { label: 'Live Stress Map', content: 'Real-time shear stress visualization. High-risk zones marked in alert red.' },
    ]
  },
  {
    title: 'Institute',
    links: [
      { label: 'Research Team', content: 'Multi-disciplinary team based at SLF Davos. Contact via secure channel.' },
      { label: 'Methodology', content: 'Swiss Guidelines for Avalanche Risk Assessment (SLF 2023) compliant methodology.' },
      { label: 'Data Access', content: 'API endpoints and bulk download portal for verified research institutions.' },
    ]
  }
];

const AlpineFooter = ({ onOpenModal }) => {
  const canvasRef = useRef(null);
  const coordsRef = useRef(null);
  const altRef = useRef(null);
  const scanHeadRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const coordsEl = coordsRef.current;
    const altEl = altRef.current;
    const scanHeadEl = scanHeadRef.current;

    if (!canvas || !coordsEl || !altEl || !scanHeadEl) return;

    const ctx = canvas.getContext('2d', { alpha: false });
    const simplex = new SimplexNoise();

    let width, height;
    let cellSize = 12;
    let cols, rows;
    let grid = [];
    let mouse = { x: -1000, y: -1000, active: false };
    let time = 0;
    let animId;

    const LEVELS = 12;
    const TERRAIN_SCALE = 0.004;
    const SNOWPACK_DETAIL = 0.015;
    const INTERACTION_RADIUS = 200;
    const INTERACTION_STRENGTH = 0.6;
    const DRIFT_SPEED = 0.001;
    const BASE_LAT = 46.8182;
    const BASE_LNG = 8.2275;

    const resize = () => {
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
    };

    const getLerpPoint = (v1, v2, threshold, p1, p2) => {
      const mu = (threshold - v1) / (v2 - v1);
      return {
        x: p1.x + mu * (p2.x - p1.x),
        y: p1.y + mu * (p2.y - p1.y)
      };
    };

    const drawContour = (level) => {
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
    };

    const drawContourLabels = (threshold, level) => {
      if (level % 3 !== 0) return;
      const elevation = Math.floor(1500 + threshold * 2500);
      ctx.font = '9px "JetBrains Mono", monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const step = 15;
      let placed = 0;
      const maxLabels = width > 800 ? 4 : 2;

      for (let i = step; i < cols - step && placed < maxLabels; i += step) {
        for (let j = step; j < rows - step && placed < maxLabels; j += step) {
          const val = grid[i][j];
          if (Math.abs(val - threshold) < 0.02) {
            const x = i * cellSize;
            const y = j * cellSize;
            ctx.fillStyle = "#05070a";
            ctx.fillRect(x - 16, y - 6, 32, 12);

            if (threshold > 0.6) {
              ctx.fillStyle = "#FF3E00";
            } else {
              ctx.fillStyle = "rgba(244, 247, 245, 0.5)";
            }

            ctx.fillText(elevation + "", x, y);
            placed++;
            i += step * 2;
            break;
          }
        }
      }
    };

    const update = () => {
      time += DRIFT_SPEED;
      let hoverAltitudeVal = 0;

      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const x = i * cellSize;
          const y = j * cellSize;

          let h = 0;
          h += (1 - Math.abs(simplex.noise2D(x * TERRAIN_SCALE + time, y * TERRAIN_SCALE))) * 0.6;
          h += (1 - Math.abs(simplex.noise2D(x * SNOWPACK_DETAIL, y * SNOWPACK_DETAIL - time))) * 0.4;
          h = Math.pow(h, 2.0);

          if (mouse.active) {
            const dx = x - mouse.x;
            const dy = y - mouse.y;
            const distSq = dx * dx + dy * dy;
            const radiusSq = INTERACTION_RADIUS * INTERACTION_RADIUS;

            if (distSq < radiusSq) {
              const dist = Math.sqrt(distSq);
              const force = Math.exp(-distSq / (radiusSq * 0.4)) * INTERACTION_STRENGTH;
              h -= force;
            }
          }

          grid[i][j] = Math.max(0, Math.min(1, h));

          if (mouse.active && Math.abs(x - mouse.x) < cellSize && Math.abs(y - mouse.y) < cellSize) {
            hoverAltitudeVal = grid[i][j];
          }
        }
      }

      if (mouse.active) {
        const alt = Math.floor(1500 + (hoverAltitudeVal * 2500));
        altEl.innerText = alt;
      }
    };

    const render = () => {
      ctx.fillStyle = "#05070a";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = "rgba(244, 247, 245, 0.03)";
      for (let i = 0; i < width; i += 40) {
        for (let j = 0; j < height; j += 40) {
          ctx.beginPath();
          ctx.moveTo(i - 2, j); ctx.lineTo(i + 2, j);
          ctx.moveTo(i, j - 2); ctx.lineTo(i, j + 2);
          ctx.stroke();
        }
      }

      for (let l = 1; l <= LEVELS; l++) {
        const threshold = l / (LEVELS + 1);

        if (threshold > 0.7) {
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = "rgba(255, 62, 0, 0.4)";
        } else if (l % 4 === 0) {
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = "rgba(244, 247, 245, 0.2)";
        } else {
          ctx.lineWidth = 0.4;
          ctx.strokeStyle = "rgba(244, 247, 245, 0.08)";
        }

        drawContour(threshold);
        drawContourLabels(threshold, l);
      }

      if (mouse.active) {
        ctx.strokeStyle = "rgba(255, 62, 0, 0.8)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 4, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(mouse.x - 20, mouse.y);
        ctx.lineTo(mouse.x - 8, mouse.y);
        ctx.moveTo(mouse.x + 8, mouse.y);
        ctx.lineTo(mouse.x + 20, mouse.y);
        ctx.moveTo(mouse.x, mouse.y - 20);
        ctx.lineTo(mouse.x, mouse.y - 8);
        ctx.moveTo(mouse.x, mouse.y + 8);
        ctx.lineTo(mouse.x, mouse.y + 20);
        ctx.stroke();

        ctx.strokeStyle = "rgba(244, 247, 245, 0.1)";
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 40 + Math.sin(time * 100) * 10, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const loop = () => {
      update();
      render();
      animId = requestAnimationFrame(loop);
    };

    const handleMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY >= rect.top && e.clientY <= rect.bottom && e.clientX >= rect.left && e.clientX <= rect.right) {
        mouse.x = e.clientX - rect.left;
        mouse.y = e.clientY - rect.top;
        mouse.active = true;

        const normalizedX = mouse.x / width;
        const normalizedY = mouse.y / height;

        const lat = (BASE_LAT + (normalizedY * 0.02)).toFixed(4);
        const lng = (BASE_LNG + (normalizedX * 0.02)).toFixed(4);

        const formatDMS = (val, isLat) => {
          const deg = Math.floor(val);
          const minFloat = (val - deg) * 60;
          const min = Math.floor(minFloat);
          const sec = Math.floor((minFloat - min) * 60);
          const dir = isLat ? (val > 0 ? 'N' : 'S') : (val > 0 ? 'E' : 'W');
          return `${deg}°${min.toString().padStart(2, '0')}'${sec.toString().padStart(2, '0')}" ${dir}`;
        };

        coordsEl.innerHTML = `${formatDMS(lat, true)}<br>${formatDMS(lng, false)}`;
        scanHeadEl.style.left = `${normalizedX * 100}%`;
      } else {
        mouse.active = false;
      }
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseleave', handleMouseLeave);

    resize();
    animId = requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseleave', handleMouseLeave);
      cancelAnimationFrame(animId);
    };
  }, []);

  return (
    <footer className="relative w-full border-t border-white/10 bg-[#05070a] text-[#f4f7f5] overflow-hidden min-h-[500px] flex flex-col flex-grow h-full">
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0 opacity-90" />
      <div className="scanlines" style={{
        position: 'absolute',
        inset: 0,
        background: 'linear-gradient(to bottom, transparent 50%, rgba(0, 0, 0, 0.2) 51%)',
        backgroundSize: '100% 4px',
        pointerEvents: 'none',
        zIndex: 5,
        opacity: 0.5
      }} />

      <div className="relative z-10 w-full h-full p-8 md:p-12 flex flex-col justify-between pointer-events-none flex-grow">
        <div className="flex flex-col md:flex-row justify-between items-start gap-12 w-full">
          <div className="pointer-events-auto">
            <h2 className="text-3xl md:text-4xl font-black tracking-tighter uppercase mb-2 flex items-center gap-4">
              <span className="w-3 h-3 bg-[#FF3E00] rounded-full live-pulse" />
              Avalanche.Sys
            </h2>
            <p className="text-xs font-['JetBrains_Mono',monospace] text-white/50 tracking-[0.2em] uppercase border-l border-[#FF3E00] pl-3">
              Project: White_Storm<br />
              Alpine Data Narrative
            </p>
          </div>

          <div className="flex flex-wrap gap-12 md:gap-24 pointer-events-auto">
            {linkGroups.map((group) => (
              <div key={group.title} className="flex flex-col gap-4">
                <span className="text-[10px] uppercase tracking-[0.2em] font-bold text-[#FF3E00] mb-1 font-['JetBrains_Mono',monospace]">
                  {group.title}
                </span>
                {group.links.map((link) => (
                  <a
                    key={link.label}
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenModal(link.label, link.content);
                    }}
                    className="text-sm font-light text-white/70 hover:text-white hover:translate-x-1 transition-all duration-300"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="py-16 md:py-20 pointer-events-none w-full max-w-3xl">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 font-['JetBrains_Mono',monospace] border-l-2 border-[#FF3E00]/40 pl-6">
            <div className="bg-white/5 p-3 backdrop-blur-sm border border-white/5">
              <div className="text-[9px] text-[#FF3E00] tracking-widest mb-2 uppercase">System Status</div>
              <div className="text-base font-bold flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" /> ONLINE
              </div>
            </div>
            <div className="bg-white/5 p-3 backdrop-blur-sm border border-white/5">
              <div className="text-[9px] text-white/50 tracking-widest mb-2 uppercase">Risk Level</div>
              <div className="text-base font-bold text-[#FF3E00]">LEVEL 4</div>
            </div>
            <div className="bg-white/5 p-3 backdrop-blur-sm border border-white/5">
              <div className="text-[9px] text-white/50 tracking-widest mb-2 uppercase">Snow Load</div>
              <div className="text-base">3.4 kN/m²</div>
            </div>
            <div className="bg-white/5 p-3 backdrop-blur-sm border border-white/5">
              <div className="text-[9px] text-white/50 tracking-widest mb-2 uppercase">Temp Grad.</div>
              <div className="text-base">-14.2°C</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col-reverse md:flex-row justify-between items-end gap-8 w-full border-t border-white/10 pt-6">
          <div className="font-['JetBrains_Mono',monospace] text-[10px] leading-loose text-white/40 tracking-widest uppercase">
            DATA CURATED BY SLF DAVOS<br />
            EDITION 2024.11 / SECTOR-07<br />
            <span className="text-[#FF3E00]/70">PROJECTION: CH1903+ / LV95</span>
          </div>

          <div className="flex flex-col items-end gap-4 pointer-events-auto">
            <div className="bg-black/50 px-4 py-2 border border-white/10 backdrop-blur-md">
              <div ref={coordsRef} className="font-['JetBrains_Mono',monospace] text-xs text-right tracking-[0.2em] text-[#f4f7f5]">
                46°49'05" N<br />08°13'40" E
              </div>
            </div>

            <div className="flex flex-col items-end gap-2 w-full">
              <div className="flex justify-between w-full font-['JetBrains_Mono',monospace] text-[9px] uppercase tracking-widest">
                <span className="text-white/40">Z-Index:</span>
                <span className="text-[#FF3E00] font-bold">
                  <span ref={altRef}>2450</span> m.a.s.l
                </span>
              </div>
              <div className="w-full h-[1px] bg-gradient-to-r from-transparent via-white/20 to-white/50 relative mt-1">
                <div ref={scanHeadRef} className="absolute left-1/2 -top-[4px] w-[1px] h-[9px] bg-[#FF3E00] transition-all duration-75" />
                <div className="absolute right-0 -top-[3px] w-[1px] h-[7px] bg-white" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

const App = () => {
  useGlobalStyles();
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [modalBody, setModalBody] = useState('');

  const openModal = (title, body) => {
    setModalTitle(title);
    setModalBody(body);
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  return (
    <Router basename="/">
      <div className="min-h-screen w-full flex flex-col justify-end bg-[#05070a] cursor-crosshair font-['Inter',sans-serif] overflow-x-hidden">
        <Routes>
          <Route
            path="/"
            element={
              <React.Fragment>
                <AlpineFooter onOpenModal={openModal} />
                <Modal isOpen={modalOpen} onClose={closeModal} title={modalTitle}>
                  {modalBody}
                </Modal>
              </React.Fragment>
            }
          />
        </Routes>
      </div>
    </Router>
  );
};

export default App;