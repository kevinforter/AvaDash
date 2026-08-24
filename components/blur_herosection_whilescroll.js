import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

const StatusBar = () => (
  <div className="status-bar">
    <span>project // white silence</span>
    <span>46.8182° N, 8.2275° E</span>
    <span>● tracking_active</span>
  </div>
);

const ScrollIndicator = () => (
  <div className="scroll-indicator">scroll to descend</div>
);

const HeroSection = () => (
  <section className="hero">
    <h1 className="hero-title">a n a l y s i s . s w i s s _ a l p s</h1>
    <div className="content-block visible">
      <p className="narrative-text" style={{ maxWidth: '400px', margin: '0 auto' }}>
        An investigation into the mechanical instability of the snowpack across the Graubünden region. Data spans 1990–2024.
      </p>
    </div>
  </section>
);

const ObservationSection = () => (
  <section>
    <div className="v-line" />
    <div className="content-block scroll-reveal">
      <span className="label">observation . 01</span>
      <p className="narrative-text">
        The silence of the high peaks is deceptive. Beneath the surface, layers of hoar frost act as ball bearings, waiting for a critical failure in the slab above.
      </p>
    </div>
    <div className="split-frame">
      <div
        className="frame"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1551829142-d9b812013d2f?auto=format&fit=crop&q=80&w=800)' }}
        data-label="STABLE SLOPES / 12°"
      />
      <div
        className="frame"
        style={{ backgroundImage: 'url(https://images.unsplash.com/photo-1549410103-3ca6f634586d?auto=format&fit=crop&q=80&w=800)' }}
        data-label="CRITICAL FAILURE ZONE / 38°"
      />
    </div>
  </section>
);

const TopographySection = () => (
  <section>
    <div className="content-block scroll-reveal">
      <span className="label">topographical . stress</span>
      <p className="narrative-text">
        Mapping the fracture lines. Our neural network correlates wind direction with rapid temperature shifts to predict the 'breaking point'.
      </p>
    </div>
    <div className="viz-container">
      <svg className="topography-svg" viewBox="0 0 1000 400">
        <path className="graph-line" d="M0,200 Q100,150 200,220 T400,180 T600,250 T800,140 T1000,200" />
        <path className="graph-line" style={{ opacity: 0.5 }} d="M0,220 Q100,170 200,240 T400,200 T600,270 T800,160 T1000,220" />
        <path className="graph-line" style={{ opacity: 0.2 }} d="M0,240 Q100,190 200,260 T400,220 T600,290 T800,180 T1000,240" />
        <circle cx="200" cy="220" r="2" fill="#fff" />
        <circle cx="600" cy="250" r="2" fill="#fff" />
        <circle cx="800" cy="140" r="2" fill="red" />
      </svg>
      <div style={{ position: 'absolute', bottom: '20px', right: '20px', fontFamily: 'JetBrains Mono, monospace', fontSize: '9px', textAlign: 'right', color: '#d1d5d1' }}>
        MODEL_TYPE: GRU-RNN<br />
        ACCURACY: 94.2%<br />
        REF_ID: SW-ALP-88
      </div>
    </div>
    <div className="metadata scroll-reveal">
      <div className="meta-item">
        <span className="meta-val">1,244</span>
        <span className="meta-lbl">slides recorded</span>
      </div>
      <div className="meta-item">
        <span className="meta-val">3,200m</span>
        <span className="meta-lbl">peak elevation</span>
      </div>
      <div className="meta-item">
        <span className="meta-val">-18°C</span>
        <span className="meta-lbl">mean temp</span>
      </div>
    </div>
  </section>
);

const HumanCostSection = () => (
  <section>
    <div className="content-block scroll-reveal" style={{ maxWidth: '600px' }}>
      <span className="label">the . human . cost</span>
      <p className="narrative-text" style={{ textAlign: 'justify', columns: '2', gap: '40px', fontSize: '13px' }}>
        Data science in this context is more than just predictive modeling; it is a race against nature. By synthesizing decades of incident reports with satellite telemetry, we have identified a new phenomenon: 'invisible warming'—where the base layer melts while the surface remains frozen, creating a catastrophic subterranean lubricant. Our findings suggest that traditional risk assessments are no longer sufficient. We need real-time, sensor-driven granular analysis to protect those who call these mountains home.
      </p>
    </div>
    <div className="v-line" style={{ height: '200px', opacity: 0.3 }} />
    <div className="content-block scroll-reveal">
      <span className="label">conclusion</span>
      <p className="hero-title" style={{ fontSize: '11px' }}>monitoring . continues</p>
    </div>
  </section>
);

const Footer = () => (
  <footer className="story-footer">
    <div>ETH ZÜRICH // DATA SCIENCE UNIT</div>
    <div>© 2024 . ALL RIGHTS RESERVED</div>
  </footer>
);

