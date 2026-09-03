import React, { useState, useRef, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate, useLocation, Link } from 'react-router-dom';

const timelineData = [
  { id: 1, title: ['Judith', 'Bridge'], year: '1172', height: 220, width: 130, lineHeight: 60, img: 'https://images.unsplash.com/photo-1596853696781-a6ceea70c174?auto=format&fit=crop&q=80&w=400' },
  { id: 2, title: ['Old Town', 'Hall'], year: '1338', height: 290, width: 145, lineHeight: 110, img: 'https://images.unsplash.com/photo-1616805166299-b1480f845778?auto=format&fit=crop&q=80&w=400' },
  { id: 3, title: ['Wenceslas', 'Square'], year: '1348', height: 340, width: 160, lineHeight: 45, img: 'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&q=80&w=400' },
  { id: 4, title: ['Charles', 'Bridge'], year: '1357', height: 260, width: 135, lineHeight: 85, img: 'https://images.unsplash.com/photo-1549896008-8e658e4693b3?auto=format&fit=crop&q=80&w=400' },
  { id: 5, title: ['Prašná', 'brána'], year: '1475', height: 310, width: 140, lineHeight: 55, img: 'https://images.unsplash.com/photo-1601004186536-84803bba30a2?auto=format&fit=crop&q=80&w=400' },
  { id: 6, title: ['Prague', 'Castle'], year: '1541', height: 240, width: 170, lineHeight: 130, img: 'https://images.unsplash.com/photo-1597816738927-142277d07936?auto=format&fit=crop&q=80&w=400' },
  { id: 7, title: ['The', 'Clementinum'], year: '1653', height: 270, width: 145, lineHeight: 75, img: 'https://images.unsplash.com/photo-1623944621008-0eeaaee3ea95?auto=format&fit=crop&q=80&w=400' },
  { id: 8, title: ['National', 'Museum'], year: '1890', height: 290, width: 155, lineHeight: 60, img: 'https://images.unsplash.com/photo-1596853761271-6c2e36122d1a?auto=format&fit=crop&q=80&w=400', last: true, pr: true }
];

