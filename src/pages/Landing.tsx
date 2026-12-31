import { useRef, useState, type PointerEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react';
import { Footer } from '../components/Footer';
import { Reveal } from '../components/Reveal';
import { QUESTIONS, SKILLS, TOPICS } from '../shared/content';

interface StarNode {
  id: string;
  label: string;
  x: number;
  y: number;
  depth: number;
  tone: 'amber' | 'coral' | 'mint' | 'violet' | 'plain';
}

// Nodes sit near the left and right edges so the headline stays clear.
const STAR_NODES: StarNode[] = [
  { id: 'frac', label: 'Fractions', x: 7, y: 28, depth: 34, tone: 'mint' },
  { id: 'int', label: 'Integers', x: 11, y: 76, depth: 22, tone: 'plain' },
  { id: 'expr', label: 'Expressions', x: 24, y: 15, depth: 42, tone: 'violet' },
  { id: 'lin', label: 'Linear equations', x: 5, y: 53, depth: 18, tone: 'plain' },
  { id: 'fac', label: 'Factoring', x: 72, y: 17, depth: 46, tone: 'amber' },
  { id: 'quad', label: 'Quadratic equations', x: 81, y: 62, depth: 26, tone: 'coral' },
  { id: 'pct', label: 'Percentages', x: 88, y: 34, depth: 38, tone: 'mint' },
  { id: 'sys', label: 'Systems', x: 70, y: 86, depth: 14, tone: 'plain' },
];

const STAR_LINKS: Array<[string, string]> = [
  ['frac', 'expr'],
  ['int', 'lin'],
  ['expr', 'fac'],
  ['lin', 'fac'],
  ['fac', 'quad'],
  ['frac', 'pct'],
  ['lin', 'sys'],
  ['fac', 'sys'],
];

const HEADLINE_LINE_1 = ['Find', 'what', 'is', 'blocking', 'you.'];
const HEADLINE_LINE_2 = ['Get', 'a', 'plan.'];

function Star({
  node,
  px,
  py,
}: {
  node: StarNode;
  px: MotionValue<number>;
  py: MotionValue<number>;
}) {
  const x = useTransform(px, (value) => value * node.depth);
  const y = useTransform(py, (value) => value * node.depth);
  return (
    <motion.div
      className={`star star-${node.tone}`}
      style={{ left: `${node.x}%`, top: `${node.y}%`, x, y }}
      animate={{ y: [0, -10, 0] }}
      transition={{ duration: 5 + node.depth / 12, repeat: Infinity, ease: 'easeInOut' }}
    >
      <span className="star-dot" />
      <span className="star-label">{node.label}</span>
    </motion.div>
  );
}

function Constellation({ px, py }: { px: MotionValue<number>; py: MotionValue<number> }) {
  return (
    <div className="constellation" aria-hidden="true">
      <svg className="constellation-lines" viewBox="0 0 100 100" preserveAspectRatio="none">
        {STAR_LINKS.map(([from, to]) => {
          const a = STAR_NODES.find((node) => node.id === from);
          const b = STAR_NODES.find((node) => node.id === to);
          if (!a || !b) return null;
          const midX = (a.x + b.x) / 2;
          const midY = (a.y + b.y) / 2 - 6;
          return (
            <motion.path
              key={`${from}-${to}`}
              d={`M ${a.x} ${a.y} Q ${midX} ${midY} ${b.x} ${b.y}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="0.22"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 0.55 }}
              transition={{ duration: 1.6, delay: 0.9, ease: 'easeInOut' }}
            />
          );
        })}
      </svg>
      {STAR_NODES.map((node) => (
        <Star key={node.id} node={node} px={px} py={py} />
      ))}
    </div>
  );
}

/** Landing page: hero, problem, method, steps, topics, and call to action. */
export function Landing() {
  const heroRef = useRef<HTMLElement>(null);
  const [showDemo, setShowDemo] = useState(false);
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const px = useSpring(pointerX, { stiffness: 60, damping: 18, mass: 0.6 });
  const py = useSpring(pointerY, { stiffness: 60, damping: 18, mass: 0.6 });

  const { scrollYProgress } = useScroll({ target: heroRef, offset: ['start start', 'end start'] });
  const textY = useTransform(scrollYProgress, [0, 1], [0, -90]);
  const textOpacity = useTransform(scrollYProgress, [0, 0.75], [1, 0]);
  const orbsY = useTransform(scrollYProgress, [0, 1], [0, 180]);
  const gridY = useTransform(scrollYProgress, [0, 1], [0, 120]);

  const handlePointer = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    pointerY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
  };

  const skillCount = Object.keys(SKILLS).length;

  return (
    <div className="landing">
      <section
        ref={heroRef}
        className="hero"
        onPointerMove={handlePointer}
        onPointerLeave={() => {
          pointerX.set(0);
          pointerY.set(0);
        }}
      >
        <motion.div className="hero-grid" style={{ y: gridY }} aria-hidden="true" />
        <motion.div className="orb orb-amber" style={{ y: orbsY }} aria-hidden="true" />
        <motion.div className="orb orb-coral" style={{ y: orbsY }} aria-hidden="true" />
        <motion.div className="orb orb-mint" style={{ y: orbsY }} aria-hidden="true" />

        <Constellation px={px} py={py} />

        <motion.div className="container hero-inner" style={{ y: textY, opacity: textOpacity }}>
          <motion.div
            className="eyebrow glass"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.7 }}
          >
            <span className="pulse-dot" />
            Free · No sign-up · About 2 minutes
          </motion.div>

          <h1 className="hero-title">
            <span className="hero-line">
              {HEADLINE_LINE_1.map((word, index) => (
                <motion.span
                  key={word}
                  className="word"
                  initial={{ opacity: 0, y: 46, rotate: 3 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.25 + index * 0.09, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              ))}
            </span>
            <span className="hero-line hero-line-accent">
              {HEADLINE_LINE_2.map((word, index) => (
                <motion.span
                  key={word}
                  className="word italic"
                  initial={{ opacity: 0, y: 46, rotate: 3 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  transition={{ delay: 0.5 + index * 0.09, duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                >
                  {word}
                </motion.span>
              ))}
            </span>
          </h1>

          <motion.p
            className="hero-sub"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.85, duration: 0.8 }}
          >
            A bad grade shows what went wrong. It does not show why. Rootcause finds the one
            earlier skill that is missing and blocks everything above it.
          </motion.p>

          <motion.div
            className="hero-actions"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.0, duration: 0.8 }}
          >
            <Link to="/diagnostic" className="btn btn-primary btn-large">
              Run a diagnostic
              <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
            <a href="#how" className="btn btn-ghost btn-large">
              See how it works
            </a>
            <button type="button" className="btn btn-ghost btn-large" onClick={() => setShowDemo(true)}>
              Quick demo
            </button>
          </motion.div>

          <motion.div
            className="hero-meta"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.9 }}
          >
            <span>No sign-up</span>
            <span className="dot-sep">·</span>
            <span>About 2 minutes</span>
            <span className="dot-sep">·</span>
            <span>{skillCount} skills mapped</span>
          </motion.div>
        </motion.div>

        <motion.a
          href="#problem"
          className="scroll-cue"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.6, duration: 0.8 }}
          aria-label="Scroll to the problem section"
        >
          <span className="scroll-cue-line" />
          <span>scroll</span>
        </motion.a>
      </section>

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((copy) => (
            <div className="marquee-group" key={copy}>
              {[
                'Fractions',
                'Percentages',
                'Cell structure',
                'Human body systems',
                'Motion and speed',
                'Forces',
                'States of matter',
                'Chemical reactions',
                'Reading inference',
                'Algorithms',
                'Variables',
              ].map((item) => (
                <span key={`${copy}-${item}`} className="marquee-item">
                  {item}
                  <span className="marquee-dot" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      <section id="problem" className="section problem">
        <div className="container">
          <Reveal>
            <p className="section-kicker">The problem</p>
            <h2 className="section-title">
              A grade tells you <em>what</em> went wrong.
              <br />
              It never tells you <em>why.</em>
            </h2>
          </Reveal>
          <div className="problem-grid">
            <Reveal className="problem-quote glass" delay={0.05}>
              <p className="quote-mark" aria-hidden="true">“</p>
              <blockquote>
                When a student fails a hard topic, the class moves on. Nobody checks whether an
                earlier, simpler skill broke first.
              </blockquote>
              <p className="quote-foot">The reason a study plan starts in the wrong place</p>
            </Reveal>
            <div className="problem-points">
              {[
                {
                  n: '01',
                  title: 'Memorising is not understanding',
                  body: 'Students often memorise steps without knowing why. A small gap early on makes the whole topic fall apart.',
                },
                {
                  n: '02',
                  title: 'Old gaps stay hidden',
                  body: 'Skills build on each other. One weak skill from last year can block three new topics this year.',
                },
                {
                  n: '03',
                  title: 'Practice starts in the wrong place',
                  body: 'Worksheets repeat the whole chapter. The student needs the one earlier skill that fixes the chain.',
                },
              ].map((point, index) => (
                <Reveal key={point.n} className="problem-point glass" delay={0.08 * index}>
                  <span className="point-num">{point.n}</span>
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.body}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="section how">
        <div className="container">
          <Reveal>
            <p className="section-kicker">How it works</p>
            <h2 className="section-title">
              Three steps to find what is
              <br />
              <em>blocking you.</em>
            </h2>
          </Reveal>
          <div className="steps">
            {[
              {
                step: '01',
                title: 'Pick a topic that feels hard',
                body: 'Choose from percentages to algebra. Rootcause checks that topic and every simpler skill it needs.',
                tag: 'Topic',
              },
              {
                step: '02',
                title: 'Answer a short quiz',
                body: 'A short set of questions checks the topic and the earlier skills it depends on. Your answers are scored privately, so correct answers are not exposed while you take the diagnostic.',
                tag: 'Diagnose',
              },
              {
                step: '03',
                title: 'Get your first missing skill and a plan',
                body: 'See your skill map, the earliest gap that blocks the topic, and a step-by-step plan that starts there.',
                tag: 'Unlock',
              },
            ].map((item, index) => (
              <Reveal key={item.step} className="step-card glass" delay={index * 0.1}>
                <div className="step-top">
                  <span className="step-num">{item.step}</span>
                  <span className="step-tag">{item.tag}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <span className="step-glow" aria-hidden="true" />
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section id="method" className="section method">
        <div className="container">
          <Reveal>
            <p className="section-kicker">Inside the method</p>
            <h2 className="section-title">
              Built to be used,
              <br />
              not just <em>shown.</em>
            </h2>
          </Reveal>
          <div className="bento">
            <Reveal className="bento-card bento-map glass" delay={0.02}>
              <h3>A real skill map</h3>
              <p>
                {skillCount} skills across mathematics, biology, physics, chemistry, English, and computer science.
                The map shows what you answered correctly, where a possible gap appeared, and what may be blocked.
              </p>
              <div className="mini-map" aria-hidden="true">
                {[
                  { label: 'Fractions', tone: 'mint' },
                  { label: 'Ratios', tone: 'plain' },
                  { label: 'Percents', tone: 'coral' },
                ].map((chip, index) => (
                  <div className="mini-map-row" key={chip.label}>
                    <span className={`mini-chip mini-${chip.tone}`}>{chip.label}</span>
                    {index < 2 && <span className="mini-link" />}
                  </div>
                ))}
              </div>
            </Reveal>

            <Reveal className="bento-card glass" delay={0.06}>
              <h3>Finding the first missing skill</h3>
              <p>
                The app finds every gap, then picks the earliest one. The plan follows the order of
                skills, so each fix unlocks the next step.
              </p>
              <div className="bento-badge">Pure TypeScript · tested</div>
            </Reveal>

            <Reveal className="bento-card glass" delay={0.1}>
              <h3>Hints, with or without AI</h3>
              <p>
                Built-in hints work right away. Add an AI key and the hints get rewritten in a
                friendlier voice, with automatic fallback.
              </p>
              <div className="bento-badge">AI is optional</div>
            </Reveal>

            <Reveal className="bento-card glass" delay={0.14}>
              <h3>Shareable results</h3>
              <p>
                Results are saved online. Send the link to a teacher, a tutor, or yourself. Only
                the topic, scores, and plan are stored.
              </p>
              <div className="bento-badge badge-mint">Neon-backed</div>
            </Reveal>

            <Reveal className="bento-card bento-wide glass" delay={0.18}>
              <div>
                <h3>Safe by default</h3>
                <p>
                  Rate limits, strict security headers, and input checks. Answers are checked on
                  the server, not in the browser. Error messages never show private details.
                </p>
              </div>
              <div className="shield" aria-hidden="true">
                <svg viewBox="0 0 64 64" fill="none">
                  <path d="M32 6 L54 14 V30 C54 44 44 54 32 58 C20 54 10 44 10 30 V14 Z" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" />
                  <path d="M22 32 L29 39 L43 25" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <section id="topics" className="section topics">
        <div className="container">
          <Reveal>
            <p className="section-kicker">Topics</p>
            <h2 className="section-title">
              Start where it <em>feels hard.</em>
            </h2>
          </Reveal>
          <div className="topic-list">
            {TOPICS.map((topic, index) => (
              <Reveal key={topic.id} delay={index * 0.05}>
                <Link to={`/diagnostic?topic=${topic.id}`} className="topic-row">
                  <span className="topic-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="topic-main">
                    <span className="topic-name">{topic.name}</span>
                    <span className="topic-blurb">{topic.blurb}</span>
                  </span>
                  <span className="topic-tags">
                    <span className="tag">{topic.subject}</span>
                    <span className="tag">Grade {topic.grade}</span>
                  </span>
                  <span className="topic-arrow" aria-hidden="true">→</span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="container">
          <Reveal className="cta-card glass">
            <div className="cta-orb" aria-hidden="true" />
            <p className="section-kicker">Ready when you are</p>
            <h2 className="cta-title">
              Stop guessing where <em>to start.</em>
            </h2>
            <p className="cta-sub">
              One short quiz. One clear first missing skill. One plan in the right order.
            </p>
            <Link to="/diagnostic" className="btn btn-primary btn-large">
              Find my gap
              <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
          </Reveal>
        </div>
      </section>

      <Footer />

      {showDemo && (
        <div className="demo-overlay" role="dialog" aria-modal="true" aria-labelledby="demo-title" onClick={() => setShowDemo(false)}>
          <div className="demo-card glass" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="demo-close" onClick={() => setShowDemo(false)} aria-label="Close demo">✕</button>
            <p className="section-kicker">Quick demo</p>
            <h2 id="demo-title" className="demo-title">How Rootcause finds your first missing skill</h2>
            <div className="demo-steps">
              <div className="demo-step">
                <span className="demo-num">1</span>
                <p>You pick a hard topic, like quadratics.</p>
              </div>
              <div className="demo-step">
                <span className="demo-num">2</span>
                <p>You answer 5 to 9 short questions.</p>
              </div>
              <div className="demo-step">
                <span className="demo-num">3</span>
                <p>Rootcause finds the first missing skill that blocks the topic.</p>
              </div>
              <div className="demo-step">
                <span className="demo-num">4</span>
                <p>You get a step-by-step plan that starts there.</p>
              </div>
            </div>
            <p className="demo-example">
              <strong>Example:</strong> You miss quadratics. Rootcause finds you also miss factoring.
              So the plan starts with factoring, not quadratics.
            </p>
            <div className="demo-actions">
              <Link to="/diagnostic" className="btn btn-primary" onClick={() => setShowDemo(false)}>
                Try it now <span className="btn-arrow" aria-hidden="true">→</span>
              </Link>
              <button type="button" className="btn btn-ghost" onClick={() => setShowDemo(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}