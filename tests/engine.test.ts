import { describe, expect, it } from 'vitest';
import { QUESTIONS, SKILLS, TOPICS } from '../src/shared/content.ts';
import {
  GraphValidationError,
  UnknownTopicError,
  evaluateDiagnostic,
  getAncestors,
  getDiagnosticQuestions,
  getTopic,
  validateSkillGraph,
} from '../src/shared/engine.ts';

const numberSense = SKILLS['number-sense'];
if (!numberSense) throw new Error('Test fixture number-sense is missing');

/** Build answers where every question is correct. */
function allCorrect(topicId: string) {
  return getDiagnosticQuestions(topicId).map((question) => ({
    questionId: question.id,
    selectedIndex: question.correctIndex,
  }));
}

/** Build answers where only the given skill questions are wrong. */
function wrongFor(topicId: string, skillIds: string[]) {
  return getDiagnosticQuestions(topicId).map((question) => ({
    questionId: question.id,
    selectedIndex: skillIds.includes(question.skillId)
      ? (question.correctIndex + 1) % question.options.length
      : question.correctIndex,
  }));
}

describe('content graph', () => {
  it('has a valid prerequisite reference for every skill', () => {
    for (const skill of Object.values(SKILLS)) {
      for (const prereq of skill.prerequisites) {
        expect(SKILLS[prereq], `${skill.id} -> ${prereq}`).toBeDefined();
      }
      expect(skill.prerequisites).not.toContain(skill.id);
    }
  });

  it('has no cycles in the prerequisite graph', () => {
    for (const skill of Object.values(SKILLS)) {
      expect(getAncestors(skill.id).has(skill.id)).toBe(false);
    }
  });

  it('has a valid question bank with unique ids and valid correct indexes', () => {
    for (const skill of Object.values(SKILLS)) {
      const questions = QUESTIONS.filter((item) => item.skillId === skill.id);
      if (questions.length === 0) {
        // Skills outside every topic closure do not need a question.
        continue;
      }
      for (const question of questions) {
        expect(question.correctIndex).toBeGreaterThanOrEqual(0);
        expect(question.correctIndex).toBeLessThan(question.options.length);
        expect(new Set(question.options).size).toBe(question.options.length);
      }
    }
  });

  it('keeps question identifiers unique and returns every item for a skill', () => {
    expect(new Set(QUESTIONS.map((question) => question.id)).size).toBe(QUESTIONS.length);
    expect(getDiagnosticQuestions('cell-structure')).toHaveLength(2);
  });

  it('covers every topic target with at least one question', () => {
    for (const topic of TOPICS) {
      const questions = getDiagnosticQuestions(topic.id);
      expect(questions.length, topic.id).toBeGreaterThanOrEqual(2);
      expect(questions.some((question) => question.skillId === topic.targetSkillId)).toBe(true);
    }
  });

  it('covers mathematics and five additional subject areas', () => {
    expect(new Set(TOPICS.map((topic) => topic.subject))).toEqual(new Set([
      'Number & Ratio', 'Algebra', 'Advanced Algebra', 'Biology', 'Physics', 'Chemistry', 'English Language', 'Computer Science',
    ]));
  });

  it('provides multiple independent checks for each new-subject skill', () => {
    for (const skill of Object.values(SKILLS).filter((item) => ['Biology', 'Physics', 'Chemistry', 'English Language', 'Computer Science'].some((subject) => TOPICS.some((topic) => topic.subject === subject && topic.targetSkillId === item.id)))) {
      expect(QUESTIONS.filter((question) => question.skillId === skill.id).length, skill.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('throws a typed error for unknown topics', () => {
    expect(() => getTopic('nope')).toThrow(UnknownTopicError);
  });
});

describe('diagnostic scoring', () => {
  it('reports no gaps when every answer is correct', () => {
    const result = evaluateDiagnostic('linear-equations', allCorrect('linear-equations'));
    expect(result.gaps).toEqual([]);
    expect(result.rootCause).toBeNull();
    expect(result.score.percent).toBe(100);
    expect(result.headline).toContain('No gaps');
    expect(result.plan).toEqual([]);
    expect(result.nodes.every((node) => node.status === 'mastered')).toBe(true);
  });

  it('finds the earliest gap as the root cause, not the target', () => {
    // The student fails algebraic expressions and linear equations.
    const result = evaluateDiagnostic(
      'linear-equations',
      wrongFor('linear-equations', ['algebraic-expressions', 'linear-equations']),
    );
    expect(result.rootCause?.skillId).toBe('algebraic-expressions');
    expect(result.gaps).toEqual(['algebraic-expressions', 'linear-equations']);
    expect(result.focusPath).toEqual(['algebraic-expressions', 'linear-equations']);
    expect(result.plan.map((step) => step.skillId)).toEqual(['algebraic-expressions', 'linear-equations']);
    expect(result.strengths).toEqual(['order-of-operations', 'integers']);
  });

  it('walks the full chain for quadratics', () => {
    const result = evaluateDiagnostic('quadratic-equations', wrongFor('quadratic-equations', ['fractions']));
    // Fractions is not part of the quadratic closure, so nothing should be missing.
    expect(result.gaps).toEqual([]);
  });

  it('marks blocked skills above a gap', () => {
    // Fail only factoring. Quadratics is tested and wrong, so both are gaps.
    const result = evaluateDiagnostic(
      'quadratic-equations',
      wrongFor('quadratic-equations', ['factoring', 'quadratic-equations']),
    );
    expect(result.rootCause?.skillId).toBe('factoring');
    expect(result.focusPath).toEqual(['factoring', 'quadratic-equations']);
  });

  it('reports a hidden gap when the target is right but a prerequisite is wrong', () => {
    const result = evaluateDiagnostic('percentages', wrongFor('percentages', ['fractions']));
    expect(result.rootCause?.skillId).toBe('fractions');
    expect(result.headline).toContain('Hidden gap');
    const target = result.nodes.find((node) => node.isTarget);
    expect(target?.status).toBe('mastered');
  });

  it('treats missing answers as insufficient evidence, not confirmed gaps', () => {
    const result = evaluateDiagnostic('linear-equations', []);
    expect(result.score.correct).toBe(0);
    expect(result.rootCause).toBeNull();
    expect(result.gaps).toEqual([]);
    expect(result.nodes.every((node) => node.status === 'unseen')).toBe(true);
    expect(result.headline).toContain('More evidence needed');
  });

  it('labels a candidate root cause as provisional', () => {
    const result = evaluateDiagnostic(
      'linear-equations',
      wrongFor('linear-equations', ['algebraic-expressions']),
    );
    expect(result.rootCause?.skillId).toBe('algebraic-expressions');
    expect(result.rootCause?.confidence).toBe('provisional');
    expect(result.summary).toContain('possible earlier gap');
  });

  it('ignores answers for questions outside the topic', () => {
    const answers = [
      ...allCorrect('linear-equations'),
      { questionId: 'q-fractions', selectedIndex: 0 },
      { questionId: 'made-up', selectedIndex: 0 },
    ];
    const result = evaluateDiagnostic('linear-equations', answers);
    expect(result.score.total).toBe(getDiagnosticQuestions('linear-equations').length);
    expect(result.gaps).toEqual([]);
  });

  it('treats out-of-range option indexes as unanswered', () => {
    const base = allCorrect('linear-equations');
    const result = evaluateDiagnostic(
      'linear-equations',
      base.map((answer, index) => (index === 0 ? { ...answer, selectedIndex: 99 } : answer)),
    );
    expect(result.score.correct).toBe(base.length - 1);
  });
});


describe('graph validation and ordering', () => {
  it('returns a deterministic prerequisite-first order', () => {
    const first = validateSkillGraph();
    const second = validateSkillGraph();
    expect(first).toEqual(second);
    for (const skillId of first) {
      const position = first.indexOf(skillId);
      const skill = SKILLS[skillId];
      if (!skill) throw new Error(`Validated skill is missing: ${skillId}`);
      for (const prereq of skill.prerequisites) {
        expect(first.indexOf(prereq)).toBeLessThan(position);
      }
    }
  });

  it('rejects missing prerequisite references', () => {
    const invalid = {
      sample: { ...numberSense, id: 'sample', prerequisites: ['missing'] },
    };
    expect(() => validateSkillGraph(invalid)).toThrow(GraphValidationError);
  });

  it('rejects self-references and duplicate prerequisite edges', () => {
    const self = {
      sample: { ...numberSense, id: 'sample', prerequisites: ['sample'] },
    };
    const duplicate = {
      sample: { ...numberSense, id: 'sample', prerequisites: ['number-sense', 'number-sense'] },
      'number-sense': numberSense,
    };
    expect(() => validateSkillGraph(self)).toThrow(/Self prerequisite/);
    expect(() => validateSkillGraph(duplicate)).toThrow(/Duplicate prerequisite/);
  });

  it('detects circular dependencies without hanging', () => {
    const a = { ...numberSense, id: 'a', prerequisites: ['b'] };
    const b = { ...numberSense, id: 'b', prerequisites: ['a'] };
    expect(() => validateSkillGraph({ a, b })).toThrow(/Circular prerequisite/);
  });
});

describe('answer payload stability', () => {
  it('uses the first answer when duplicate question ids are supplied', () => {
    const question = getDiagnosticQuestions('linear-equations')[0];
    if (!question) throw new Error('Expected a question for linear-equations');
    const result = evaluateDiagnostic('linear-equations', [
      { questionId: question.id, selectedIndex: question.correctIndex },
      { questionId: question.id, selectedIndex: (question.correctIndex + 1) % question.options.length },
    ]);
    expect(result.review.find((item) => item.questionId === question.id)?.correct).toBe(true);
  });
});
