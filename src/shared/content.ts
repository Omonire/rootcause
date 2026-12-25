/**
 * Curated curriculum content for Rootcause.
 *
 * The module defines a small prerequisite graph for middle- and high-school
 * mathematics, plus one diagnostic question per skill. Content lives in code
 * so the app works without a database or an AI key. Every skill carries a
 * short study tip and a statement of why it matters, which the hint layer
 * uses as its offline fallback.
 */

/** A single skill node in the prerequisite graph. */
export interface Skill {
  /** Stable identifier used in URLs and stored results. */
  id: string;
  /** Display name of the skill. */
  name: string;
  /** Short label used on compact map nodes. */
  short: string;
  /** School grade where the skill is usually taught. */
  grade: number;
  /** One sentence that describes what the student must be able to do. */
  description: string;
  /** Actionable study tip shown in the plan and in hints. */
  tip: string;
  /** Why this skill matters for later topics. */
  why: string;
  /** Identifiers of skills that must come first. */
  prerequisites: string[];
}

/** A multiple-choice diagnostic question tied to exactly one skill. */
export interface Question {
  /** Stable identifier of the question. */
  id: string;
  /** Skill that the question measures. */
  skillId: string;
  /** Question text shown to the student. */
  prompt: string;
  /** Answer choices in display order. */
  options: string[];
  /** Index of the correct choice in `options`. */
  correctIndex: number;
  /** Short explanation shown after the diagnostic is scored. */
  explanation: string;
}

/** A topic a student can diagnose. Each topic points at a target skill. */
export interface Topic {
  /** Stable identifier used in the URL and API. */
  id: string;
  /** Display name of the topic. */
  name: string;
  /** Subject grouping used on the picker screen. */
  subject: string;
  /** Short student-facing description. */
  blurb: string;
  /** Skill that represents mastery of the topic. */
  targetSkillId: string;
  /** School grade where the topic is usually taught. */
  grade: number;
}

