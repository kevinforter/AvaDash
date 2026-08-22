import React, { useState, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

const GLOBAL_CSS = `
  :root {
    --paper: #f4f3ef;
    --ink: #121212;
    --ink-light: #4a4a4a;
    --accent: #E3342F;
    --dark-bg: #0a0a0a;
    --font-serif: 'Playfair Display', serif;
    --font-sans: 'Inter', sans-serif;
    --font-mono: 'JetBrains Mono', monospace;
    --font-script: 'Pinyon Script', cursive;
    --grid-gap: 20px;
    --page-pad: 4vw;
  }

  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
    cursor: none;
  }

  body {
    background-color: var(--paper);
    color: var(--ink);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    overflow-x: hidden;
    line-height: 1.5;
  }

  #cursor {
    width: 16px;
    height: 16px;
    background-color: var(--accent);
    border-radius: 50%;
    position: fixed;
    pointer-events: none;
    z-index: 9999;
    transform: translate(-50%, -50%);
    mix-blend-mode: multiply;
    transition: width 0.2s, height 0.2s, background-color 0.2s, border 0.2s;
    border: none;
  }

  body.dark-mode #cursor {
    background-color: #fff;
    mix-blend-mode: difference;
  }

  h1, h2, h3, .serif { font-family: var(--font-serif); }
  .mono { font-family: var(--font-mono); text-transform: uppercase; letter-spacing: 0.05em; }
  .script { font-family: var(--font-script); font-weight: 400; text-transform: none; }

  .editorial-grid {
    display: grid;
    grid-template-columns: repeat(12, 1fr);
    gap: var(--grid-gap);
    padding: 0 var(--page-pad);
    max-width: 1600px;
    margin: 0 auto;
  }

  .border-t-ink { border-top: 1px solid var(--ink); }
  .border-b-ink { border-bottom: 1px solid var(--ink); }
  .border-l-ink { border-left: 1px solid var(--ink); }
  .border-r-ink { border-right: 1px solid var(--ink); }

  .masthead {
    border-bottom: 2px solid var(--ink);
    padding: 20px var(--page-pad);
    margin-bottom: 40px;
  }

  .masthead-meta {
    display: flex;
    justify-content: space-between;
    font-size: 10px;
    border-bottom: 1px solid var(--ink);
    padding-bottom: 10px;
    margin-bottom: 10px;
  }

  .masthead-title {
    font-size: clamp(3rem, 8vw, 8rem);
    font-weight: 800;
    line-height: 0.85;
    letter-spacing: -0.02em;
    text-align: center;
    text-transform: uppercase;
  }

  .news-columns {
    column-count: 2;
    column-gap: 40px;
    text-align: justify;
    font-size: 0.95rem;
    color: var(--ink-light);
  }

  .news-columns.cols-3 {
    column-count: 3;
  }

  .drop-cap::first-letter {
    font-family: var(--font-serif);
    font-size: 4.5rem;
    float: left;
    line-height: 0.8;
    padding-right: 8px;
    padding-top: 4px;
    color: var(--ink);
    font-weight: 800;
  }

  .bw-img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: grayscale(100%) contrast(1.2);
  }

  .section-label {
    font-size: 10px;
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    position: absolute;
    left: var(--page-pad);
    top: 0;
    color: var(--ink-light);
  }

  .dark-section {
    background-color: var(--dark-bg);
    color: var(--paper);
    position: relative;
    padding: 100px 0;
    overflow: hidden;
    transition: background-color 0.5s ease;
  }

  .dark-section .border-t-ink,
  .dark-section .border-b-ink,
  .dark-section .border-l-ink {
    border-color: rgba(255,255,255,0.2);
  }

  .hud-overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    pointer-events: none;
    z-index: 10;
  }

  #seismic-canvas {
    width: 100%;
    height: 600px;
    background: var(--dark-bg);
    display: block;
  }

  .blinking-dot {
    width: 8px;
    height: 8px;
    background-color: var(--accent);
    border-radius: 50%;
    display: inline-block;
    animation: blink 1.5s infinite;
  }

  @keyframes blink {
    0%, 100% { opacity: 1; }
    50% { opacity: 0; }
  }

  .data-card {
    border: 1px solid var(--ink);
    padding: 20px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    position: relative;
  }

  .dark-section .data-card {
    border-color: rgba(255,255,255,0.2);
    background: rgba(255,255,255,0.03);
    backdrop-filter: blur(10px);
  }

  .stat-huge {
    font-family: var(--font-serif);
    font-size: 4rem;
    line-height: 1;
    letter-spacing: -0.05em;
  }

  .accent-text { color: var(--accent); }
  .bg-accent { background-color: var(--accent); }
`;

const SeismicCanvas = () => {
  const canvasRef = useRef(null);
  const animRef = useRef(null);
  const timeRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let width, height;
    const numLines = 40;
    const pointsPerLine = 100;

    const resize = () => {
      const parent = canvas.parentElement;
      width = parent.clientWidth;
      height = parent.clientHeight || 600;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
      canvas.style.width = width + 'px';
      canvas.style.height = height + 'px';
    };

    const noise = (x, y, t) => {
      let val = 0;
      val += Math.sin(x * 0.01 + t * 0.5) * Math.cos(y * 0.02 - t * 0.3) * 40;
      val += Math.sin(x * 0.05 - t * 1.2) * Math.cos(y * 0.05 + t * 0.8) * 15;
      const stressDist = Math.sqrt(Math.pow(x - width * 0.7, 2) + Math.pow(y - height * 0.5, 2));
      if (stressDist < 300) {
        const stressFactor = (300 - stressDist) / 300;
        val += Math.sin(stressDist * 0.1 - t * 3) * 25 * stressFactor;
      }
      return val;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i < width; i += 50) {
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
      }
      for (let i = 0; i < height; i += 50) {
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
      }
      ctx.stroke();

      timeRef.current += 0.02;
      const time = timeRef.current;
      const lineSpacing = height / numLines;

      for (let i = 0; i < numLines; i++) {
        const baseY = i * lineSpacing;
        const isCriticalLine = (i > numLines * 0.4 && i < numLines * 0.6);

        ctx.beginPath();
        for (let j = 0; j <= pointsPerLine; j++) {
          const x = (j / pointsPerLine) * width;
          const yOffset = noise(x, baseY, time);
          const y = baseY + yOffset;
          if (j === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }

        if (isCriticalLine) {
          ctx.strokeStyle = `rgba(227, 52, 47, ${0.3 + Math.sin(time * 2 + i) * 0.2})`;
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = `rgba(255, 255, 255, ${0.15 + (i / numLines) * 0.1})`;
          ctx.lineWidth = 1;
        }
        ctx.stroke();
      }

      const targetX = width * 0.7;
      const targetY = height * 0.5 + noise(targetX, height * 0.5, time);

      ctx.beginPath();
      ctx.arc(targetX, targetY, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#E3342F';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(targetX, targetY, 15 + Math.sin(time * 4) * 5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(227, 52, 47, 0.5)';
      ctx.lineWidth = 1;
      ctx.stroke();

      animRef.current = requestAnimationFrame(draw);
    };

    window.addEventListener('resize', resize);
    resize();
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animRef.current);
    };
  }, []);

  return <canvas ref={canvasRef} id="seismic-canvas" className="block w-full" style={{ height: 600 }} />;
};

