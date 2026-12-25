import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Footer } from '../components/Footer';
import { Reveal } from '../components/Reveal';
import { TOPICS } from '../shared/content';
import { ApiError, evaluateDiagnostic, startDiagnostic, type ClientQuestion } from '../lib/api';
import { getDiagnosticQuestions } from '../shared/engine';

type Phase = 'pick' | 'loading' | 'quiz' | 'analyzing' | 'error';

const ANALYZE_STEPS = ['Reading your answers', 'Tracing prerequisites', 'Choosing the root cause'];

/** Wait at least this long so the analysis screen feels deliberate, not fake-fast. */
const MIN_ANALYZE_MS = 1200;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Diagnostic flow: topic picker, question cards, and the analysis hand-off. */
export function Diagnostic() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const topicParam = searchParams.get('topic');
  const topic = useMemo(() => TOPICS.find((item) => item.id === topicParam) ?? null, [topicParam]);

  const [phase, setPhase] = useState<Phase>(topic ? 'loading' : 'pick');
  const [questions, setQuestions] = useState<ClientQuestion[]>([]);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [error, setError] = useState('');
  const [analyzeStep, setAnalyzeStep] = useState(0);
  const loadToken = useRef(0);

  const loadQuestions = useCallback(async (topicId: string) => {
    const token = ++loadToken.current;
    setPhase('loading');
    setError('');
    setQuestions([]);
    setIndex(0);
    setSelected(null);
    setAnswers({});
    try {
      const data = await startDiagnostic(topicId);
      if (token !== loadToken.current) return;
      setQuestions(data.questions);
      setPhase('quiz');
    } catch (err) {
      if (token !== loadToken.current) return;
      setError(err instanceof ApiError ? err.message : 'We could not load the diagnostic. Please try again.');
      setPhase('error');
    }
  }, []);

  useEffect(() => {
    if (topic) {
      void loadQuestions(topic.id);
    } else {
      loadToken.current += 1;
      setPhase('pick');
    }
  }, [topic, loadQuestions]);

  // Advance the analysis stepper, and clean up on unmount.
  useEffect(() => {
    if (phase !== 'analyzing') {
      setAnalyzeStep(0);
      return;
    }
    const timer = window.setInterval(() => {
      setAnalyzeStep((step) => Math.min(step + 1, ANALYZE_STEPS.length - 1));
    }, 380);
    return () => window.clearInterval(timer);
  }, [phase]);

  const current = questions[index] ?? null;
  const total = questions.length;
  const progress = total === 0 ? 0 : (index / total) * 100;

  const chooseTopic = (topicId: string) => {
    setSearchParams({ topic: topicId });
  };

  const changeTopic = () => {
    setSearchParams({});
  };

  const goNext = async () => {
    if (!current || selected === null || !topic) return;
    const nextAnswers = { ...answers, [current.id]: selected };
    setAnswers(nextAnswers);

    if (index + 1 < total) {
      setIndex(index + 1);
      setSelected(null);
      return;
    }

    // Final question: submit for scoring.
    setPhase('analyzing');
    const payload = questions
      .map((question) => ({ questionId: question.id, selectedIndex: nextAnswers[question.id] }))
      .filter((item): item is { questionId: string; selectedIndex: number } => typeof item.selectedIndex === 'number');

    try {
      const [response] = await Promise.all([evaluateDiagnostic(topic.id, payload), sleep(MIN_ANALYZE_MS)]);
      try {
        sessionStorage.setItem('rc_result', JSON.stringify(response));
      } catch {
        // Private mode can block storage. Routing state still carries the result.
      }
      navigate('/result', { state: response, replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'We could not score your answers. Please try again.');
      setPhase('error');
    }
  };

  const retry = () => {
    if (topic) void loadQuestions(topic.id);
    else setPhase('pick');
  };

  return (
    <div className="page diagnostic-page">
      <div className="container diagnostic-shell">
        <AnimatePresence mode="wait">
          {phase === 'pick' && (
            <motion.div
              key="pick"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -14 }}
              transition={{ duration: 0.4 }}
            >
              <div className="page-head">
                <p className="section-kicker">Step 1 · Pick a topic</p>
                <h1 className="page-title">
                  Where does it stop <em>making sense?</em>
                </h1>
                <p className="page-sub">
                  Pick the topic that feels hard. Rootcause checks that topic and every skill it
                  depends on, then finds the earliest gap in the chain.
                </p>
              </div>

              <div className="pick-grid">
                {TOPICS.map((item, i) => {
                  const skillCount = getDiagnosticQuestions(item.id).length;
                  return (
                    <Reveal key={item.id} delay={i * 0.05}>
                      <button type="button" className="pick-card" onClick={() => chooseTopic(item.id)}>
                        <span className="pick-top">
                          <span className="tag">{item.subject}</span>
                          <span className="pick-grade">Grade {item.grade}</span>
                        </span>
                        <span className="pick-name">{item.name}</span>
                        <span className="pick-blurb">{item.blurb}</span>
                        <span className="pick-foot">
                          <span>{skillCount} questions · {skillCount} skills checked</span>
                          <span className="pick-arrow" aria-hidden="true">→</span>
                        </span>
                      </button>
                    </Reveal>
                  );
                })}
              </div>
            </motion.div>
          )}

          {phase === 'loading' && (
            <motion.div
              key="loading"
              className="quiz-wrap"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              aria-busy="true"
            >
              <div className="shimmer shimmer-title" />
              <div className="shimmer shimmer-sub" />
              <div className="quiz-card glass">
                <div className="shimmer shimmer-line" />
                <div className="shimmer shimmer-line short" />
                {[0, 1, 2, 3].map((item) => (
                  <div className="shimmer shimmer-option" key={item} />
                ))}
              </div>
              <p className="quiz-loading-note">Tracing prerequisites for {topic?.name ?? 'your topic'}…</p>
            </motion.div>
          )}

          {phase === 'quiz' && current && topic && (
            <motion.div
              key={`quiz-${topic.id}`}
              className="quiz-wrap"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.4 }}
            >
              <div className="quiz-top">
                <button type="button" className="text-btn" onClick={changeTopic}>
                  ← Change topic
                </button>
                <span className="quiz-topic-tag">{topic.name}</span>
              </div>

              <div
                className="progress"
                role="progressbar"
                aria-valuemin={1}
                aria-valuemax={total}
                aria-valuenow={index + 1}
                aria-label="Diagnostic progress"
              >
                <motion.div
                  className="progress-fill"
                  initial={false}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div className="quiz-counter" aria-live="polite">
                <span>Question {index + 1} of {total}</span>
                <span>No timer. Think it through.</span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={current.id}
                  className="quiz-card glass"
                  initial={{ opacity: 0, x: 30, scale: 0.99 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -30, scale: 0.99 }}
                  transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
                >
                  <h2 className="quiz-prompt">{current.prompt}</h2>
                  <div className="quiz-options" role="group" aria-label="Answer choices">
                    {current.options.map((option, optionIndex) => {
                      const active = selected === optionIndex;
                      return (
                        <button
                          key={option}
                          type="button"
                          className={`quiz-option ${active ? 'is-selected' : ''}`}
                          aria-pressed={active}
                          onClick={() => setSelected(optionIndex)}
                        >
                          <span className="option-key">{String.fromCharCode(65 + optionIndex)}</span>
                          <span className="option-text">{option}</span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="quiz-actions">
                    {index > 0 && (
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={() => {
                          setIndex(index - 1);
                          setSelected(answers[questions[index - 1]?.id ?? ''] ?? null);
                        }}
                      >
                        ← Back
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-primary quiz-next"
                      disabled={selected === null}
                      onClick={() => void goNext()}
                    >
                      {index + 1 === total ? 'Reveal my root cause' : 'Next question'}
                      <span className="btn-arrow" aria-hidden="true">→</span>
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}

          {phase === 'error' && (
            <motion.div
              key="error"
              className="state-card glass"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <p className="state-emoji" aria-hidden="true">!</p>
              <h2>Something got in the way</h2>
              <p>{error}</p>
              <div className="state-actions">
                <button type="button" className="btn btn-primary" onClick={retry}>
                  Try again
                </button>
                <Link to="/" className="btn btn-ghost">Back home</Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {phase === 'analyzing' && (
          <motion.div
            className="analyze-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            role="status"
            aria-live="assertive"
          >
            <div className="analyze-card glass">
              <div className="analyze-orbit" aria-hidden="true">
                <span className="orbit-ring" />
                <span className="orbit-core" />
                <span className="orbit-sat sat-1" />
                <span className="orbit-sat sat-2" />
              </div>
              <h2>Reading the chain</h2>
              <ul className="analyze-steps">
                {ANALYZE_STEPS.map((label, stepIndex) => (
                  <li key={label} className={stepIndex <= analyzeStep ? 'is-active' : ''}>
                    <span className="analyze-tick" aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
