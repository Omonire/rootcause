import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import { Footer } from '../components/Footer';
import { Reveal } from '../components/Reveal';
import { SkillMap, STATUS_LABEL } from '../components/SkillMap';
import { ApiError, fetchHint, fetchResult } from '../lib/api';
import type { DiagnosticResult } from '../shared/engine';

interface ResultState {
  result: DiagnosticResult;
  shareId: string | null;
}

type HintState = { status: 'loading' } | { status: 'done'; text: string; source: 'curated' | 'ai' } | { status: 'error'; message: string };

/** Animated score ring for the result header. */
function ScoreRing({ percent }: { percent: number }) {
  const radius = 46;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="score-ring" role="img" aria-label={`Score ${percent} percent`}>
      <svg viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} className="ring-track" />
        <motion.circle
          cx="60"
          cy="60"
          r={radius}
          className="ring-fill"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: circumference * (1 - percent / 100) }}
          transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="score-ring-text">
        <strong>{percent}%</strong>
        <span>diagnostic</span>
      </div>
    </div>
  );
}

function isResult(value: unknown): value is ResultState {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  const result = record.result as Record<string, unknown> | undefined;
  return Boolean(result && typeof result === 'object' && typeof result.headline === 'string' && Array.isArray(result.nodes));
}