const CustomCursor = () => {
  const cursorRef = useRef(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const move = (e) => {
      cursor.style.left = e.clientX + 'px';
      cursor.style.top = e.clientY + 'px';
    };
    window.addEventListener('mousemove', move);

    const handleEnter = () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(2.5)';
      cursor.style.border = '0.5px solid currentColor';
      cursor.style.backgroundColor = 'transparent';
    };

    const handleLeave = () => {
      cursor.style.transform = 'translate(-50%, -50%) scale(1)';
      cursor.style.border = 'none';
      cursor.style.backgroundColor = '';
    };

    const attach = () => {
      const els = document.querySelectorAll('a, button, .data-card, canvas');
      els.forEach((el) => {
        el.addEventListener('mouseenter', handleEnter);
        el.addEventListener('mouseleave', handleLeave);
      });
      return els;
    };

    let els = attach();
    const observer = new MutationObserver(() => {
      els.forEach((el) => {
        el.removeEventListener('mouseenter', handleEnter);
        el.removeEventListener('mouseleave', handleLeave);
      });
      els = attach();
    });

    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      window.removeEventListener('mousemove', move);
      observer.disconnect();
      els.forEach((el) => {
        el.removeEventListener('mouseenter', handleEnter);
        el.removeEventListener('mouseleave', handleLeave);
      });
    };
  }, []);

  return <div ref={cursorRef} id="cursor" />;
};

