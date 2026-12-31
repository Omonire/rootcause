/**
 * Pure diagnostic engine for Rootcause.
 *
 * The engine takes a topic and a set of answers, then returns the full
 * result: per-skill status, the root cause (the earliest untested gap that
 * blocks the target), a focus path through the graph, and a study plan.
 * It has no I/O, so it runs on the server, in tests, and in the browser.
 */

import { QUESTIONS, SKILLS, TOPICS, type Question, type Skill, type Topic } from './content.ts';

/** Status of one skill after scoring the diagnostic. */
export type SkillStatus = 'mastered' | 'gap' | 'blocked' | 'unseen';

/** One answer submitted by a student. */
export interface AnswerInput {
  /** Question identifier. */
  questionId: string;
  /** Index of the selected option. */
  selectedIndex: number;
}

/** A skill node as shown on the result map. */
export interface ResultNode {
  id: string;
  name: string;
  short: string;
  grade: number;
  status: SkillStatus;
  isTarget: boolean;
  onFocusPath: boolean;
  prerequisites: string[];
}

/** One step in the study plan. */
export interface PlanStep {
  skillId: string;
  title: string;
  detail: string;
  why: string;
}

/** Question review entry with the student's choice. */
export interface ReviewedQuestion {
  questionId: string;
  skillId: string;
  skillName: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  selectedIndex: number | null;
  correct: boolean;
  explanation: string;
}

/** Complete, serializable result of a diagnostic. */
export interface DiagnosticResult {
  version: 1;
  topicId: string;
  topicName: string;
  topicSubject: string;
  createdAt: string;
  score: { correct: number; total: number; percent: number };
  headline: string;
  summary: string;
  rootCause: { skillId: string; name: string; explanation: string; why: string; confidence: 'provisional' } | null;
  focusPath: string[];
  nodes: ResultNode[];
  gaps: string[];
  strengths: string[];
  plan: PlanStep[];
  review: ReviewedQuestion[];
}

/** Thrown when a topic identifier does not exist. */
export class UnknownTopicError extends Error {
  constructor(topicId: string) {
    super(`Unknown topic: ${topicId}`);
    this.name = 'UnknownTopicError';
  }
}

/**
 * Return a skill by identifier.
 *
 * @param skillId - Skill identifier.
 * @returns The skill record.
 * @throws Error when the identifier is not in the content graph.
 */
export function getSkill(skillId: string): Skill {
  const skill = SKILLS[skillId];
  if (!skill) throw new Error(`Unknown skill: ${skillId}`);
  return skill;
}

/**
 * Return a topic by identifier.
 *
 * @param topicId - Topic identifier.
 * @returns The topic record.
 * @throws UnknownTopicError when the topic does not exist.
 */
export function getTopic(topicId: string): Topic {
  const topic = TOPICS.find((item) => item.id === topicId);
  if (!topic) throw new UnknownTopicError(topicId);
  return topic;
}

/**
 * Collect every transitive prerequisite of a skill, excluding the skill itself.
 *
 * @param skillId - Skill identifier.
 * @returns Set of ancestor skill identifiers.
 */
export function getAncestors(skillId: string): Set<string> {
  // Iterative traversal is cycle-safe: malformed content cannot recurse forever.
  const ancestors = new Set<string>();
  const pending = [...getSkill(skillId).prerequisites];
  while (pending.length > 0) {
    const id = pending.pop() as string;
    if (ancestors.has(id)) continue;
    ancestors.add(id);
    pending.push(...getSkill(id).prerequisites);
  }
  ancestors.delete(skillId);
  return ancestors;
}

/** Raised when curriculum prerequisite data is malformed. */
export class GraphValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GraphValidationError';
  }
}

/**
 * Validate the complete prerequisite graph and return a stable topological order.
 * Prerequisites always appear before dependants; ties are resolved by skill id.
 */
export function validateSkillGraph(skills: Record<string, Skill> = SKILLS): string[] {
  const compare = (a: string, b: string): number => {
    const left = skills[a];
    const right = skills[b];
    if (!left || !right) return a.localeCompare(b);
    const gradeDiff = left.grade - right.grade;
    return gradeDiff !== 0 ? gradeDiff : left.name.localeCompare(right.name);
  };
  const ids = Object.keys(skills).sort(compare);
  for (const id of ids) {
    const skill = skills[id];
    if (!skill || skill.id !== id) {
      throw new GraphValidationError(`Skill key/id mismatch: ${id}`);
    }
    if (new Set(skill.prerequisites).size !== skill.prerequisites.length) {
      throw new GraphValidationError(`Duplicate prerequisite on skill: ${id}`);
    }
    for (const prereq of skill.prerequisites) {
      if (!skills[prereq]) throw new GraphValidationError(`Unknown prerequisite: ${id} -> ${prereq}`);
      if (prereq === id) throw new GraphValidationError(`Self prerequisite: ${id}`);
    }
  }

  const state = new Map<string, 0 | 1 | 2>();
  const order: string[] = [];
  const visit = (id: string): void => {
    const current = state.get(id) ?? 0;
    if (current === 1) throw new GraphValidationError(`Circular prerequisite dependency involving: ${id}`);
    if (current === 2) return;
    const skill = skills[id];
    if (!skill) throw new GraphValidationError(`Unknown skill in traversal: ${id}`);
    state.set(id, 1);
    for (const prereq of [...skill.prerequisites].sort(compare)) visit(prereq);
    state.set(id, 2);
    order.push(id);
  };
  for (const id of ids) visit(id);
  return order;
}