/** Result page: root cause, skill map, study plan, question review, and hints. */
export function Result() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const [data, setData] = useState<ResultState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hints, setHints] = useState<Record<string, HintState>>({});
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle');

  useEffect(() => {
    let active = true;
    const load = async () => {
      setLoading(true);
      setError('');
      if (id) {
        try {
          const response = await fetchResult(id);
          if (active) setData({ result: response.result, shareId: id });
        } catch (err) {
          if (active) setError(err instanceof ApiError ? err.message : 'We could not load this result.');
        } finally {
          if (active) setLoading(false);
        }
        return;
      }
      const fromState: unknown = (location.state as unknown) ?? null;
      if (isResult(fromState)) {
        setData(fromState);
        setLoading(false);
        return;
      }
      try {
        const raw = sessionStorage.getItem('rc_result');
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (isResult(parsed)) {
          setData(parsed);
          setLoading(false);
          return;
        }
      } catch {
        // Ignore storage errors and fall through to the empty state.
      }
      setLoading(false);
    };
    void load();
    return () => {
      active = false;
    };
  }, [id, location.state]);

  const loadHint = useCallback(
    async (skillId: string) => {
      if (!data) return;
      const existing = hints[skillId];
      if (existing && existing.status !== 'error') return;
      setHints((prev) => ({ ...prev, [skillId]: { status: 'loading' } }));
      try {
        const hint = await fetchHint(data.result.topicId, skillId);
        setHints((prev) => ({ ...prev, [skillId]: { status: 'done', text: hint.text, source: hint.source } }));
      } catch (err) {
        setHints((prev) => ({
          ...prev,
          [skillId]: { status: 'error', message: err instanceof ApiError ? err.message : 'Hint failed to load.' },
        }));
      }
    },
    [data, hints],
  );

  const copyShareLink = async () => {
    if (!data?.shareId) return;
    const url = `${window.location.origin}/r/${data.shareId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopyState('copied');
      window.setTimeout(() => setCopyState('idle'), 2200);
    } catch {
      setCopyState('failed');
    }
  };

  if (loading) {
    return (
      <div className="page result-page">
        <div className="container result-shell">
          <div className="shimmer shimmer-title" />
          <div className="shimmer shimmer-sub" />
          <div className="shimmer shimmer-map" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="page result-page">
        <div className="container result-shell">
          <div className="state-card glass">
            <p className="state-emoji" aria-hidden="true">?</p>
            <h2>{id ? 'Result not found' : 'No result yet'}</h2>
            <p>{error || 'Run a diagnostic first, or check that the share link is complete.'}</p>
            <div className="state-actions">
              <Link to="/diagnostic" className="btn btn-primary">Run a diagnostic</Link>
              <Link to="/" className="btn btn-ghost">Back home</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const { result, shareId } = data;
  const nodeById = new Map(result.nodes.map((node) => [node.id, node]));
  const retakeLink = `/diagnostic?topic=${result.topicId}`;
  const shareUrl = shareId ? `${window.location.origin}/r/${shareId}` : '';

  const renderHint = (skillId: string) => {
    const hint = hints[skillId];
    if (!hint) return null;
    if (hint.status === 'loading') {
      return (
        <div className="hint-bubble" aria-live="polite">
          <span className="hint-loading">Thinking about a helpful hint…</span>
        </div>
      );
    }
    if (hint.status === 'error') {
      return (
        <div className="hint-bubble hint-error" role="alert">
          {hint.message}
        </div>
      );
    }
    return (
      <motion.div
        className="hint-bubble"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        aria-live="polite"
      >
        <span className="hint-source">{hint.source === 'ai' ? 'AI hint' : 'Tutor hint'}</span>
        <p>{hint.text}</p>
      </motion.div>
    );
  };

  return (
    <div className="page result-page">
      <div className="container result-shell">
        {id && (
          <div className="shared-banner glass">
            <span className="pulse-dot" /> You are viewing a shared result
          </div>
        )}

        <motion.header
          className="result-hero"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="result-hero-text">
            <p className="section-kicker">
              Diagnostic complete · {result.topicName}
            </p>
            <h1 className="result-title">{result.headline}</h1>
            <p className="result-summary">{result.summary}</p>
            <div className="result-stats">
              <span className="stat-pill">{result.score.correct} of {result.score.total} correct</span>
              <span className="stat-pill stat-gap">{result.gaps.length} gap{result.gaps.length === 1 ? '' : 's'} found</span>
              <span className="stat-pill stat-ok">{result.strengths.length} skill{result.strengths.length === 1 ? '' : 's'} solid</span>
            </div>
          </div>
          <ScoreRing percent={result.score.percent} />
        </motion.header>

        {result.rootCause ? (
          <Reveal className="rootcause-card">
            <div className="rootcause-badge">
              <span className="pulse-dot coral" /> Possible first missing skill
            </div>
            <h2>{result.rootCause.name}</h2>
            <p className="rootcause-desc">{result.rootCause.explanation}</p>
            <p className="rootcause-why">{result.rootCause.why}</p>
            <div className="rootcause-actions">
              <button
                type="button"
                className="btn btn-dark btn-small"
                onClick={() => void loadHint(result.rootCause!.skillId)}
                disabled={hints[result.rootCause.skillId]?.status === 'loading'}
              >
                {hints[result.rootCause.skillId]?.status === 'done' ? 'Hint shown below' : 'Explain this gap'}
              </button>
            </div>
            {renderHint(result.rootCause.skillId)}
          </Reveal>
        ) : result.review.some((item) => item.selectedIndex === null) ? (
          <Reveal className="rootcause-card rootcause-clear">
            <div className="rootcause-badge">
              <span className="pulse-dot mint" /> More evidence needed
            </div>
            <h2>Complete the remaining questions</h2>
            <p className="rootcause-desc">
              Unanswered questions are not counted as learning gaps. Retake this diagnostic to complete
              the evidence before a root cause is suggested.
            </p>
          </Reveal>
        ) : (
          <Reveal className="rootcause-card rootcause-clear">
            <div className="rootcause-badge">
              <span className="pulse-dot mint" /> No missing skill found
            </div>
            <h2>{result.topicName} is ready to build on</h2>
            <p className="rootcause-desc">
              Every tested skill in this chain came back correct. Keep the streak going with the next
              topic, or review the explanations below.
            </p>
          </Reveal>
        )}

        <section className="result-section" aria-labelledby="map-heading">
          <Reveal>
            <p className="section-kicker">Your skill map</p>
            <h2 id="map-heading" className="result-h2">See the whole skill map</h2>
            <p className="result-lead">
              Each column is a grade level. Lines show what depends on what. The highlighted path is the shortest route from a possible earlier gap to {result.topicName}, when the evidence supports one.
            </p>
          </Reveal>
          <Reveal className="map-card glass" delay={0.05}>
            <div className="map-legend">
              {(['mastered', 'gap', 'blocked', 'unseen'] as const).map((status) => (
                <span className="legend-item" key={status}>
                  <span className={`legend-dot dot-${status}`} /> {STATUS_LABEL[status]}
                </span>
              ))}
            </div>
            <SkillMap nodes={result.nodes} focusPath={result.focusPath} />
          </Reveal>
          {result.focusPath.length > 0 && (
            <Reveal className="focus-path" delay={0.08}>
              <span className="focus-label">Focus path</span>
              <div className="focus-chips">
                {result.focusPath.map((skillId, index) => (
                  <span className="focus-chip-wrap" key={skillId}>
                    <span className={`focus-chip ${index === 0 ? 'is-root' : ''}`}>
                      {nodeById.get(skillId)?.short ?? skillId}
                    </span>
                    {index < result.focusPath.length - 1 && <span className="focus-arrow" aria-hidden="true">→</span>}
                  </span>
                ))}
              </div>
            </Reveal>
          )}
        </section>

        {result.plan.length > 0 && (
          <section className="result-section" aria-labelledby="plan-heading">
            <Reveal>
              <p className="section-kicker">Your study plan</p>
              <h2 id="plan-heading" className="result-h2">Your study plan</h2>
              <p className="result-lead">
                Start with step 1. Each skill unlocks the next one, so do not skip ahead.
              </p>
            </Reveal>
            <div className="plan-list">
              {result.plan.map((step, index) => (
                <Reveal key={step.skillId} className="plan-step glass" delay={index * 0.06}>
                  <div className="plan-num">{String(index + 1).padStart(2, '0')}</div>
                  <div className="plan-body">
                    <h3>{step.title}</h3>
                    <p className="plan-detail">{step.detail}</p>
                    <p className="plan-why">{step.why}</p>
                    <div className="plan-actions">
                      <button
                        type="button"
                        className="btn btn-ghost btn-small"
                        onClick={() => void loadHint(step.skillId)}
                        disabled={hints[step.skillId]?.status === 'loading'}
                      >
                        {hints[step.skillId]?.status === 'done' ? 'Hint shown below' : 'Give me a hint'}
                      </button>
                    </div>
                    {renderHint(step.skillId)}
                  </div>
                </Reveal>
              ))}
            </div>
          </section>
        )}

        <section className="result-section" aria-labelledby="review-heading">
          <Reveal>
            <p className="section-kicker">Question review</p>
            <h2 id="review-heading" className="result-h2">Check your answers</h2>
          </Reveal>
          <div className="review-list">
            {result.review.map((item, index) => (
              <Reveal key={item.questionId} className={`review-card glass ${item.correct ? 'is-correct' : item.selectedIndex === null ? 'is-unanswered' : 'is-wrong'}`} delay={index * 0.03}>
                <div className="review-head">
                  <span className={`review-icon ${item.correct ? 'ok' : item.selectedIndex === null ? 'neutral' : 'bad'}`} aria-hidden="true">
                    {item.correct ? '✓' : item.selectedIndex === null ? '–' : '✕'}
                  </span>
                  <div>
                    <p className="review-skill">{item.skillName}</p>
                    <p className="review-prompt">{item.prompt}</p>
                  </div>
                </div>
                <div className="review-answers">
                  {!item.correct && item.selectedIndex !== null && (
                    <p className="answer-line answer-bad">
                      <span>Your answer</span> {item.options[item.selectedIndex]}
                    </p>
                  )}
                  {!item.correct && item.selectedIndex === null && (
                    <p className="answer-line">
                      <span>Your answer</span> Not answered — no evidence recorded
                    </p>
                  )}
                  <p className="answer-line answer-good">
                    <span>Correct answer</span> {item.options[item.correctIndex]}
                  </p>
                </div>
                <p className="review-explain">{item.explanation}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="result-actions">
          <Reveal className="action-card glass">
            <div>
              <h3>Keep this result</h3>
              <p>
                {shareId
                  ? 'Send the link to a teacher or tutor. They will see the same map and plan.'
                  : 'Sharing is off right now because storage is not available. Retake any time.'}
              </p>
              {copyState === 'failed' && shareUrl && (
                <code className="share-url">{shareUrl}</code>
              )}
            </div>
            <div className="action-buttons">
              {shareId && (
                <button type="button" className="btn btn-primary btn-small" onClick={() => void copyShareLink()}>
                  {copyState === 'copied' ? 'Link copied ✓' : copyState === 'failed' ? 'Copy failed — select the link above' : 'Copy share link'}
                </button>
              )}
              <Link to={retakeLink} className="btn btn-ghost btn-small">Retake this topic</Link>
              <Link to="/diagnostic" className="btn btn-ghost btn-small">Try another topic</Link>
            </div>
          </Reveal>
        </section>
      </div>
      <Footer />
    </div>
  );
}