const MainPage = () => {
  useEffect(() => {
    const style = document.createElement('style');
    style.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@200;300;400&family=JetBrains+Mono:wght@300&display=swap');

      * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
      }

      :root {
        --bg: #0f110f;
        --text: #d1d5d1;
        --accent: #6b7a6b;
        --border: rgba(209, 213, 209, 0.15);
        --mono: 'JetBrains Mono', monospace;
        --sans: 'Inter', sans-serif;
      }

      .status-bar {
        position: fixed;
        top: 40px;
        left: 40px;
        right: 40px;
        display: flex;
        justify-content: space-between;
        align-items: center;
        z-index: 100;
        font-family: var(--mono);
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.2em;
        color: var(--accent);
      }

      .scroll-indicator {
        position: fixed;
        bottom: 40px;
        left: 50%;
        transform: translateX(-50%);
        font-family: var(--mono);
        font-size: 10px;
        letter-spacing: 0.3em;
        opacity: 0.5;
        z-index: 100;
      }

      section {
        min-height: 100vh;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 100px 20px;
        position: relative;
      }

      .hero {
        background: linear-gradient(to bottom, rgba(15, 17, 15, 0.4), var(--bg)),
                    url('https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&q=80&w=2000') no-repeat center center;
        background-size: cover;
        filter: grayscale(0.5);
      }

      .hero-title {
        font-weight: 200;
        font-size: 14px;
        letter-spacing: 1.2em;
        text-transform: lowercase;
        margin-bottom: 40px;
        animation: fadeIn 3s ease;
      }

      @keyframes fadeIn {
        from { opacity: 0; letter-spacing: 2em; }
        to { opacity: 1; letter-spacing: 1.2em; }
      }

      .content-block {
        max-width: 460px;
        text-align: center;
        margin-bottom: 60px;
        opacity: 0;
        transform: translateY(20px);
        transition: all 1s ease-out;
      }

      .content-block.visible {
        opacity: 1;
        transform: translateY(0);
      }

      .label {
        font-family: var(--mono);
        font-size: 11px;
        text-transform: lowercase;
        color: var(--accent);
        margin-bottom: 24px;
        display: block;
      }

      .narrative-text {
        font-size: 15px;
        font-weight: 300;
        color: var(--text);
        opacity: 0.8;
      }

      .viz-container {
        width: 100%;
        max-width: 1000px;
        height: 400px;
        margin: 60px 0;
        border-top: 0.5px solid var(--border);
        border-bottom: 0.5px solid var(--border);
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;
      }

      .split-frame {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 2px;
        width: 100%;
        max-width: 900px;
        margin: 40px 0;
      }

      .frame {
        height: 450px;
        background-size: cover;
        background-position: center;
        filter: contrast(0.9) brightness(0.8);
        position: relative;
      }

      .frame::after {
        content: attr(data-label);
        position: absolute;
        bottom: 20px;
        left: 20px;
        font-family: var(--mono);
        font-size: 9px;
        color: white;
        letter-spacing: 0.1em;
        background: rgba(0,0,0,0.3);
        padding: 4px 8px;
      }

      .topography-svg {
        width: 100%;
        height: 100%;
        stroke: var(--text);
        stroke-width: 0.5;
        fill: none;
        opacity: 0.3;
      }

      .graph-line {
        stroke-dasharray: 1000;
        stroke-dashoffset: 1000;
        animation: draw 5s forwards linear;
      }

      @keyframes draw {
        to { stroke-dashoffset: 0; }
      }

      .v-line {
        width: 1px;
        height: 100px;
        background: var(--border);
        margin: 40px auto;
      }

      .metadata {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 40px;
        margin-top: 40px;
        width: 100%;
        max-width: 600px;
      }

      .meta-item {
        text-align: left;
      }

      .meta-val {
        display: block;
        font-family: var(--mono);
        font-size: 14px;
        margin-bottom: 4px;
      }

      .meta-lbl {
        font-size: 9px;
        text-transform: uppercase;
        letter-spacing: 0.1em;
        color: var(--accent);
      }

      .story-footer {
        padding: 100px 40px;
        border-top: 0.5px solid var(--border);
        display: flex;
        justify-content: space-between;
        font-family: var(--mono);
        font-size: 9px;
        color: var(--accent);
      }
    `;
    document.head.appendChild(style);

    const observerOptions = {
      threshold: 0.1
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
        }
      });
    }, observerOptions);

    document.querySelectorAll('.scroll-reveal').forEach(el => {
      observer.observe(el);
    });

    const handleScroll = () => {
      const scrolled = window.pageYOffset;
      const topography = document.querySelector('.topography-svg');
      if (topography) {
        topography.style.transform = `translateY(${scrolled * 0.05}px)`;
      }
      const hero = document.querySelector('.hero');
      if (hero) {
        const scrollPercent = window.scrollY / window.innerHeight;
        if (scrollPercent < 1) {
          hero.style.filter = `grayscale(0.5) blur(${scrollPercent * 20}px)`;
        }
      }
    };

    window.addEventListener('scroll', handleScroll);

    return () => {
      document.head.removeChild(style);
      observer.disconnect();
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div style={{ backgroundColor: '#0f110f', color: '#d1d5d1', fontFamily: 'Inter, sans-serif', lineHeight: 1.6, overflowX: 'hidden', WebkitFontSmoothing: 'antialiased' }}>
      <StatusBar />
      <ScrollIndicator />
      <HeroSection />
      <ObservationSection />
      <TopographySection />
      <HumanCostSection />
      <Footer />
    </div>
  );
};

const App = () => {
  return (
    <Router basename="/">
      <Routes>
        <Route path="/" element={<MainPage />} />
      </Routes>
    </Router>
  );
};

export default App;