const TextureOverlay = () => (
  <div style={{
    position: 'fixed',
    top: 0,
    left: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: 50,
    backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='0.04'/%3E%3C/svg%3E")`
  }} />
);

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const isTimeline = location.pathname === '/' || location.pathname === '/timeline';

  useEffect(() => {
    const handleClick = (e) => {
      if (!e.target.closest('.profile-wrap')) {
        setProfileOpen(false);
      }
    };
    if (profileOpen) {
      document.addEventListener('click', handleClick);
      return () => document.removeEventListener('click', handleClick);
    }
  }, [profileOpen]);

  return (
    <>
      <header className="w-full px-8 py-6 flex justify-between items-center z-40 shrink-0 relative bg-[#FDFBF7]/80 backdrop-blur-md border-b border-[#2F2E2A]/5">
        <button
          onClick={() => setMenuOpen(true)}
          className="w-12 h-12 flex flex-col justify-center items-center gap-1.5 hover:bg-[#2F2E2A]/5 rounded-full transition-colors group"
        >
          <div className="w-5 h-[1.5px] bg-[#2F2E2A] group-hover:scale-x-110 transition-transform origin-left" />
          <div className="w-5 h-[1.5px] bg-[#2F2E2A] transition-transform" />
          <div className="w-5 h-[1.5px] bg-[#2F2E2A] group-hover:scale-x-110 transition-transform origin-right" />
        </button>

        <div className="flex items-center bg-[#E7E5DD]/60 rounded-full p-1 border border-[#2F2E2A]/10 shadow-inner">
          <button
            onClick={() => navigate('/timeline')}
            className={`px-8 py-2.5 rounded-full text-[11px] font-bold tracking-[0.2em] uppercase transition-all ${isTimeline ? 'bg-[#2F2E2A] text-[#FDFBF7] shadow-md' : 'text-[#2F2E2A]/50 hover:text-[#2F2E2A]'}`}
          >
            Timeline
          </button>
          <button
            onClick={() => navigate('/list')}
            className={`px-8 py-2.5 rounded-full text-[11px] font-bold tracking-[0.2em] uppercase transition-all ${!isTimeline ? 'bg-[#2F2E2A] text-[#FDFBF7] shadow-md' : 'text-[#2F2E2A]/50 hover:text-[#2F2E2A]'}`}
          >
            List
          </button>
        </div>

        <div className="profile-wrap relative">
          <button
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-11 h-11 rounded-full border-[1.5px] border-[#2F2E2A] flex items-center justify-center text-xs font-bold tracking-widest hover:bg-[#2F2E2A] hover:text-[#FDFBF7] transition-all"
          >
            NK
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-12 bg-[#FDFBF7] border border-[#2F2E2A]/10 shadow-lg rounded-xl p-4 w-48 z-[60]">
              <div className="text-[11px] font-bold tracking-wider text-[#2F2E2A] mb-2 uppercase">Profile</div>
              <div className="text-[11px] text-[#2F2E2A]/70">Nadia Kowalski</div>
              <div className="text-[11px] text-[#2F2E2A]/50 mt-1">nadia@archives.com</div>
              <hr className="my-3 border-[#2F2E2A]/10" />
              <button
                onClick={() => setProfileOpen(false)}
                className="text-[11px] text-[#2F2E2A]/70 hover:text-[#E07D53] transition-colors"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] flex">
          <div className="w-80 h-full bg-[#FDFBF7] border-r border-[#2F2E2A]/10 shadow-2xl p-8 flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <h2 className="text-[11px] font-bold tracking-[0.2em] uppercase text-[#2F2E2A]">Menu</h2>
              <button
                onClick={() => setMenuOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#2F2E2A]/5 text-[#2F2E2A] text-xs font-bold"
              >
                ✕
              </button>
            </div>
            <nav className="flex flex-col gap-4">
              <Link to="/timeline" onClick={() => setMenuOpen(false)} className="text-sm text-[#2F2E2A] hover:text-[#E07D53] transition-colors font-bold">Timeline</Link>
              <Link to="/list" onClick={() => setMenuOpen(false)} className="text-sm text-[#2F2E2A] hover:text-[#E07D53] transition-colors font-bold">List View</Link>
              <Link to="/about" onClick={() => setMenuOpen(false)} className="text-sm text-[#2F2E2A] hover:text-[#E07D53] transition-colors font-bold">About</Link>
            </nav>
          </div>
          <div className="flex-1 bg-[#2F2E2A]/20 backdrop-blur-sm" onClick={() => setMenuOpen(false)} />
        </div>
      )}
    </>
  );
};

const TimelineItem = ({ item }) => (
  <div className={`flex flex-col items-center group relative shrink-0 ${item.pr ? 'pr-12' : ''}`} style={{ width: item.width }}>
    <div className="flex flex-col items-center w-full relative z-20">
      <div className="w-full bg-[#E07D53] mb-5 overflow-hidden relative shadow-sm border border-[#2F2E2A]/10" style={{ height: item.height }}>
        <div className="absolute inset-0 bg-[#E07D53] mix-blend-color z-10 pointer-events-none" />
        <img
          src={item.img}
          alt={item.title.join(' ')}
          className="w-full h-full object-cover grayscale contrast-[1.2] brightness-90 group-hover:scale-110 transition-transform duration-700"
          draggable={false}
        />
      </div>
      <h3 className="text-center text-[14px] leading-[1.2] mb-3 text-[#2F2E2A] font-bold tracking-tight">
        {item.title[0]}<br/>{item.title[1]}
      </h3>
      <div className="bg-[#2F2E2A] text-[#FDFBF7] px-3.5 py-1 rounded-full text-[11px] tracking-wider z-10 relative shadow-md group-hover:bg-[#E07D53] transition-colors duration-300">
        {item.year}
      </div>
    </div>
    <div className="w-[1.5px] bg-[#2F2E2A] -mt-[12px] z-0 transition-colors duration-300 group-hover:bg-[#E07D53]" style={{ height: item.lineHeight }} />
    <div className={`w-[9px] h-[9px] rounded-full bg-[#2F2E2A] absolute -bottom-[4px] transition-all duration-300 group-hover:scale-[1.7] group-hover:bg-[#E07D53] z-20 shadow-sm border border-[#FDFBF7] ${item.last ? 'left-[50%] -translate-x-[50%]' : ''}`} />
  </div>
);

