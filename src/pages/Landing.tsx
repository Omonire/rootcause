import { useRef, type PointerEvent } from 'react';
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

const HEADLINE_LINE_1 = ['Find', 'the', 'gap.'];
const HEADLINE_LINE_2 = ['Unlock', 'the', 'topic.'];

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

export function Landing() {
  const heroRef = useRef<HTMLElement>(null);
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
            Built for ConstructEd 2026 · Understand &amp; Diagnose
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
            A wrong answer is a symptom, not the problem. Rootcause traces it back through the
            prerequisite map and shows the one earlier skill that blocks the topic.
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
                'Order of operations',
                'Fractions',
                'Percentages',
                'Expressions',
                'Linear equations',
                'Factoring',
                'Polynomials',
                'Quadratics',
                'Systems',
                'Rational expressions',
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
              A score tells you <em>what</em> went wrong.
              <br />
              It never tells you <em>why.</em>
            </h2>
          </Reveal>
          <div className="problem-grid">
            <Reveal className="problem-quote glass" delay={0.05}>
              <p className="quote-mark" aria-hidden="true">“</p>
              <blockquote>
                When a student fails quadratics, the class moves on to the next chapter. Nobody
                checks whether <span>factoring</span> or <span>negative numbers</span> broke first.
              </blockquote>
              <p className="quote-foot">The reason a study plan starts in the wrong place</p>
            </Reveal>
            <div className="problem-points">
              {[
                {
                  n: '01',
                  title: 'Right answer, wrong reason',
                  body: 'Grades reward accuracy, so students memorise steps and skip the meaning underneath.',
                },
                {
                  n: '02',
                  title: 'Earlier gaps stay hidden',
                  body: 'Prerequisites stack. One weak skill from last year quietly blocks three topics this year.',
                },
                {
                  n: '03',
                  title: 'Practice starts too late',
                  body: 'Worksheets repeat the whole unit. The student needs the one earlier skill that stops the chain.',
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
              Three steps from a wrong answer
              <br />
              to the <em>root cause.</em>
            </h2>
          </Reveal>
          <div className="steps">
            {[
              {
                step: '01',
                title: 'Pick a topic that feels hard',
                body: 'Choose from percentages to rational expressions. Rootcause loads the topic and every skill it depends on.',
                tag: 'Topic',
              },
              {
                step: '02',
                title: 'Answer a short diagnostic',
                body: `About ${QUESTIONS.length <= 14 ? '4 to 9' : '6 to 10'} questions, one per skill in the chain. Answers are scored on the server, so correct answers never reach the browser.`,
                tag: 'Diagnose',
              },
              {
                step: '03',
                title: 'Get the root cause and a plan',
                body: 'See your skill map, the earliest gap that blocks the topic, and an ordered plan that starts exactly there.',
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
              Built like a product,
              <br />
              not a <em>demo.</em>
            </h2>
          </Reveal>
          <div className="bento">
            <Reveal className="bento-card bento-map glass" delay={0.02}>
              <h3>A real prerequisite graph</h3>
              <p>
                {skillCount} skills across grades 4 to 9, connected by what each skill needs first.
                The map shows mastered skills, gaps, and blocked skills at a glance.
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
              <h3>Root-cause tracing</h3>
              <p>
                The engine finds every gap, then walks the chain to pick the earliest one. The plan
                follows prerequisite order, so each fix unlocks the next step.
              </p>
              <div className="bento-badge">Pure TypeScript · tested</div>
            </Reveal>

            <Reveal className="bento-card glass" delay={0.1}>
              <h3>Hints, with or without AI</h3>
              <p>
                Curated hints work out of the box. Add a provider key and the hint layer can
                rewrite each hint in a warmer voice, with automatic fallback.
              </p>
              <div className="bento-badge">AI is optional</div>
            </Reveal>

            <Reveal className="bento-card glass" delay={0.14}>
              <h3>Shareable results</h3>
              <p>
                Results save to Neon Postgres. Send the link to a teacher, a tutor, or your future
                self. Only the topic, scores, and plan are stored.
              </p>
              <div className="bento-badge badge-mint">Neon-backed</div>
            </Reveal>

            <Reveal className="bento-card bento-wide glass" delay={0.18}>
              <div>
                <h3>Secure by default</h3>
                <p>
                  Rate limits, strict security headers, strict input checks, a JSON body size cap,
                  and error messages that never leak stack traces. Answers are scored on the
                  server, not in the browser.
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
              Start where it <em>hurts.</em>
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
              One short diagnostic. One clear root cause. One plan in the right order.
            </p>
            <Link to="/diagnostic" className="btn btn-primary btn-large">
              Find your gap
              <span className="btn-arrow" aria-hidden="true">→</span>
            </Link>
          </Reveal>
        </div>
      </section>

      <Footer />
    </div>
  );
}