/** All skills in the graph, keyed by identifier. */
export const SKILLS: Record<string, Skill> = {
  'number-sense': {
    id: 'number-sense',
    name: 'Factors & multiples',
    short: 'Factors',
    grade: 4,
    description: 'Find factors, multiples, and the least common multiple of two numbers.',
    tip: 'List the multiples of each number and circle the first one that appears in both lists.',
    why: 'Common denominators, ratio scaling, and factoring all depend on multiples.',
    prerequisites: [],
  },
  'order-of-operations': {
    id: 'order-of-operations',
    name: 'Order of operations',
    short: 'Operations',
    grade: 5,
    description: 'Evaluate expressions in the right order: parentheses, exponents, multiply or divide, then add or subtract.',
    tip: 'Go left to right within one level. Finish every multiply and divide before you add or subtract.',
    why: 'One skipped step changes the value of an expression, and later algebra assumes this order is automatic.',
    prerequisites: [],
  },
  fractions: {
    id: 'fractions',
    name: 'Fractions & mixed numbers',
    short: 'Fractions',
    grade: 5,
    description: 'Add, subtract, and simplify fractions with unlike denominators.',
    tip: 'Rewrite each fraction with a common denominator before adding. The denominator never gets added.',
    why: 'Ratios, percentages, and rational expressions all reuse fraction arithmetic.',
    prerequisites: ['number-sense'],
  },
  integers: {
    id: 'integers',
    name: 'Negative numbers',
    short: 'Integers',
    grade: 6,
    description: 'Add and subtract negative numbers and keep track of signs.',
    tip: 'Keep the sign attached to its number. Subtracting a negative is the same as adding.',
    why: 'Solving equations moves numbers across the equals sign, and sign errors break the whole solution.',
    prerequisites: [],
  },
  exponents: {
    id: 'exponents',
    name: 'Exponents & powers',
    short: 'Exponents',
    grade: 6,
    description: 'Use exponent rules to simplify products and powers.',
    tip: 'When multiplying powers with the same base, keep the base and add the exponents.',
    why: 'Polynomials, factoring, and quadratic formulas all use exponent rules.',
    prerequisites: ['order-of-operations'],
  },
  ratios: {
    id: 'ratios',
    name: 'Ratios & proportions',
    short: 'Ratios',
    grade: 6,
    description: 'Scale quantities with equivalent ratios.',
    tip: 'Find the value of one unit first, then multiply by the number of units you need.',
    why: 'Percentages and slope both describe a relationship between two quantities.',
    prerequisites: ['fractions'],
  },
  percentages: {
    id: 'percentages',
    name: 'Percentages',
    short: 'Percents',
    grade: 6,
    description: 'Find a percent of a number and apply increases or decreases.',
    tip: 'A percent is a fraction over 100. Multiply by the percent as a decimal, then subtract discounts from the original price.',
    why: 'Percent change appears in interest, statistics, and every word problem about growth.',
    prerequisites: ['ratios', 'fractions'],
  },
  'algebraic-expressions': {
    id: 'algebraic-expressions',
    name: 'Algebraic expressions',
    short: 'Expressions',
    grade: 7,
    description: 'Distribute and combine like terms to simplify expressions.',
    tip: 'Multiply the number outside the parentheses by every term inside, then group the matching variable terms.',
    why: 'Every equation you solve starts with simplifying an expression correctly.',
    prerequisites: ['integers', 'order-of-operations'],
  },
  'linear-equations': {
    id: 'linear-equations',
    name: 'Linear equations',
    short: 'Linear eq.',
    grade: 7,
    description: 'Solve equations with the variable on both sides.',
    tip: 'Collect the variable terms on one side and the numbers on the other. Whatever you do to one side, do to the other.',
    why: 'Quadratic equations, systems, and functions all start by isolating a variable.',
    prerequisites: ['algebraic-expressions'],
  },
  polynomials: {
    id: 'polynomials',
    name: 'Polynomials',
    short: 'Polynomials',
    grade: 8,
    description: 'Multiply two binomials and collect the result into standard form.',
    tip: 'Multiply every term in the first bracket by every term in the second, then combine the middle terms.',
    why: 'Factoring and the quadratic formula both work on expanded polynomials.',
    prerequisites: ['algebraic-expressions', 'exponents'],
  },
  factoring: {
    id: 'factoring',
    name: 'Factoring',
    short: 'Factoring',
    grade: 8,
    description: 'Break a quadratic expression into the product of two binomials.',
    tip: 'Find two numbers that multiply to the last term and add to the middle coefficient.',
    why: 'Factoring turns a quadratic equation into two short equations that are easy to solve.',
    prerequisites: ['polynomials', 'number-sense'],
  },
  'linear-systems': {
    id: 'linear-systems',
    name: 'Systems of linear equations',
    short: 'Systems',
    grade: 8,
    description: 'Solve two equations with two variables at the same time.',
    tip: 'Eliminate one variable by adding or subtracting the equations, then solve the remaining equation.',
    why: 'Systems model real situations with two unknowns, such as price and quantity.',
    prerequisites: ['linear-equations'],
  },
  'quadratic-equations': {
    id: 'quadratic-equations',
    name: 'Quadratic equations',
    short: 'Quadratics',
    grade: 9,
    description: 'Solve equations in the form ax² + bx + c = 0.',
    tip: 'Set the equation to zero, factor it, and set each factor to zero. If it does not factor, use the quadratic formula.',
    why: 'Quadratics describe motion, area, and curves, and they open the door to functions and calculus.',
    prerequisites: ['factoring', 'linear-equations'],
  },
  'rational-expressions': {
    id: 'rational-expressions',
    name: 'Rational expressions',
    short: 'Rational expr.',
    grade: 9,
    description: 'Simplify algebraic fractions by factoring and cancelling common factors.',
    tip: 'Factor the numerator and the denominator first. Cancel whole factors, never single terms.',
    why: 'Rational expressions appear in rates, graphing, and advanced algebra.',
    prerequisites: ['fractions', 'factoring'],
  },
};

/** Topics offered on the student picker screen. */
export const TOPICS: Topic[] = [
  {
    id: 'percentages',
    name: 'Percentages',
    subject: 'Number & Ratio',
    blurb: 'Discounts, percent change, and finding a percent of a number.',
    targetSkillId: 'percentages',
    grade: 6,
  },
  {
    id: 'linear-equations',
    name: 'Linear equations',
    subject: 'Algebra',
    blurb: 'Solve for x when the variable appears on both sides.',
    targetSkillId: 'linear-equations',
    grade: 7,
  },
  {
    id: 'linear-systems',
    name: 'Systems of equations',
    subject: 'Algebra',
    blurb: 'Find the one pair of values that solves two equations together.',
    targetSkillId: 'linear-systems',
    grade: 8,
  },
  {
    id: 'quadratic-equations',
    name: 'Quadratic equations',
    subject: 'Algebra',
    blurb: 'Solve equations like x² − 3x − 10 = 0 with confidence.',
    targetSkillId: 'quadratic-equations',
    grade: 9,
  },
  {
    id: 'rational-expressions',
    name: 'Rational expressions',
    subject: 'Advanced Algebra',
    blurb: 'Simplify algebraic fractions by factoring, not cancelling terms.',
    targetSkillId: 'rational-expressions',
    grade: 9,
  },
];

