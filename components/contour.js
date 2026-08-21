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

const injectedStyles = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600&family=JetBrains+Mono:wght@300&display=swap');

body, html {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    background-color: #f8f7f2;
    font-family: 'Inter', sans-serif;
}

canvas {
    display: block;
    width: 100%;
    height: 100%;
    cursor: crosshair;
}

.ui-overlay {
    position: absolute;
    pointer-events: none;
    color: #2d2d2d;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    font-size: 10px;
}

.map-title {
    bottom: 40px;
    left: 40px;
}

.map-title h1 {
    font-size: 18px;
    font-weight: 600;
    margin-bottom: 4px;
    letter-spacing: 0.2em;
}

.map-coords {
    top: 40px;
    right: 40px;
    text-align: right;
    font-family: 'JetBrains Mono', monospace;
}

.map-scale {
    bottom: 40px;
    right: 40px;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
}

.scale-bar {
    width: 100px;
    height: 2px;
    background: #2d2d2d;
    margin-top: 8px;
    position: relative;
}

.scale-bar::before {
    content: '';
    position: absolute;
    left: 50%;
    top: -4px;
    width: 1px;
    height: 6px;
    background: #2d2d2d;
}

.legend {
    top: 40px;
    left: 40px;
    font-size: 9px;
    opacity: 0.6;
}
`;

const HomePage = () => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -1000, y: -1000, active: false });
  const [coordLines, setCoordLines] = useState(['46°34\'12" N', '07°55\'11" E']);

  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = injectedStyles;
    document.head.appendChild(style);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const simplex = new Simplex();

    let width, height;
    let cellSize = 15;
    let cols, rows;
    let grid = [];
    let time = 0;

    const LEVELS = 14;
    const MOUNTAIN_SCALE = 0.003;
    const DETAIL_SCALE = 0.008;
    const INTERACTION_RADIUS = 180;
    const INTERACTION_STRENGTH = 0.4;
    const BREATHING_SPEED = 0.003;
    const BREATHING_AMP = 0.04;

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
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
            case 6: case 9: ctx.moveTo(e0.x, e0.y); ctx.lineTo(e2.x, e2.y); break;
            case 7: case 8: ctx.moveTo(e2.x, e2.y); ctx.lineTo(e3.x, e3.y); break;
            case 10:
              ctx.moveTo(e0.x, e0.y); ctx.lineTo(e3.x, e3.y);
              ctx.moveTo(e1.x, e1.y); ctx.lineTo(e2.x, e2.y);
              break;
            default: break;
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

      const step = 10;
      let placed = 0;

      for (let i = step; i < cols - step && placed < 2; i += step) {
        for (let j = step; j < rows - step && placed < 2; j += step) {
          const val = grid[i][j];
          if (Math.abs(val - threshold) < 0.04) {
            const x = i * cellSize;
            const y = j * cellSize;

            ctx.save();
            ctx.fillStyle = "rgba(248, 247, 242, 0.9)";
            ctx.fillRect(x - 12, y - 5, 24, 10);
            ctx.restore();

            ctx.fillStyle = "rgba(26, 26, 26, 0.7)";
            ctx.fillText(elevation + "", x, y);
            placed++;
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

          if (mouseRef.current.active) {
            const dx = x - mouseRef.current.x;
            const dy = y - mouseRef.current.y;
            const distSq = dx * dx + dy * dy;
            const radiusSq = INTERACTION_RADIUS * INTERACTION_RADIUS;

            if (distSq < radiusSq) {
              const force = Math.exp(-distSq / (radiusSq * 0.5)) * INTERACTION_STRENGTH;
              h -= force;
            }
          }

          grid[i][j] = h;
        }
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "rgba(45, 45, 45, 0.05)";
      for (let i = 0; i < width; i += 100) {
        for (let j = 0; j < height; j += 100) {
          ctx.beginPath();
          ctx.arc(i, j, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      for (let l = 1; l <= LEVELS; l++) {
        const threshold = l / (LEVELS + 1);

        if (l % 4 === 0) {
          ctx.lineWidth = 0.8;
          ctx.strokeStyle = "rgba(26, 26, 26, 0.4)";
        } else {
          ctx.lineWidth = 0.5;
          ctx.strokeStyle = "rgba(26, 26, 26, 0.15)";
        }

        drawContour(threshold);
        drawContourLabels(threshold, l);
      }

      if (mouseRef.current.active) {
        ctx.strokeStyle = "rgba(26, 26, 26, 0.1)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(mouseRef.current.x - 15, mouseRef.current.y);
        ctx.lineTo(mouseRef.current.x + 15, mouseRef.current.y);
        ctx.moveTo(mouseRef.current.x, mouseRef.current.y - 15);
        ctx.lineTo(mouseRef.current.x, mouseRef.current.y + 15);
        ctx.stroke();
      }
    }

    let rafId;

    function loop() {
      update();
      render();
      rafId = requestAnimationFrame(loop);
    }

    function handleMouseMove(e) {
      mouseRef.current.x = e.clientX;
      mouseRef.current.y = e.clientY;
      mouseRef.current.active = true;

      const lat = (46 + (e.clientY / height) * 0.5).toFixed(4);
      const lng = (7 + (e.clientX / width) * 0.5).toFixed(4);
      setCoordLines([`${lat}° N`, `${lng}° E`]);
    }

    function handleResize() {
      resize();
    }

    window.addEventListener('resize', handleResize);
    window.addEventListener('mousemove', handleMouseMove);

    resize();
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('mousemove', handleMouseMove);
      document.head.removeChild(style);
    };
  }, [setCoordLines]);

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', overflow: 'hidden', backgroundColor: '#f8f7f2', fontFamily: "'Inter', sans-serif" }}>
      <div className="ui-overlay legend">
        SWISS TOPOGRAPHIC SURVEY<br />
        EDITION 2024.03 / VECTOR-A1<br />
        PROJECTION: CH1903+ / LV95
      </div>

      <div className="ui-overlay map-coords">
        {coordLines[0]}<br />{coordLines[1]}
      </div>

      <div className="ui-overlay map-title">
        <h1>High Alpine Visualizer</h1>
        <p>Interactive Elevation Model v2.4</p>
      </div>

      <div className="ui-overlay map-scale">
        <span>Scale 1:25,000</span>
        <div className="scale-bar" />
      </div>

      <canvas ref={canvasRef} style={{ display: 'block', width: '100%', height: '100%', cursor: 'crosshair' }} />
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