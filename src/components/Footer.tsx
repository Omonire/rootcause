import { Link } from 'react-router-dom';
import { Logo } from './Logo';

export function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            <Logo size={28} />
            <span>rootcause</span>
          </div>
          <p>Find the gap. Unlock the topic.</p>
          <p className="footer-note">Built for ConstructEd 2026 · Understand &amp; Diagnose</p>
        </div>
        <div className="footer-links">
          <Link to="/diagnostic">Run a diagnostic</Link>
          <a href="#how">How it works</a>
          <a href="#topics">Topics</a>
          <a href="https://github.com/Omonire/rootcause" target="_blank" rel="noreferrer">
            GitHub
          </a>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Rootcause</span>
        <span>Diagnosis, not judgement.</span>
      </div>
    </footer>
  );
}
