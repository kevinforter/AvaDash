import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

const customCSS = `
:root {
  --paper: #F4F2EC;
  --ink: #111111;
  --ink-light: #4A4A4A;
  --accent: #E63946;
  --dark-bg: #0A0D10;
  --dark-ink: #E2E8F0;
  --font-serif: 'Playfair Display', serif;
  --font-sans: 'Inter', sans-serif;
  --font-mono: 'JetBrains Mono', monospace;
}

body {
  background-color: var(--paper);
  color: var(--ink);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overflow-x: hidden;
  cursor: none;
}

.font-serif { font-family: var(--font-serif); }
.font-mono { font-family: var(--font-mono); }

.text-accent { color: var(--accent); }
.bg-accent { background-color: var(--accent); }
.border-accent { border-color: var(--accent); }
.text-ink { color: var(--ink); }
.bg-ink { background-color: var(--ink); }
.border-ink { border-color: var(--ink); }
.border-thick { border-width: 4px; }
.border-y-thick { border-top: 4px solid var(--ink); border-bottom: 2px solid var(--ink); }
.border-t-thick { border-top: 4px solid var(--ink); }

#custom-cursor {
  width: 12px;
  height: 12px;
  background-color: var(--accent);
  border-radius: 50%;
  position: fixed;
  pointer-events: none;
  z-index: 9999;
  transform: translate(-50%, -50%);
  mix-blend-mode: multiply;
  transition: width 0.2s, height 0.2s, background-color 0.2s;
}

body.dark-mode #custom-cursor {
  background-color: #fff;
  mix-blend-mode: difference;
}

.hover-target:hover ~ #custom-cursor {
  width: 40px;
  height: 40px;
  background-color: transparent;
  border: 1px solid var(--accent);
}

.editorial-cols {
  column-count: 2;
  column-gap: 3rem;
  column-rule: 1px solid rgba(17,17,17,0.2);
  text-align: justify;
  hyphens: auto;
}

.drop-cap::first-letter {
  font-family: var(--font-serif);
  font-size: 5.5rem;
  font-weight: 900;
  float: left;
  line-height: 0.8;
  padding-right: 0.75rem;
  padding-top: 0.25rem;
  color: var(--ink);
}

.img-editorial {
  filter: grayscale(100%) contrast(1.15) brightness(0.95);
  transition: filter 0.5s ease;
}

.img-editorial:hover {
  filter: grayscale(0%) contrast(1.1) brightness(1);
}

.dark-section {
  background-color: var(--dark-bg);
  color: var(--dark-ink);
  position: relative;
}

.dark-section .border-ink {
  border-color: rgba(255,255,255,0.15);
}

#data-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  opacity: 0.8;
}

.hud-content {
  position: relative;
  z-index: 10;
}

.blip {
  display: inline-block;
  width: 8px;
  height: 8px;
  background-color: var(--accent);
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0% { box-shadow: 0 0 0 0 rgba(230, 57, 70, 0.4); }
  70% { box-shadow: 0 0 0 10px rgba(230, 57, 70, 0); }
  100% { box-shadow: 0 0 0 0 rgba(230, 57, 70, 0); }
}

.data-card {
  border: 1px solid var(--ink);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.dark-section .data-card {
  border-color: rgba(255,255,255,0.15);
  background: rgba(10, 13, 16, 0.6);
  backdrop-filter: blur(12px);
}

.group:hover .group-hover\\:bg-ink {
  background-color: var(--ink);
}

::selection {
  background: var(--accent);
  color: white;
}

::-moz-selection {
  background: var(--accent);
  color: white;
}
`;