/** One diagnostic question per skill. */
export const QUESTIONS: Question[] = [
  {
    id: 'q-number-sense',
    skillId: 'number-sense',
    prompt: 'What is the least common multiple of 6 and 8?',
    options: ['2', '14', '24', '48'],
    correctIndex: 2,
    explanation: 'Multiples of 6 are 6, 12, 18, 24. Multiples of 8 are 8, 16, 24. The first common multiple is 24.',
  },
  {
    id: 'q-order-of-operations',
    skillId: 'order-of-operations',
    prompt: 'Evaluate: 12 − 3 × 2 + 4 ÷ 2',
    options: ['2', '8', '10', '15'],
    correctIndex: 1,
    explanation: 'Multiply and divide first: 12 − 6 + 2. Then work left to right: 8.',
  },
  {
    id: 'q-fractions',
    skillId: 'fractions',
    prompt: 'Compute: 3/4 + 2/3',
    options: ['5/7', '5/12', '17/12', '1 1/3'],
    correctIndex: 2,
    explanation: 'Rewrite with denominator 12: 9/12 + 8/12 = 17/12. Do not add the denominators.',
  },
  {
    id: 'q-integers',
    skillId: 'integers',
    prompt: 'Compute: −5 + 8 − (−3)',
    options: ['−10', '0', '6', '16'],
    correctIndex: 2,
    explanation: 'Subtracting −3 is the same as adding 3. So −5 + 8 + 3 = 6.',
  },
  {
    id: 'q-exponents',
    skillId: 'exponents',
    prompt: 'Simplify: 2³ × 2²',
    options: ['16', '32', '64', '4⁵'],
    correctIndex: 1,
    explanation: 'Same base, so add the exponents: 2⁵ = 32.',
  },
  {
    id: 'q-ratios',
    skillId: 'ratios',
    prompt: 'If 3 notebooks cost 12, how much do 5 notebooks cost at the same rate?',
    options: ['15', '18', '20', '24'],
    correctIndex: 2,
    explanation: 'One notebook costs 12 ÷ 3 = 4. Five cost 4 × 5 = 20.',
  },
  {
    id: 'q-percentages',
    skillId: 'percentages',
    prompt: 'A jacket costs 40. It is discounted by 15%. What is the new price?',
    options: ['6', '25', '34', '46'],
    correctIndex: 2,
    explanation: '15% of 40 is 6. Subtract the discount from the original price: 40 − 6 = 34.',
  },
  {
    id: 'q-algebraic-expressions',
    skillId: 'algebraic-expressions',
    prompt: 'Simplify: 3(2x − 4) + 5x',
    options: ['11x − 12', '11x + 12', '11x − 4', '6x − 4'],
    correctIndex: 0,
    explanation: 'Distribute: 6x − 12 + 5x. Combine like terms: 11x − 12.',
  },
  {
    id: 'q-linear-equations',
    skillId: 'linear-equations',
    prompt: 'Solve for x: 4x − 7 = 2x + 5',
    options: ['1', '2', '6', '4'],
    correctIndex: 2,
    explanation: 'Subtract 2x from both sides: 2x − 7 = 5. Add 7: 2x = 12. Divide by 2: x = 6.',
  },
  {
    id: 'q-polynomials',
    skillId: 'polynomials',
    prompt: 'Expand: (x + 3)(x − 2)',
    options: ['x² − x − 6', 'x² + x − 6', 'x² + 5x − 6', 'x² − 6'],
    correctIndex: 1,
    explanation: 'Multiply each pair of terms: x² − 2x + 3x − 6 = x² + x − 6.',
  },
  {
    id: 'q-factoring',
    skillId: 'factoring',
    prompt: 'Factor: x² − 5x + 6',
    options: ['(x + 2)(x + 3)', '(x − 1)(x − 6)', '(x − 2)(x − 3)', '(x + 6)(x − 1)'],
    correctIndex: 2,
    explanation: 'Find two numbers that multiply to 6 and add to −5: −2 and −3.',
  },
  {
    id: 'q-linear-systems',
    skillId: 'linear-systems',
    prompt: 'Solve: x + y = 7 and x − y = 1',
    options: ['x = 3, y = 4', 'x = 4, y = 3', 'x = 5, y = 2', 'x = 7, y = 0'],
    correctIndex: 1,
    explanation: 'Add the equations to get 2x = 8, so x = 4. Then y = 7 − 4 = 3.',
  },
  {
    id: 'q-quadratic-equations',
    skillId: 'quadratic-equations',
    prompt: 'Solve: x² − 3x − 10 = 0',
    options: ['x = −5 or x = 2', 'x = 5 or x = −2', 'x = 5 or x = 2', 'x = −5 or x = −2'],
    correctIndex: 1,
    explanation: 'Factor as (x − 5)(x + 2) = 0. So x = 5 or x = −2.',
  },
  {
    id: 'q-rational-expressions',
    skillId: 'rational-expressions',
    prompt: 'Simplify: (x² − 4) / (x − 2), where x ≠ 2',
    options: ['x − 2', 'x + 2', 'x² − 2', '1 / (x + 2)'],
    correctIndex: 1,
    explanation: 'Factor the numerator: (x − 2)(x + 2). Cancel (x − 2) to get x + 2.',
  },
];