const GapDot = ({ widthClass }) => (
  <div className={`${widthClass} relative flex justify-center h-full`}>
    <div className="w-1.5 h-1.5 rounded-full bg-[#2F2E2A]/40 absolute -bottom-[3px]" />
  </div>
);

const TimelinePage = () => {
  const sliderRef = useRef(null);
  const [isDown, setIsDown] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const handleMouseDown = (e) => {
    setIsDown(true);
    setStartX(e.pageX - sliderRef.current.offsetLeft);
    setScrollLeft(sliderRef.current.scrollLeft);
  };

  const handleMouseLeave = () => {
    setIsDown(false);
  };

  const handleMouseUp = () => {
    setIsDown(false);
  };

  const handleMouseMove = (e) => {
    if (!isDown) return;
    e.preventDefault();
    const x = e.pageX - sliderRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    sliderRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleWheel = (e) => {
    e.preventDefault();
    sliderRef.current.scrollLeft += e.deltaY;
  };

  const handleTouchStart = (e) => {
    setIsDown(true);
    setStartX(e.touches[0].pageX - sliderRef.current.offsetLeft);
    setScrollLeft(sliderRef.current.scrollLeft);
  };

  const handleTouchMove = (e) => {
    if (!isDown) return;
    const x = e.touches[0].pageX - sliderRef.current.offsetLeft;
    const walk = (x - startX) * 2;
    sliderRef.current.scrollLeft = scrollLeft - walk;
  };

  const handleTouchEnd = () => {
    setIsDown(false);
  };

  return (
    <main
      ref={sliderRef}
      onMouseDown={handleMouseDown}
      onMouseLeave={handleMouseLeave}
      onMouseUp={handleMouseUp}
      onMouseMove={handleMouseMove}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className="flex-1 w-full relative overflow-x-auto overflow-y-hidden no-scrollbar drag-scroll"
    >
      <div className="absolute top-32 left-12 z-0 pointer-events-none select-none">
        <h1 className="text-7xl font-mono font-bold text-[#2F2E2A]/[0.03] tracking-tighter leading-none">
          HISTORICAL<br/>ARCHIVES
        </h1>
      </div>

      <div className="h-full min-w-max px-32 relative flex items-end">
        <div className="absolute bottom-[40px] left-0 right-0 h-[1.5px] bg-[#2F2E2A]/20 z-0" />

        <div className="flex items-end relative z-10 pb-[40px]">
          <GapDot widthClass="w-12" />
          <TimelineItem item={timelineData[0]} />

          <GapDot widthClass="w-24" />
          <TimelineItem item={timelineData[1]} />

          <GapDot widthClass="w-16" />
          <TimelineItem item={timelineData[2]} />

          <GapDot widthClass="w-20" />
          <TimelineItem item={timelineData[3]} />

          <GapDot widthClass="w-16" />
          <TimelineItem item={timelineData[4]} />

          <GapDot widthClass="w-24" />
          <TimelineItem item={timelineData[5]} />

          <GapDot widthClass="w-16" />
          <TimelineItem item={timelineData[6]} />

          <GapDot widthClass="w-20" />
          <TimelineItem item={timelineData[7]} />

          <div className="w-32 relative h-full" />
        </div>
      </div>
    </main>
  );
};

const ListPage = () => (
  <main className="flex-1 w-full relative overflow-y-auto overflow-x-hidden no-scrollbar">
    <div className="absolute top-32 left-12 z-0 pointer-events-none select-none">
      <h1 className="text-7xl font-mono font-bold text-[#2F2E2A]/[0.03] tracking-tighter leading-none">
        HISTORICAL<br/>ARCHIVES
      </h1>
    </div>
    <div className="px-8 py-12 max-w-4xl mx-auto relative z-10">
      <div className="flex flex-col gap-6">
        {timelineData.map((item) => (
          <div key={item.id} className="flex gap-6 items-start group bg-[#2F2E2A]/[0.02] hover:bg-[#2F2E2A]/[0.04] rounded-lg p-4 transition-colors">
            <div className="w-24 shrink-0 text-right pt-1">
              <div className="bg-[#2F2E2A] text-[#FDFBF7] px-3 py-1 rounded-full text-[11px] tracking-wider inline-block shadow-md group-hover:bg-[#E07D53] transition-colors duration-300">
                {item.year}
              </div>
            </div>
            <div className="w-[1.5px] bg-[#2F2E2A]/20 self-stretch relative">
              <div className="w-[9px] h-[9px] rounded-full bg-[#2F2E2A] absolute top-2 -left-[3.75px] shadow-sm border border-[#FDFBF7]" />
            </div>
            <div className="flex-1 flex gap-4">
              <div className="w-24 h-32 bg-[#E07D53] overflow-hidden relative shadow-sm border border-[#2F2E2A]/10 shrink-0">
                <div className="absolute inset-0 bg-[#E07D53] mix-blend-color z-10 pointer-events-none" />
                <img src={item.img} alt={item.title.join(' ')} className="w-full h-full object-cover grayscale contrast-[1.2] brightness-90" draggable={false} />
              </div>
              <div className="flex-1">
                <h3 className="text-[14px] leading-tight mb-1 text-[#2F2E2A] font-bold tracking-tight">
                  {item.title.join(' ')}
                </h3>
                <p className="text-[11px] text-[#2F2E2A]/50 leading-relaxed">
                  Historical architectural landmark dating back to {item.year}. Preserved in the Prague archives.
                </p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  </main>
);

const AboutPage = () => (
  <main className="flex-1 w-full relative overflow-y-auto overflow-x-hidden no-scrollbar">
    <div className="absolute top-32 left-12 z-0 pointer-events-none select-none">
      <h1 className="text-7xl font-mono font-bold text-[#2F2E2A]/[0.03] tracking-tighter leading-none">
        HISTORICAL<br/>ARCHIVES
      </h1>
    </div>
    <div className="px-8 py-12 max-w-2xl mx-auto relative z-10">
      <h2 className="text-[14px] font-bold tracking-tight text-[#2F2E2A] mb-4">About the Archives</h2>
      <p className="text-[11px] text-[#2F2E2A]/70 leading-relaxed mb-4">
        The Historical Architectural Timeline documents the rich architectural heritage of Prague.
        From medieval bridges to baroque libraries, this collection traces the evolution of the city's skyline.
      </p>
      <p className="text-[11px] text-[#2F2E2A]/70 leading-relaxed">
        Curated by Nadia Kowalski. All images sourced from historical archives.
      </p>
    </div>
  </main>
);

const Layout = ({ children }) => (
  <>
    <Header />
    {children}
  </>
);

const App = () => {
  useEffect(() => {
    const link = document.createElement('link');
    link.href = 'https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&display=swap';
    link.rel = 'stylesheet';
    document.head.appendChild(link);

    const style = document.createElement('style');
    style.textContent = `
      .no-scrollbar::-webkit-scrollbar { display: none; }
      .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      .drag-scroll { cursor: grab; }
      .drag-scroll:active { cursor: grabbing; }
      .font-mono { font-family: 'Courier Prime', monospace !important; }
    `;
    document.head.appendChild(style);

    return () => {
      document.head.removeChild(link);
      document.head.removeChild(style);
    };
  }, []);

  return (
    <Router>
      <div className="w-screen h-screen bg-[#FDFBF7] text-[#2F2E2A] font-mono overflow-hidden flex flex-col selection:bg-[#E07D53] selection:text-white relative">
        <TextureOverlay />
        <Routes>
          <Route path="/" element={<Layout><TimelinePage /></Layout>} />
          <Route path="/timeline" element={<Layout><TimelinePage /></Layout>} />
          <Route path="/list" element={<Layout><ListPage /></Layout>} />
          <Route path="/about" element={<Layout><AboutPage /></Layout>} />
        </Routes>
      </div>
    </Router>
  );
};

export default App;