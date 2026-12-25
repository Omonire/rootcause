import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { Nav } from './components/Nav';
import { Logo } from './components/Logo';
import { Landing } from './pages/Landing';
import { Diagnostic } from './pages/Diagnostic';
import { Result } from './pages/Result';

const BOOT_MS = 1700;

/** Simple 404 page for unknown routes. */
function NotFound() {
  return (
    <div className="page notfound-page">
      <div className="container">
        <div className="state-card glass">
          <p className="state-emoji" aria-hidden="true">404</p>
          <h2>This path is not on the map</h2>
          <p>The page you asked for does not exist. Head back to a known node.</p>
          <div className="state-actions">
            <Link to="/" className="btn btn-primary">Back home</Link>
            <Link to="/diagnostic" className="btn btn-ghost">Run a diagnostic</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

/** First-load screen with a progress bar and an animated mark. */
function BootScreen({ progress }: { progress: number }) {
  return (
    <motion.div
      className="boot"
      initial={{ opacity: 1 }}
      exit={{ y: '-100%' }}
      transition={{ duration: 0.8, ease: [0.76, 0, 0.24, 1] }}
      role="status"
      aria-label="Loading Rootcause"
    >
      <div className="boot-inner">
        <motion.div
          className="boot-logo"
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          <Logo size={64} animated />
        </motion.div>
        <p className="boot-name">rootcause</p>
        <p className="boot-tag">Find the gap. Unlock the topic.</p>
        <div className="boot-bar">
          <div className="boot-bar-fill" style={{ width: `${progress}%` }} />
        </div>
        <p className="boot-count">{Math.round(progress)}%</p>
      </div>
    </motion.div>
  );
}

/** Welcome screen shown once per browser session after the boot screen. */
function WelcomeScreen({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <motion.div
      className="welcome"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.45 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-title"
    >
      <motion.div
        className="welcome-card glass"
        initial={{ y: 30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <p className="eyebrow glass welcome-eyebrow">
          <span className="pulse-dot" /> Welcome to Rootcause
        </p>
        <h1 id="welcome-title" className="welcome-title">
          Most tools tell you what you missed.
          <br />
          <em>We show you where it started.</em>
        </h1>
        <p className="welcome-sub">
          One short diagnostic maps the skills behind a topic and finds the earliest gap that
          blocks it.
        </p>
        <div className="welcome-actions">
          <Link to="/diagnostic" className="btn btn-primary btn-large" onClick={onClose}>
            Find my gap <span className="btn-arrow" aria-hidden="true">→</span>
          </Link>
          <button type="button" className="btn btn-ghost btn-large" onClick={onClose}>
            Explore first
          </button>
        </div>
        <p className="welcome-foot">No sign-up · About 2 minutes · Works on mobile</p>
      </motion.div>
    </motion.div>
  );
}

/** Scroll to top on route change, or to the hash target when present. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) {
      const timer = window.setTimeout(() => {
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, hash]);
  return null;
}

/** Routes wrapped in animated page transitions and a curtain wipe. */
function AnimatedRoutes() {
  const location = useLocation();
  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
        >
          <Routes location={location}>
            <Route path="/" element={<Landing />} />
            <Route path="/diagnostic" element={<Diagnostic />} />
            <Route path="/result" element={<Result />} />
            <Route path="/r/:id" element={<Result />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <motion.div
        key={`wipe-${location.pathname}`}
        className="page-wipe"
        initial={{ scaleY: 1 }}
        animate={{ scaleY: 0 }}
        transition={{ duration: 0.65, ease: [0.76, 0, 0.24, 1] }}
        aria-hidden="true"
      />
    </>
  );
}

/** App shell: boot screen, welcome dialog, navigation, and routed pages. */
export default function App() {
  const [booting, setBooting] = useState(true);
  const [bootProgress, setBootProgress] = useState(0);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const start = performance.now();
    let frame = 0;
    const tick = (time: number) => {
      const elapsed = time - start;
      const next = Math.min(100, (elapsed / BOOT_MS) * 100);
      setBootProgress(next);
      if (next < 100) {
        frame = requestAnimationFrame(tick);
      } else {
        setBooting(false);
        let welcomed = false;
        try {
          welcomed = sessionStorage.getItem('rc_welcomed') === '1';
        } catch {
          welcomed = false;
        }
        if (!welcomed) setShowWelcome(true);
      }
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const closeWelcome = () => {
    try {
      sessionStorage.setItem('rc_welcomed', '1');
    } catch {
      // Ignore storage errors. The dialog still closes for this view.
    }
    setShowWelcome(false);
  };

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollManager />
        <AnimatePresence>
          {!booting && (
            <motion.div key="app" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
              <a href="#main-content" className="skip-link">Skip to content</a>
              <Nav />
              <div id="main-content">
                <AnimatedRoutes />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {booting && <BootScreen key="boot" progress={bootProgress} />}
        </AnimatePresence>
        <AnimatePresence>
          {!booting && showWelcome && <WelcomeScreen key="welcome" onClose={closeWelcome} />}
        </AnimatePresence>
      </BrowserRouter>
    </MotionConfig>
  );
}