/**
 * Return the skills needed for a topic: all prerequisites plus the target.
 * The list is sorted so that earlier grades come first.
 *
 * @param topicId - Topic identifier.
 * @returns Ordered skill identifiers.
 */
export function getClosure(topicId: string): string[] {
  const topic = getTopic(topicId);
  const ids = new Set<string>([topic.targetSkillId, ...getAncestors(topic.targetSkillId)]);
  // A topological order, rather than school-grade sorting, is the source of truth.
  return validateSkillGraph().filter((id) => ids.has(id));
}

/**
 * Return every available question for a topic's prerequisite closure, grouped in prerequisite order.
 *
 * @param topicId - Topic identifier.
 * @returns Questions that cover the topic and its prerequisites.
 */
export function getDiagnosticQuestions(topicId: string): Question[] {
  const order = getClosure(topicId);
  const rank = new Map(order.map((skillId, index) => [skillId, index]));
  return QUESTIONS
    .filter((question) => rank.has(question.skillId))
    .sort((a, b) => {
      const skillOrder = (rank.get(a.skillId) ?? 0) - (rank.get(b.skillId) ?? 0);
      return skillOrder !== 0 ? skillOrder : a.id.localeCompare(b.id);
    });
}

/**
 * Compute the shortest chain from one skill to another, using "is a
 * prerequisite of" edges and staying inside the allowed set.
 *
 * @param from - Start skill identifier.
 * @param to - End skill identifier.
 * @param allowed - Skills that the path may use.
 * @returns Path from start to end, inclusive. Empty when no path exists.
 */
function findDependentPath(from: string, to: string, allowed: Set<string>): string[] {
  if (from === to) return [from];
  const visited = new Set<string>([from]);
  const queue: string[][] = [[from]];
  while (queue.length > 0) {
    const path = queue.shift() as string[];
    const last = path[path.length - 1] as string;
    for (const candidate of allowed) {
      if (visited.has(candidate)) continue;
      if (!getSkill(candidate).prerequisites.includes(last)) continue;
      const next = [...path, candidate];
      if (candidate === to) return next;
      visited.add(candidate);
      queue.push(next);
    }
  }
  return [];
}

/**
 * Score a diagnostic and build the full result.
 *
 * @param topicId - Topic identifier.
 * @param answers - Answers keyed by question. Missing answers count as wrong.
 * @param now - Optional timestamp for deterministic tests.
 * @returns The scored result.
 */