const HomePage = () => {
  const canvasRef = useRef(null);
  const darkSectionRef = useRef(null);
  const cursorRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);

  useEffect(() => {
    const link1 = document.createElement('link');
    link1.rel = 'preconnect';
    link1.href = 'https://fonts.googleapis.com';

    const link2 = document.createElement('link');
    link2.rel = 'preconnect';
    link2.href = 'https://fonts.gstatic.com';
    link2.crossOrigin = 'anonymous';

    const link3 = document.createElement('link');
    link3.href = 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;700&family=JetBrains+Mono:wght@400;700&family=Playfair+Display:ital,wght@0,400;0,600;0,800;0,900;1,400;1,600;1,800&display=swap';
    link3.rel = 'stylesheet';

    const style = document.createElement('style');
    style.textContent = customCSS;

    document.head.appendChild(link1);
    document.head.appendChild(link2);
    document.head.appendChild(link3);
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(link1);
      document.head.removeChild(link2);
      document.head.removeChild(link3);
      document.head.removeChild(style);
    };
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (cursorRef.current) {
        cursorRef.current.style.left = e.clientX + 'px';
        cursorRef.current.style.top = e.clientY + 'px';
      }
    };
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (darkSectionRef.current) {
        const rect = darkSectionRef.current.getBoundingClientRect();
        const inDark = rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2;
        setIsDarkMode(inDark);
        if (inDark) {
          document.body.classList.add('dark-mode');
        } else {
          document.body.classList.remove('dark-mode');
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.body.classList.remove('dark-mode');
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationId;
    let width, height;
    let time = 0;
    const numLines = 35;
    const pointsPerLine = 80;

    function resize() {
      const parent = canvas.parentElement;
      if (!parent) return;
      width = parent.clientWidth;
      height = parent.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    window.addEventListener('resize', resize);
    resize();

    function noise(x, y, t) {
      let val = 0;
      val += Math.sin(x * 0.01 + t * 0.5) * Math.cos(y * 0.02 - t * 0.3) * 30;
      val += Math.sin(x * 0.04 - t * 0.8) * Math.cos(y * 0.05 + t * 0.6) * 15;
      const stressDist = Math.sqrt(Math.pow(x - width * 0.65, 2) + Math.pow(y - height * 0.5, 2));
      if (stressDist < 400) {
        const stressFactor = Math.pow((400 - stressDist) / 400, 2);
        val += Math.sin(stressDist * 0.05 - t * 4) * 40 * stressFactor;
      }
      return val;
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < width; i += 40) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
      }
      for (let i = 0; i < height; i += 40) {
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
      }
      ctx.stroke();

      time += 0.015;
      const lineSpacing = height / numLines;

      for (let i = 0; i < numLines; i++) {
        const baseY = i * lineSpacing;
        ctx.beginPath();
        const isCriticalLine = i > numLines * 0.35 && i < numLines * 0.65;

        for (let j = 0; j <= pointsPerLine; j++) {
          const x = (j / pointsPerLine) * width;
          const yOffset = noise(x, baseY, time);
          const y = baseY + yOffset;
          if (j === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        if (isCriticalLine) {
          const intensity = Math.sin(time * 3 + i) * 0.5 + 0.5;
          ctx.strokeStyle = `rgba(230, 57, 70, ${0.15 + intensity * 0.3})`;
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = `rgba(226, 232, 240, ${0.05 + (i / numLines) * 0.1})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      const targetX = width * 0.65;
      const targetY = height * 0.5 + noise(targetX, height * 0.5, time);

      ctx.beginPath();
      ctx.arc(targetX, targetY, 3, 0, Math.PI * 2);
      ctx.fillStyle = '#E63946';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(targetX, targetY, 12 + Math.sin(time * 5) * 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(230, 57, 70, 0.4)';
      ctx.lineWidth = 1;
      ctx.stroke();

      animationId = requestAnimationFrame(draw);
    }

    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationId);
    };
  }, []);

  const cursorStyle = {
    width: isHovering ? '40px' : '12px',
    height: isHovering ? '40px' : '12px',
    backgroundColor: isHovering ? 'transparent' : isDarkMode ? '#fff' : 'var(--accent)',
    borderRadius: '50%',
    position: 'fixed',
    pointerEvents: 'none',
    zIndex: 9999,
    transform: 'translate(-50%, -50%)',
    mixBlendMode: isDarkMode ? 'difference' : 'multiply',
    transition: 'width 0.2s, height 0.2s, background-color 0.2s, border 0.2s',
    border: isHovering ? '1px solid var(--accent)' : 'none'
  };

  return (
    <div className="w-full relative">
      <div id="custom-cursor" ref={cursorRef} style={cursorStyle} />

      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 pt-8">
        <header className="w-full mb-12">
          <div className="flex justify-between items-end pb-2 font-mono text-[10px] uppercase tracking-widest text-gray-500">
            <span>Coordinates: 46.8182° N, 8.2275° E</span>
            <span className="hidden sm:block">Special Investigative Edition</span>
            <span>Vol. 12 / Swiss Alps</span>
          </div>

          <div
            className="border-y-thick py-6 flex flex-col md:flex-row justify-between items-center md:items-baseline gap-4 hover-target"
            onMouseEnter={() => setIsHovering(true)}
            onMouseLeave={() => setIsHovering(false)}
          >
            <h1 className="font-serif text-6xl md:text-8xl lg:text-[9rem] font-black tracking-tighter uppercase leading-none text-center md:text-left">
              The Silent<br />Wave
            </h1>
            <div className="font-mono text-xs text-right max-w-[220px] border-l border-ink pl-4 hidden md:block leading-relaxed">
              A DATA-DRIVEN NARRATIVE ON THE MECHANICS OF AVALANCHES IN THE GRAUBÜNDEN MASSIF.
            </div>
          </div>

          <div className="flex justify-between items-center pt-2 pb-2 border-b border-ink font-mono text-[10px] uppercase tracking-wider">
            <div>Section: Topographical Analysis</div>
            <div className="flex items-center gap-2 text-accent">
              <span className="blip" />
              Live Telemetry Status: Active
            </div>
          </div>
        </header>

        <main>
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 mb-16 border-b border-ink pb-16">
            <div
              className="lg:col-span-7 flex flex-col pr-0 lg:pr-8 lg:border-r border-ink hover-target"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <div className="font-mono text-xs uppercase tracking-widest text-gray-500 mb-6 flex items-center gap-4">
                <span className="bg-black text-white px-2 py-1">Lead Story</span>
                <span>Read Time: 5.2 Min</span>
              </div>

              <h2 className="font-serif text-4xl md:text-6xl font-bold leading-[0.9] tracking-tight mb-8">
                THE ARCHITECTURE OF <span className="italic font-light text-accent">SUDDEN</span> FAILURE.
              </h2>

              <div className="editorial-cols text-sm md:text-base text-gray-800 leading-relaxed font-light">
                <p className="drop-cap mb-4">
                  Every winter, the pristine slopes of the Swiss Alps mask a volatile mathematical reality. For centuries, predicting avalanches was an exercise in intuition, local folklore, and reading the subtle physical signs of the mountain. The moment when static friction gives way to kinetic chaos was considered an act of nature, untamable and unpredictable.
                </p>
                <p className="mb-4">
                  Today, it is a data point. Beneath the surface, microscopic crystal structures battle against gravity, temperature gradients, and wind-loaded stress. Through a dense network of seismic sensors, ultrasonic depth gauges, and acoustic emission monitors spread across the Oberland, we have transformed the mountain into a living data structure.
                </p>
                <p className="mb-4">
                  We began this inquiry with a singular question: Can computational models predict the exact millisecond a slope fails? The answer lies not in the snow itself, but in the spaces between the crystals. What we discovered was a phenomenon we call "invisible warming"—instances where the basal layer melts due to trapped heat, creating a subterranean slip-and-slide.
                </p>
                <p>
                  This dossier presents an unvarnished look into the telemetry that defines avalanche mechanics. By translating raw geophone data and radar pings into visual topography, we shift our perspective from fearful observation to rigorous, preemptive calculation.
                </p>
              </div>
            </div>

            <div className="lg:col-span-5 flex flex-col">
              <div
                className="w-full h-[60vh] lg:h-[450px] border border-ink p-1 mb-4 relative hover-target group cursor-pointer"
                onMouseEnter={() => setIsHovering(true)}
                onMouseLeave={() => setIsHovering(false)}
              >
                <img
                  src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=1200"
                  alt="Swiss Alps Mountain Ridge"
                  className="w-full h-full object-cover img-editorial"
                />
                <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 border border-ink font-mono text-[10px] uppercase tracking-widest transition-transform group-hover:-translate-y-1">
                  Fig 1.1 — Weisshorn Massif, Pre-Event.
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mt-auto border-t border-ink pt-6">
                <div>
                  <span className="block font-mono text-[10px] text-gray-500 uppercase tracking-widest mb-1">Historical Events</span>
                  <span className="font-serif text-4xl font-bold">2,500<span className="text-accent text-xl">+</span></span>
                </div>
                <div>
                  <span className="block font-mono text-[10px] text-gray-500 uppercase tracking-widest mb-1">Mean Velocity</span>
                  <span className="font-serif text-4xl font-bold">130<span className="font-sans font-light text-xl text-gray-500">km/h</span></span>
                </div>
                <div className="col-span-2 pt-4 border-t border-gray-200">
                  <span className="block font-mono text-[10px] text-gray-500 uppercase tracking-widest mb-1">Critical Angle Threshold</span>
                  <span className="font-serif text-4xl font-bold">38° <span className="font-sans font-light text-sm text-gray-500 align-middle">— Highest Probability Zone</span></span>
                </div>
              </div>
            </div>
          </section>
        </main>
      </div>

      <section
        id="telemetry-section"
        ref={darkSectionRef}
        className="dark-section border-y-thick border-ink overflow-hidden flex flex-col justify-center py-20 min-h-[90vh]"
      >
        <canvas id="data-canvas" ref={canvasRef} />

        <div
          className="max-w-[1600px] w-full mx-auto px-4 md:px-8 lg:px-12 hud-content hover-target"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end border-b border-white/20 pb-6 mb-12">
            <div>
              <h3 className="font-mono text-xs text-accent tracking-widest mb-3 flex items-center gap-2">
                <span className="blip" /> LIVE SENSOR MATRIX
              </h3>
              <h2 className="font-serif text-5xl md:text-7xl font-bold text-white uppercase tracking-tight leading-none">
                Kinetic<br />Topography
              </h2>
            </div>
            <div className="text-left md:text-right font-mono text-[10px] text-gray-400 uppercase tracking-widest mt-6 md:mt-0">
              <div>Data Stream // Active</div>
              <div>Model: GRU-RNN Dynamic</div>
              <div>Scale: 1:1000</div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center pointer-events-none">
            <div className="md:col-span-5 data-card pointer-events-auto">
              <h4 className="font-serif text-2xl text-white mb-4">Mapping Fracture Frequencies</h4>
              <p className="font-sans text-sm text-gray-300 font-light leading-relaxed mb-8">
                The visualization processes real-time acoustic emissions across the grid. We identified a specific vibration pattern—a crescendo of snapping ice bonds—that occurs exactly 4.2 minutes prior to a slab release. The contour lines distort relative to accumulating topographic stress.
              </p>

              <div className="space-y-4 font-mono text-[10px] text-gray-400">
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span>Stress Quotient</span>
                  <span className="text-accent text-sm">0.84 (CRIT)</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span>Acoustic Anomalies</span>
                  <span className="text-white text-sm">14.2 kHz</span>
                </div>
                <div className="flex justify-between border-b border-white/10 pb-2">
                  <span>Fracture Probability</span>
                  <span className="text-white text-sm">92.4%</span>
                </div>
              </div>
            </div>

            <div className="md:col-span-7 h-[400px] relative hidden md:block">
              <div className="absolute top-[20%] left-[30%] bg-black/80 border border-accent text-white font-mono text-[9px] p-2 backdrop-blur-sm">
                <span className="text-accent">WARNING</span><br />SECTOR 7G<br />STRESS: +42%
              </div>
              <div className="absolute top-[60%] left-[70%] bg-black/50 border border-white/30 text-white font-mono text-[9px] p-2 backdrop-blur-sm">
                NOMINAL<br />SECTOR 2B<br />STRESS: BASE
              </div>

              <div className="absolute bottom-0 right-0 w-48 h-24 border-b border-r border-white/20 p-2 flex items-end justify-end">
                <div className="w-full h-full flex items-end gap-[2px] opacity-50">
                  <div className="w-full bg-white h-[20%]" />
                  <div className="w-full bg-white h-[40%]" />
                  <div className="w-full bg-white h-[30%]" />
                  <div className="w-full bg-accent h-[90%]" />
                  <div className="w-full bg-white h-[50%]" />
                  <div className="w-full bg-white h-[70%]" />
                  <div className="w-full bg-white h-[40%]" />
                  <div className="w-full bg-white h-[20%]" />
                </div>
                <span className="absolute top-2 left-2 font-mono text-[8px] text-gray-500">VAPOR PRESSURE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-20">
        <section>
          <div className="flex flex-col md:flex-row justify-between items-end border-b border-ink pb-4 mb-12">
            <h2 className="font-serif text-4xl md:text-5xl font-bold uppercase tracking-tight">Synthesis & Findings</h2>
            <span className="font-mono text-[10px] uppercase tracking-widest text-gray-500 mt-4 md:mt-0">Phase 03 // Extract</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <article
              className="data-card bg-white hover-target transition-transform duration-300 hover:-translate-y-2 group cursor-pointer"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <div>
                <span className="inline-block font-mono text-[9px] border border-ink rounded-full px-3 py-1 uppercase tracking-widest mb-6 group-hover:bg-ink group-hover:text-white transition-colors">Finding 01</span>
                <h3 className="font-serif text-2xl font-bold uppercase leading-tight mb-4">The Wind Loading Paradox</h3>
                <p className="font-sans text-xs text-gray-600 leading-relaxed text-justify">
                  Lee slopes accumulate massive kinetic potential faster than anticipated. Traditional models underestimated the speed of snowpack densification by 30% in high-alpine zones during cyclical storm patterns.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-gray-200 font-mono text-[9px] text-gray-500 flex justify-between uppercase">
                <span>Variable: Wind</span>
                <span className="text-ink font-bold">Correlation: 85%</span>
              </div>
            </article>

            <article
              className="data-card bg-ink text-[#F4F2EC] hover-target transition-transform duration-300 hover:-translate-y-2 group cursor-pointer"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <div>
                <span className="inline-block font-mono text-[9px] border border-[#F4F2EC] rounded-full px-3 py-1 uppercase tracking-widest mb-6">Finding 02</span>
                <h3 className="font-serif text-2xl font-bold uppercase leading-tight mb-4 text-accent">Thermal Fracture Points</h3>
                <p className="font-sans text-xs text-gray-300 leading-relaxed text-justify">
                  Rapid warming followed by immediate freezing creates a glass-like boundary layer. This isotropic ice acts as the origin point for 40% of deep slab releases, acting as a perfect frictionless surface.
                </p>
              </div>
              <div className="mt-8 pt-4 border-t border-gray-700 font-mono text-[9px] text-gray-400 flex justify-between uppercase">
                <span>Variable: Temp</span>
                <span className="text-accent font-bold">Correlation: 92%</span>
              </div>
            </article>

            <article
              className="data-card bg-white hover-target transition-transform duration-300 hover:-translate-y-2 group cursor-pointer flex flex-col"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
            >
              <div className="mb-4">
                <span className="inline-block font-mono text-[9px] border border-ink rounded-full px-3 py-1 uppercase tracking-widest mb-6 group-hover:bg-ink group-hover:text-white transition-colors">Methodology</span>
                <h3 className="font-serif text-xl font-bold italic leading-tight text-ink">
                  "We are no longer measuring snow. We are measuring the probability of structural collapse."
                </h3>
              </div>
              <div className="mt-auto">
                <div className="w-full h-1 bg-gray-200 mb-4 relative">
                  <div className="absolute top-0 left-0 h-full bg-accent w-[64%]" />
                </div>
                <div className="pt-4 border-t border-gray-200 font-mono text-[9px] text-gray-500 flex justify-between uppercase">
                  <span>Shift to Predictive</span>
                  <span className="text-ink font-bold">Dr. E. Stern</span>
                </div>
              </div>
            </article>
          </div>
        </section>
      </div>

      <footer className="border-t-thick border-ink pt-12 pb-8 px-4 md:px-8 lg:px-12 bg-[#EBE7DD]">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-5">
            <h1 className="font-serif text-3xl font-black uppercase tracking-tighter mb-2">The Alpine Ledger</h1>
            <p className="font-mono text-[10px] text-gray-500 uppercase tracking-widest leading-relaxed max-w-sm">
              All data curated under the Situational Intelligence Act. Swiss Federal Institute for Snow and Avalanche Research.
            </p>
          </div>

          <div className="md:col-span-4 font-mono text-[10px] text-gray-600 uppercase tracking-widest flex flex-col gap-2">
            <span className="text-ink font-bold border-b border-gray-300 pb-1 mb-1 inline-block w-max">Index</span>
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-accent transition-colors w-max">Raw Telemetry Archive</a>
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-accent transition-colors w-max">Methodology Whitepaper</a>
            <a href="#" onClick={(e) => e.preventDefault()} className="hover:text-accent transition-colors w-max">Sensor Network Map</a>
          </div>

          <div className="md:col-span-3 text-left md:text-right font-mono text-[10px] text-gray-500 uppercase tracking-widest flex flex-col justify-end h-full mt-8 md:mt-0">
            <div className="mb-2">Status: <span className="text-accent font-bold">Online</span></div>
            <div>Nodes Active: 1,284</div>
            <div className="mt-4 pt-4 border-t border-gray-300 text-gray-400">© 2024 Rigorous Data Systems</div>
          </div>
        </div>
      </footer>
    </div>
  );
};

const App = () => {
  return (
    <Router basename="/">
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </Router>
  );
};

export default App;