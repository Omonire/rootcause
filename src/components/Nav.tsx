import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Logo } from './Logo';

/** Floating glass navigation shared by every page. */
export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /** Navigate home, then scroll to the section id. */
  const goToSection = (id: string) => (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    if (location.pathname !== '/') {
      navigate('/');
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }), 420);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className={`nav-wrap ${scrolled ? 'is-scrolled' : ''}`}>
      <nav className="nav glass" aria-label="Main navigation">
        <Link to="/" className="nav-brand" aria-label="Rootcause home">
          <Logo size={26} />
          <span>rootcause</span>
        </Link>
        <div className="nav-links">
          <a href="#method" onClick={goToSection('method')}>How it works</a>
          <a href="#how" onClick={goToSection('how')}>Steps</a>
          <a href="#topics" onClick={goToSection('topics')}>Try it</a>
        </div>
        <Link to="/diagnostic" className="btn btn-small btn-primary nav-cta">
          Find your gap
        </Link>
      </nav>
    </header>
  );
}