export function evaluateDiagnostic(
  topicId: string,
  answers: AnswerInput[],
  now: Date = new Date(),
): DiagnosticResult {
  const topic = getTopic(topicId);
  const closure = getClosure(topicId);
  const closureSet = new Set(closure);
  const questions = getDiagnosticQuestions(topicId);
  const answerByQuestion = new Map<string, AnswerInput>();
  // Keep the first submitted response for a question. Duplicate payload entries
  // must not silently overwrite earlier evidence or make scoring order-dependent.
  for (const answer of answers) {
    if (!answerByQuestion.has(answer.questionId)) answerByQuestion.set(answer.questionId, answer);
  }

  const review: ReviewedQuestion[] = questions.map((question) => {
    const skill = getSkill(question.skillId);
    const answer = answerByQuestion.get(question.id);
    const selectedIndex =
      answer && Number.isInteger(answer.selectedIndex) && answer.selectedIndex >= 0 && answer.selectedIndex < question.options.length
        ? answer.selectedIndex
        : null;
    return {
      questionId: question.id,
      skillId: question.skillId,
      skillName: skill.name,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      selectedIndex,
      correct: selectedIndex === question.correctIndex,
      explanation: question.explanation,
    };
  });

  // A skill is mastered only when every tested question for it is correct.
  const status = new Map<string, SkillStatus>();
  for (const skillId of closure) status.set(skillId, 'unseen');
  for (const item of review) {
    // An unanswered item is missing evidence, not evidence of a skill gap.
    if (item.selectedIndex === null) continue;
    if (!item.correct) status.set(item.skillId, 'gap');
    else if (status.get(item.skillId) !== 'gap') status.set(item.skillId, 'mastered');
  }

  const gapSet = new Set(closure.filter((id) => status.get(id) === 'gap'));

  // Skills that are not mastered directly, but sit above a gap, are blocked.
  for (const skillId of closure) {
    if (status.get(skillId) !== 'unseen') continue;
    const ancestors = getAncestors(skillId);
    for (const gap of gapSet) {
      if (ancestors.has(gap)) {
        status.set(skillId, 'blocked');
        break;
      }
    }
  }

  // Root gaps are gaps with no gap among their own prerequisites.
  const roots = [...gapSet].filter((id) => {
    const ancestors = getAncestors(id);
    for (const gap of gapSet) if (ancestors.has(gap)) return false;
    return true;
  });
  roots.sort((a, b) => {
    const diff = getSkill(a).grade - getSkill(b).grade;
    return diff !== 0 ? diff : getSkill(a).name.localeCompare(getSkill(b).name);
  });

  const primaryRoot = roots[0] ?? null;
  const focusPath = primaryRoot ? findDependentPath(primaryRoot, topic.targetSkillId, closureSet) : [];
  const focusSet = new Set(focusPath);
  // If the path search failed, still flag the root and the target.
  if (primaryRoot && focusPath.length === 0) {
    focusSet.add(primaryRoot);
    focusSet.add(topic.targetSkillId);
  }

  const nodes: ResultNode[] = closure.map((id) => {
    const skill = getSkill(id);
    return {
      id,
      name: skill.name,
      short: skill.short,
      grade: skill.grade,
      status: status.get(id) ?? 'unseen',
      isTarget: id === topic.targetSkillId,
      onFocusPath: focusSet.has(id),
      prerequisites: skill.prerequisites,
    };
  });

  const gaps = closure
    .filter((id) => status.get(id) === 'gap')
    .sort((a, b) => getSkill(a).grade - getSkill(b).grade);
  const strengths = closure
    .filter((id) => status.get(id) === 'mastered')
    .sort((a, b) => getSkill(a).grade - getSkill(b).grade);

  const plan: PlanStep[] = gaps.map((id) => {
    const skill = getSkill(id);
    return { skillId: id, title: skill.name, detail: skill.tip, why: skill.why };
  });

  const correct = review.filter((item) => item.correct).length;
  const total = review.length;
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const targetMastered = status.get(topic.targetSkillId) === 'mastered';

  let headline: string;
  let summary: string;
  let rootCause: DiagnosticResult['rootCause'] = null;

  if (primaryRoot) {
    const rootSkill = getSkill(primaryRoot);
    rootCause = {
      skillId: primaryRoot,
      name: rootSkill.name,
      explanation: rootSkill.description,
      why: rootSkill.why,
      // The question bank is still formative rather than empirically calibrated. A wrong
      // response identifies a candidate gap to verify, not a confirmed misconception.
      confidence: 'provisional',
    };
    if (primaryRoot === topic.targetSkillId) {
      headline = `The gap is in ${topic.name} itself`;
      summary = `Your earlier skills were answered correctly. ${rootSkill.name} is a candidate gap based on one question, so review it and retest before treating it as confirmed.`;
    } else if (targetMastered) {
      headline = `Hidden gap: ${rootSkill.name}`;
      summary = `You solved the ${topic.name} question, but one response suggests a possible earlier gap in ${rootSkill.name}. Review and retest it before drawing a firm conclusion.`;
    } else {
      headline = `The root cause is ${rootSkill.name}`;
      summary = `${topic.name} depends on ${rootSkill.name}. That earlier gap is the first thing to fix. Each step below unlocks the next.`;
    }
  } else if (review.some((item) => item.selectedIndex === null)) {
    headline = `More evidence needed for ${topic.name}`;
    summary = `Some questions were not answered. No root cause has been inferred from missing responses; complete the diagnostic to get a more useful result.`;
  } else if (targetMastered) {
    headline = `No gaps found in ${topic.name}`;
    summary = `You answered every diagnostic question correctly. You are ready to move on to the next topic.`;
  } else {
    headline = `You are ready for ${topic.name}`;
    summary = `No blocking gap turned up in this check. Review the missed questions below, then try the topic again.`;
  }

  return {
    version: 1,
    topicId: topic.id,
    topicName: topic.name,
    topicSubject: topic.subject,
    createdAt: now.toISOString(),
    score: { correct, total, percent },
    headline,
    summary,
    rootCause,
    focusPath,
    nodes,
    gaps,
    strengths,
    plan,
    review,
  };
}

/**
 * Build a short, curated hint for a skill. Used when no AI key is set, and
 * as the fallback when an AI call fails.
 *
 * @param skillId - Skill identifier.
 * @returns Plain-language hint text.
 */
export function curatedHint(skillId: string): string {
  const skill = getSkill(skillId);
  return `${skill.tip} This matters because: ${skill.why.charAt(0).toLowerCase()}${skill.why.slice(1)}`;
}