const HomePage = ({ dateStr, darkSectionRef, openModal, closeModal, modalOpen, modalData }) => {
  return (
    <>
      <header className="masthead">
        <div className="masthead-meta mono">
          <span>BERN, CH — FEDERAL INSTITUTE</span>
          <span>VOL. 24 / EDITION: TELEMETRY</span>
          <span>
            DATE: <span id="current-date">{dateStr}</span>
          </span>
        </div>
        <h1 className="masthead-title">White Silence</h1>
        <div className="border-t-ink mt-2 pt-2 text-center mono text-xs">
          A RIGOROUS INQUIRY INTO SNOWPACK MECHANICS AND PREDICTIVE DATA VISUALIZATION
        </div>
      </header>

      <main>
        <section className="relative pb-20">
          <div className="editorial-grid">
            <div className="col-span-12 lg:col-span-5 flex flex-col justify-between border-r-ink pr-8">
              <div>
                <div className="mono text-xs mb-8 text-gray-500">[ 01 // THE CONTEXT ]</div>
                <h2 className="text-6xl lg:text-8xl serif leading-none tracking-tighter mb-4">
                  THE <br />
                  <span className="script text-7xl lg:text-9xl -ml-2 text-gray-600 block -mt-4 mb-2">
                    Anatomy
                  </span>
                  OF A FRACTURE
                </h2>
                <p className="mono text-xs tracking-widest mb-10 border-b-ink pb-4">
                  GRAUBÜNDEN REGION, SWITZERLAND
                </p>
              </div>

              <div className="news-columns mt-8">
                <p className="drop-cap">
                  Every winter, the pristine slopes of the Swiss Alps mask a volatile mathematical reality. Beneath the surface, microscopic crystal structures battle against gravity, temperature gradients, and wind-loaded stress. For decades, the exact moment of failure—when static friction gives way to kinetic chaos—was considered an act of nature.
                </p>
                <p className="mt-4">
                  Today, it is a data point. Through a dense network of seismic sensors, ultrasonic depth gauges, and acoustic emission monitors spread across the Oberland, we have transformed the mountain into a living data structure. This is not just observation; it is the decoding of silence before the storm.
                </p>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-7 pl-8 relative flex flex-col">
              <div className="h-[60vh] w-full overflow-hidden border border-black relative">
                <img
                  src="https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2000"
                  alt="Swiss Alps"
                  className="bw-img"
                />
                <div className="absolute bottom-4 left-4 bg-white px-2 py-1 mono text-[10px] border border-black">
                  FIG 1.1: WEISSHORN MASSIF, PRE-EVENT.
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 mt-8 border-t-ink pt-4">
                <div>
                  <span className="mono text-[9px] text-gray-500 block mb-1">OBSERVATION PERIOD</span>
                  <span className="serif text-xl">1990—2024</span>
                </div>
                <div>
                  <span className="mono text-[9px] text-gray-500 block mb-1">DATA POINTS / SEC</span>
                  <span className="serif text-xl">1.2 Million</span>
                </div>
                <div>
                  <span className="mono text-[9px] text-gray-500 block mb-1">SYSTEM STATUS</span>
                  <span className="serif text-xl flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-black block"></span> ACTIVE
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="dark-section" id="telemetry-section" ref={darkSectionRef}>
          <div className="editorial-grid relative z-20">
            <div className="col-span-12 flex justify-between items-end border-b-ink pb-4 mb-8 border-opacity-30">
              <div>
                <span className="mono text-[10px] accent-text block mb-2">[ 02 // TELEMETRY STREAM ]</span>
                <h3 className="text-4xl serif tracking-tight">REAL-TIME TOPOGRAPHIC STRESS</h3>
              </div>
              <div className="text-right mono text-[10px]">
                <div className="flex items-center gap-2 justify-end mb-1">
                  <span className="blinking-dot"></span> LIVE FEED
                </div>
                <span className="opacity-50">LAT: 46.8182° N / LNG: 8.2275° E</span>
              </div>
            </div>

            <div className="col-span-12 relative border border-white/20">
              <div className="hud-overlay p-4 flex flex-col justify-between">
                <div className="flex justify-between text-[9px] mono opacity-50">
                  <span>GRID: CH1903+ / LV95</span>
                  <span>MODEL: GRU-RNN DYNAMIC</span>
                </div>

                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[40px] h-[40px] mix-blend-difference pointer-events-none">
                  <div className="w-full h-[1px] bg-white/50 absolute top-1/2 left-0"></div>
                  <div className="h-full w-[1px] bg-white/50 absolute top-0 left-1/2"></div>
                </div>

                <div className="flex justify-between items-end text-[10px] mono">
                  <div>
                    <span className="block opacity-50 mb-1">STRESS_QUOTIENT</span>
                    <span className="text-xl accent-text">
                      0.84 <span className="text-xs opacity-50">CRITICAL</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block opacity-50 mb-1">ALTITUDE_TRACK</span>
                    <span className="text-xl">
                      2,450<span className="text-xs opacity-50">m</span>
                    </span>
                  </div>
                </div>
              </div>

              <SeismicCanvas />
            </div>

            <div className="col-span-12 grid grid-cols-1 md:grid-cols-3 gap-6 mt-8">
              <div className="data-card">
                <span className="mono text-[9px] opacity-50">ACOUSTIC EMISSIONS</span>
                <div className="mt-4">
                  <div className="stat-huge">
                    14.2<span className="text-lg opacity-50">kHz</span>
                  </div>
                  <p className="mono text-[10px] mt-2 opacity-70">High-frequency fracturing detected in basal layers.</p>
                </div>
              </div>

              <div className="data-card border-accent bg-accent/5">
                <span className="mono text-[9px] accent-text">FRACTURE PROBABILITY</span>
                <div className="mt-4">
                  <div className="stat-huge accent-text">
                    92.4<span className="text-lg opacity-50">%</span>
                  </div>
                  <p className="mono text-[10px] mt-2 opacity-70">Neural network prediction window: &lt; 4 hours.</p>
                </div>
              </div>

              <div className="data-card">
                <span className="mono text-[9px] opacity-50">VAPOR PRESSURE GRADIENT</span>
                <div className="mt-4">
                  <div className="w-full h-[40px] flex items-end gap-1 opacity-70">
                    <div className="flex-1 bg-white/20 h-[20%] hover:bg-white/50 transition-all"></div>
                    <div className="flex-1 bg-white/20 h-[30%] hover:bg-white/50 transition-all"></div>
                    <div className="flex-1 bg-white/20 h-[50%] hover:bg-white/50 transition-all"></div>
                    <div className="flex-1 bg-white/40 h-[80%] hover:bg-white/80 transition-all"></div>
                    <div className="flex-1 bg-accent h-[100%]"></div>
                  </div>
                  <div className="flex justify-between mt-2 mono text-[9px] opacity-50">
                    <span>-20°C</span>
                    <span>0°C</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="py-24 border-t-ink relative">
          <div className="section-label mono">03 // SYNTHESIS</div>

          <div className="editorial-grid items-center">
            <div className="col-span-12 lg:col-span-6 pr-0 lg:pr-12">
              <h2 className="serif italic text-4xl lg:text-5xl leading-tight mb-8">
                "Most predictive models simply exist in the noise. By isolating the acoustic signature of hoar frost collapse, we moved from observing history to{' '}
                <span className="accent-text">defining the future</span>."
              </h2>

              <div className="mono text-xs border-l-ink pl-4 ml-2 max-w-md">
                <p className="mb-4 text-justify">
                  the architecture of risk must be built on undeniable truths about structural mechanics, not arbitrary meteorological tactics. when data is siloed, you compete with chaos. when you synthesize topographical stress with thermal gradients, you define clarity.
                </p>
                <span className="uppercase tracking-widest font-bold">— DR. E. STERN, LEAD RESEARCHER</span>
              </div>
            </div>

            <div className="col-span-12 lg:col-span-6 mt-12 lg:mt-0 grid grid-cols-2 gap-4">
              <div className="border border-black p-6 flex flex-col justify-between aspect-square">
                <span className="mono text-[10px] text-gray-500">AVG VELOCITY</span>
                <div className="stat-huge">120</div>
                <span className="mono text-xs">KM/H</span>
              </div>

              <div className="border border-black p-6 flex flex-col justify-between aspect-square bg-black text-white">
                <span className="mono text-[10px] text-gray-400">IMPACT FORCE</span>
                <div className="stat-huge">50</div>
                <span className="mono text-xs">TONS / M²</span>
              </div>

              <div className="col-span-2 border border-black p-6 flex items-center justify-between">
                <div>
                  <span className="mono text-[10px] text-gray-500 block mb-2">ANNUAL EVENTS RECORDED</span>
                  <div className="stat-huge text-5xl">2,500+</div>
                </div>
                <button
                  onClick={() =>
                    openModal(
                      'RAW ARCHIVE',
                      'The raw telemetry archive is currently accessible only to authorized research nodes. Please contact the Federal Institute for access credentials.'
                    )
                  }
                  className="mono text-[10px] border border-black rounded-full px-6 py-3 hover:bg-black hover:text-white transition-colors"
                >
                  ACCESS RAW ARCHIVE →
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-ink py-12 px-[4vw]">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-8">
          <div>
            <h1 className="serif text-5xl font-bold mb-2">FIN.</h1>
            <p className="mono text-[10px] text-gray-500 max-w-xs">
              ALL DATA CURATED UNDER THE SITUATIONAL INTELLIGENCE ACT OF 2024. SWISS FEDERAL INSTITUTE FOR SNOW AND AVALANCHE RESEARCH.
            </p>
          </div>

          <div className="flex gap-16 mono text-[10px]">
            <div>
              <span className="block text-gray-500 mb-2">INDEX</span>
              <ul className="space-y-1">
                <li>
                  <button
                    onClick={() =>
                      openModal(
                        'METHODOLOGY',
                        'Our methodology combines seismic array processing with recurrent neural networks trained on 34 years of Swiss Alpine data.'
                      )
                    }
                    className="hover:underline text-left"
                  >
                    METHODOLOGY
                  </button>
                </li>
                <li>
                  <button
                    onClick={() =>
                      openModal(
                        'RAW TELEMETRY',
                        'Live telemetry streams are available via encrypted WebSocket connections to SLF-1 through SLF-4 sensor arrays.'
                      )
                    }
                    className="hover:underline text-left"
                  >
                    RAW TELEMETRY
                  </button>
                </li>
                <li>
                  <button
                    onClick={() =>
                      openModal(
                        'PUBLICATIONS',
                        'Peer-reviewed findings from the 2022-2024 observation seasons are available in the Journal of Glaciology and Cold Regions Science.'
                      )
                    }
                    className="hover:underline text-left"
                  >
                    PUBLICATIONS
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <span className="block text-gray-500 mb-2">SYSTEMS</span>
              <ul className="space-y-1">
                <li>
                  STATUS: <span className="accent-text">ONLINE</span>
                </li>
                <li>NODES: 1,284 ACTIVE</li>
                <li>UPDATED: LIVE</li>
              </ul>
            </div>
          </div>
        </div>
      </footer>

      {modalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
          onClick={closeModal}
        >
          <div
            className="bg-[#f4f3ef] max-w-lg w-full p-8 border border-[#121212] relative"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={closeModal}
              className="absolute top-4 right-4 mono text-xs hover:underline"
            >
              CLOSE
            </button>
            <h3 className="serif text-2xl mb-4">{modalData.title}</h3>
            <p className="mono text-xs leading-relaxed">{modalData.body}</p>
          </div>
        </div>
      )}
    </>
  );
};

const App = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [dateStr, setDateStr] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalData, setModalData] = useState({ title: '', body: '' });
  const darkSectionRef = useRef(null);

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = GLOBAL_CSS;
    document.head.appendChild(style);

    const link1 = document.createElement('link');
    link1.rel = 'preconnect';
    link1.href = 'https://fonts.googleapis.com';
    document.head.appendChild(link1);

    const link2 = document.createElement('link');
    link2.rel = 'preconnect';
    link2.href = 'https://fonts.gstatic.com';
    link2.crossOrigin = 'anonymous';
    document.head.appendChild(link2);

    const fontLink = document.createElement('link');
    fontLink.href =
      'https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,800;1,400;1,600&family=Inter:wght@300;400;500&family=JetBrains+Mono:wght@400;700&family=Pinyon+Script&display=swap';
    fontLink.rel = 'stylesheet';
    document.head.appendChild(fontLink);

    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    setDateStr(new Date().toLocaleDateString('en-US', options).toUpperCase());

    return () => {
      document.head.removeChild(style);
      document.head.removeChild(link1);
      document.head.removeChild(link2);
      document.head.removeChild(fontLink);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!darkSectionRef.current) return;
      const rect = darkSectionRef.current.getBoundingClientRect();
      const isDark = rect.top <= window.innerHeight / 2 && rect.bottom >= window.innerHeight / 2;
      setIsDarkMode(isDark);
    };
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (isDarkMode) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }, [isDarkMode]);

  const openModal = (title, body) => {
    setModalData({ title, body });
    setModalOpen(true);
  };

  const closeModal = () => setModalOpen(false);

  return (
    <Router>
      <CustomCursor />
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              dateStr={dateStr}
              darkSectionRef={darkSectionRef}
              openModal={openModal}
              closeModal={closeModal}
              modalOpen={modalOpen}
              modalData={modalData}
            />
          }
        />
      </Routes>
    </Router>
  );
};

export default App;