/**
 * Curated curriculum content for Rootcause.
 *
 * The module defines a curated prerequisite graph across six subject areas.
 * Mathematics currently has one question per skill; newer subject areas have
 * two checks per skill. Content lives in code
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
  "cell-structure": {
    "id": "cell-structure",
    "name": "Cell structure",
    "short": "Cells",
    "grade": 7,
    "description": "Identify the main parts of plant and animal cells and explain their basic functions.",
    "tip": "Connect each cell structure to its job: the membrane controls entry and exit, the nucleus stores instructions, and the cytoplasm is where many reactions happen.",
    "why": "Understanding cells is the foundation for tissues, organs, genetics, and life processes.",
    "prerequisites": []
  },
  "cells-and-tissues": {
    "id": "cells-and-tissues",
    "name": "Cells and tissues",
    "short": "Tissues",
    "grade": 8,
    "description": "Explain how specialised cells work together to form tissues.",
    "tip": "Start with the specialised cell, identify its job, then explain how groups of similar cells cooperate as a tissue.",
    "why": "Tissues are the building blocks of organs and body systems.",
    "prerequisites": [
      "cell-structure"
    ]
  },
  "human-body-systems": {
    "id": "human-body-systems",
    "name": "Human body systems",
    "short": "Body systems",
    "grade": 9,
    "description": "Describe how major human body systems work together to support life.",
    "tip": "Trace a process such as breathing or digestion step by step, and name the organs involved at each stage.",
    "why": "Understanding interactions between systems helps explain health, movement, nutrition, and homeostasis.",
    "prerequisites": [
      "cells-and-tissues"
    ]
  },
  "measurement-units": {
    "id": "measurement-units",
    "name": "Measurement and units",
    "short": "Measurement",
    "grade": 7,
    "description": "Choose suitable units and convert common metric measurements.",
    "tip": "Write the starting unit and target unit first. Use the metric scale to decide whether to multiply or divide by ten.",
    "why": "Reliable measurement is needed before describing motion, forces, energy, or experiments.",
    "prerequisites": []
  },
  "motion-speed": {
    "id": "motion-speed",
    "name": "Motion and speed",
    "short": "Motion",
    "grade": 8,
    "description": "Calculate speed from distance and time and interpret simple motion data.",
    "tip": "Use speed = distance ÷ time. Check that the units match the distance and time you were given.",
    "why": "Motion is a foundation for studying forces, acceleration, and mechanics.",
    "prerequisites": [
      "measurement-units"
    ]
  },
  "forces-motion": {
    "id": "forces-motion",
    "name": "Forces and motion",
    "short": "Forces",
    "grade": 9,
    "description": "Explain how balanced and unbalanced forces affect an object's motion.",
    "tip": "Draw or list the forces acting on the object. Compare their directions and sizes before deciding whether motion changes.",
    "why": "Forces explain changes in motion and support later work in energy and engineering.",
    "prerequisites": [
      "motion-speed"
    ]
  },
  "matter-states": {
    "id": "matter-states",
    "name": "States of matter",
    "short": "Matter",
    "grade": 7,
    "description": "Compare solids, liquids, and gases using particle arrangement and movement.",
    "tip": "Think about how closely packed the particles are and how freely they move in each state.",
    "why": "Particle models explain changes of state, mixtures, and many chemical processes.",
    "prerequisites": []
  },
  "atoms-elements": {
    "id": "atoms-elements",
    "name": "Atoms and elements",
    "short": "Atoms",
    "grade": 8,
    "description": "Describe atoms and distinguish elements from compounds and mixtures.",
    "tip": "An element contains one type of atom. A compound contains different elements chemically joined.",
    "why": "Atomic structure is essential for understanding the periodic table and chemical reactions.",
    "prerequisites": [
      "matter-states"
    ]
  },
  "chemical-reactions": {
    "id": "chemical-reactions",
    "name": "Chemical reactions",
    "short": "Reactions",
    "grade": 9,
    "description": "Recognise simple chemical reactions and interpret basic word equations.",
    "tip": "Identify the reactants before the arrow and the products after it. Remember that atoms are rearranged, not created or destroyed.",
    "why": "Chemical reactions underpin materials science, biology, environmental science, and everyday chemistry.",
    "prerequisites": [
      "atoms-elements"
    ]
  },
  "sentence-structure": {
    "id": "sentence-structure",
    "name": "Sentence structure",
    "short": "Sentences",
    "grade": 6,
    "description": "Identify subjects, verbs, and complete sentences.",
    "tip": "Find who or what the sentence is about, then identify the verb. Check that the thought is complete.",
    "why": "Sentence structure supports clear writing, reading comprehension, and communication.",
    "prerequisites": []
  },
  "punctuation-clauses": {
    "id": "punctuation-clauses",
    "name": "Punctuation and clauses",
    "short": "Punctuation",
    "grade": 7,
    "description": "Use basic punctuation to separate clauses and make meaning clear.",
    "tip": "Read the sentence aloud, identify each complete clause, and choose punctuation that shows how the ideas connect.",
    "why": "Punctuation and clauses help readers follow complex ideas without changing their intended meaning.",
    "prerequisites": [
      "sentence-structure"
    ]
  },
  "reading-inference": {
    "id": "reading-inference",
    "name": "Reading comprehension and inference",
    "short": "Inference",
    "grade": 8,
    "description": "Use evidence from a text to infer meaning that is not stated directly.",
    "tip": "Separate what the text says from what you infer. Point to a phrase or detail that supports each inference.",
    "why": "Inference is central to critical reading, evaluating arguments, and learning across subjects.",
    "prerequisites": [
      "sentence-structure",
      "punctuation-clauses"
    ]
  },
  "algorithms-sequences": {
    "id": "algorithms-sequences",
    "name": "Algorithms and sequences",
    "short": "Algorithms",
    "grade": 6,
    "description": "Describe a finite sequence of steps that solves a simple problem.",
    "tip": "Break the task into small, ordered instructions. Test the sequence with a simple example and check whether every step is necessary.",
    "why": "Algorithms are the foundation of programming and computational problem-solving.",
    "prerequisites": []
  },
  "variables-data": {
    "id": "variables-data",
    "name": "Variables and data",
    "short": "Variables",
    "grade": 7,
    "description": "Explain how variables store values and how common data types represent information.",
    "tip": "Treat a variable as a named container. Track how its value changes after each assignment.",
    "why": "Variables and data representation are needed for calculations, decisions, and larger programs.",
    "prerequisites": [
      "algorithms-sequences"
    ]
  },
  "conditionals-loops": {
    "id": "conditionals-loops",
    "name": "Conditionals and loops",
    "short": "Control flow",
    "grade": 8,
    "description": "Trace simple conditional statements and repeated instructions.",
    "tip": "For a condition, evaluate whether it is true or false. For a loop, track each repetition and the condition that stops it.",
    "why": "Control flow lets programs respond to input and repeat work without duplicating instructions.",
    "prerequisites": [
      "variables-data"
    ]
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

  { id: "cell-structure", name: "Cell structure", subject: "Biology", blurb: "Identify the parts of a cell and what they do.", targetSkillId: "cell-structure", grade: 7 },
  { id: "cells-and-tissues", name: "Cells and tissues", subject: "Biology", blurb: "Understand how specialised cells form tissues.", targetSkillId: "cells-and-tissues", grade: 8 },
  { id: "human-body-systems", name: "Human body systems", subject: "Biology", blurb: "Explore how body systems work together.", targetSkillId: "human-body-systems", grade: 9 },
  { id: "measurement-units", name: "Measurement and units", subject: "Physics", blurb: "Build confidence with metric units and measurement.", targetSkillId: "measurement-units", grade: 7 },
  { id: "motion-speed", name: "Motion and speed", subject: "Physics", blurb: "Use distance and time to understand speed.", targetSkillId: "motion-speed", grade: 8 },
  { id: "forces-motion", name: "Forces and motion", subject: "Physics", blurb: "Understand how forces change movement.", targetSkillId: "forces-motion", grade: 9 },
  { id: "matter-states", name: "States of matter", subject: "Chemistry", blurb: "Compare solids, liquids, and gases using particle ideas.", targetSkillId: "matter-states", grade: 7 },
  { id: "atoms-elements", name: "Atoms and elements", subject: "Chemistry", blurb: "Understand atoms, elements, compounds, and mixtures.", targetSkillId: "atoms-elements", grade: 8 },
  { id: "chemical-reactions", name: "Chemical reactions", subject: "Chemistry", blurb: "Recognise reactants, products, and simple reactions.", targetSkillId: "chemical-reactions", grade: 9 },
  { id: "sentence-structure", name: "Sentence structure", subject: "English Language", blurb: "Build complete sentences and identify their parts.", targetSkillId: "sentence-structure", grade: 6 },
  { id: "punctuation-clauses", name: "Punctuation and clauses", subject: "English Language", blurb: "Use punctuation to make relationships between ideas clear.", targetSkillId: "punctuation-clauses", grade: 7 },
  { id: "reading-inference", name: "Reading comprehension and inference", subject: "English Language", blurb: "Read carefully and support inferences with evidence.", targetSkillId: "reading-inference", grade: 8 },
  { id: "algorithms-sequences", name: "Algorithms and sequences", subject: "Computer Science", blurb: "Break a problem into clear, ordered instructions.", targetSkillId: "algorithms-sequences", grade: 6 },
  { id: "variables-data", name: "Variables and data", subject: "Computer Science", blurb: "Understand how programs store and represent information.", targetSkillId: "variables-data", grade: 7 },
  { id: "conditionals-loops", name: "Conditionals and loops", subject: "Computer Science", blurb: "Trace decisions and repetition in simple programs.", targetSkillId: "conditionals-loops", grade: 8 },
];

/** Curated diagnostic question bank. Some skills have multiple checks. */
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
  { id: "q-cell-structure-1", skillId: "cell-structure", prompt: "Which cell structure controls what enters and leaves the cell?", options: ["Cell membrane","Nucleus","Cytoplasm","Cell wall"], correctIndex: 0, explanation: "The cell membrane regulates what enters and leaves the cell." },
  { id: "q-cell-structure-2", skillId: "cell-structure", prompt: "Which structure contains most of the cell's genetic instructions?", options: ["Vacuole","Nucleus","Cell membrane","Chloroplast"], correctIndex: 1, explanation: "The nucleus contains most of the cell's genetic material." },
  { id: "q-cells-tissues-1", skillId: "cells-and-tissues", prompt: "A group of similar specialised cells working together forms a…", options: ["Tissue","Molecule","System","Population"], correctIndex: 0, explanation: "A tissue is a group of similar cells performing a shared function." },
  { id: "q-cells-tissues-2", skillId: "cells-and-tissues", prompt: "Which sequence goes from simpler to more complex in a human body?", options: ["Organ → cell → tissue","Cell → tissue → organ","Tissue → cell → organ","Cell → organ → atom"], correctIndex: 1, explanation: "Cells form tissues, tissues form organs, and organs work in systems." },
  { id: "q-body-systems-1", skillId: "human-body-systems", prompt: "Which two systems work together to deliver oxygen around the body?", options: ["Digestive and skeletal","Respiratory and circulatory","Nervous and muscular","Urinary and digestive"], correctIndex: 1, explanation: "The respiratory system brings oxygen into the body; the circulatory system transports it." },
  { id: "q-body-systems-2", skillId: "human-body-systems", prompt: "What is one main role of the digestive system?", options: ["Pump blood","Break food into absorbable nutrients","Send electrical signals","Support the body framework"], correctIndex: 1, explanation: "The digestive system breaks food down so nutrients can be absorbed." },
  { id: "q-measurement-1", skillId: "measurement-units", prompt: "How many centimetres are in 2 metres?", options: ["20","200","2000","0.2"], correctIndex: 1, explanation: "One metre is 100 centimetres, so 2 metres is 200 centimetres." },
  { id: "q-measurement-2", skillId: "measurement-units", prompt: "Which unit is most suitable for measuring the mass of an apple?", options: ["Kilometres","Litres","Grams","Seconds"], correctIndex: 2, explanation: "Grams are a suitable metric unit for the mass of a small object." },
  { id: "q-motion-1", skillId: "motion-speed", prompt: "A cyclist travels 60 metres in 10 seconds. What is the average speed?", options: ["6 m/s","10 m/s","50 m/s","600 m/s"], correctIndex: 0, explanation: "Speed equals distance divided by time: 60 ÷ 10 = 6 m/s." },
  { id: "q-motion-2", skillId: "motion-speed", prompt: "A runner covers 100 metres in 20 seconds. Which calculation gives the speed?", options: ["100 + 20","100 × 20","100 ÷ 20","20 ÷ 100"], correctIndex: 2, explanation: "Average speed is distance divided by time." },
  { id: "q-forces-1", skillId: "forces-motion", prompt: "If the forces on a stationary object are balanced, what happens to its motion?", options: ["It must speed up","It remains at rest","It must turn","It disappears"], correctIndex: 1, explanation: "Balanced forces mean there is no resultant force, so a stationary object stays at rest." },
  { id: "q-forces-2", skillId: "forces-motion", prompt: "What happens when an unbalanced force acts on an object?", options: ["Its motion can change","Its mass becomes zero","Gravity stops","Its colour changes"], correctIndex: 0, explanation: "A non-zero resultant force causes a change in motion." },
  { id: "q-matter-1", skillId: "matter-states", prompt: "In which state are particles usually closely packed and able to vibrate in fixed positions?", options: ["Gas","Liquid","Solid","Plasma"], correctIndex: 2, explanation: "Solid particles are closely packed and vibrate around fixed positions." },
  { id: "q-matter-2", skillId: "matter-states", prompt: "What is the change from liquid to gas called?", options: ["Freezing","Condensation","Evaporation","Melting"], correctIndex: 2, explanation: "Evaporation is the change from liquid to gas at the surface." },
  { id: "q-atoms-1", skillId: "atoms-elements", prompt: "An element is made from…", options: ["One type of atom","Only liquids","Two or more mixtures","One type of molecule always"], correctIndex: 0, explanation: "An element contains only one type of atom." },
  { id: "q-atoms-2", skillId: "atoms-elements", prompt: "Water is a compound because it…", options: ["Contains only oxygen","Has hydrogen and oxygen chemically joined","Is a mixture of gases","Has no atoms"], correctIndex: 1, explanation: "Water contains hydrogen and oxygen atoms chemically bonded together." },
  { id: "q-reactions-1", skillId: "chemical-reactions", prompt: "In a word equation, where are the products written?", options: ["Before the arrow","After the arrow","Above the title","Inside the plus sign"], correctIndex: 1, explanation: "Reactants are written before the arrow and products after it." },
  { id: "q-reactions-2", skillId: "chemical-reactions", prompt: "What happens to atoms during an ordinary chemical reaction?", options: ["They are rearranged","They are destroyed","They turn into energy only","They vanish"], correctIndex: 0, explanation: "Chemical reactions rearrange atoms into new combinations." },
  { id: "q-sentences-1", skillId: "sentence-structure", prompt: "Which option is a complete sentence?", options: ["Because the rain stopped","The student finished the assignment.","Running through the park","After the lesson"], correctIndex: 1, explanation: "A complete sentence expresses a complete thought with a subject and a predicate." },
  { id: "q-sentences-2", skillId: "sentence-structure", prompt: "In 'The curious child opened the box', which word is the main verb?", options: ["curious","child","opened","box"], correctIndex: 2, explanation: "'Opened' is the action verb in the sentence." },
  { id: "q-punctuation-1", skillId: "punctuation-clauses", prompt: "Which punctuation mark normally ends a direct question?", options: ["Full stop","Comma","Question mark","Colon"], correctIndex: 2, explanation: "A direct question normally ends with a question mark." },
  { id: "q-punctuation-2", skillId: "punctuation-clauses", prompt: "Which sentence uses a comma correctly to introduce a contrasting clause?", options: ["I wanted to go, but it was raining.","I wanted, to go but it was raining.","I, wanted to go but it was raining.","I wanted to go but, it was raining."], correctIndex: 0, explanation: "The comma before 'but' separates two independent clauses." },
  { id: "q-inference-1", skillId: "reading-inference", prompt: "A character enters with a dripping umbrella and wet shoes. What is the best supported inference?", options: ["It has been raining","The character is hungry","The room is cold","The character is late"], correctIndex: 0, explanation: "The wet umbrella and shoes are evidence that the character has been in the rain." },
  { id: "q-inference-2", skillId: "reading-inference", prompt: "What makes an inference strong?", options: ["It is the most dramatic idea","It is supported by details in the text","It repeats the title","It ignores the passage"], correctIndex: 1, explanation: "A strong inference is a reasonable conclusion supported by textual evidence." },
  { id: "q-algorithms-1", skillId: "algorithms-sequences", prompt: "What is an algorithm?", options: ["A sequence of steps for solving a problem","A computer screen","A type of battery","A random collection of words"], correctIndex: 0, explanation: "An algorithm is an ordered set of instructions for completing a task." },
  { id: "q-algorithms-2", skillId: "algorithms-sequences", prompt: "Why should an algorithm's steps be unambiguous?", options: ["So different people or computers can follow them consistently","So it can have no ending","So steps can be skipped at random","So it uses more words"], correctIndex: 0, explanation: "Unambiguous steps make the process repeatable and predictable." },
  { id: "q-variables-1", skillId: "variables-data", prompt: "In a program, what is a variable commonly used for?", options: ["Storing a value that a program can use","Displaying only pictures","Connecting a keyboard physically","Deleting every instruction"], correctIndex: 0, explanation: "A variable is a named place to store a value used by a program." },
  { id: "q-variables-2", skillId: "variables-data", prompt: "If x starts at 4 and the program sets x = x + 3, what is x afterwards?", options: ["1","4","7","12"], correctIndex: 2, explanation: "The previous value of x is 4, so adding 3 stores 7." },
  { id: "q-control-1", skillId: "conditionals-loops", prompt: "What does an if statement do?", options: ["Repeats forever","Chooses whether to run code based on a condition","Stores a file","Changes the computer's hardware"], correctIndex: 1, explanation: "An if statement runs a block when its condition is true." },
  { id: "q-control-2", skillId: "conditionals-loops", prompt: "A loop repeats while a condition is true. What should a well-designed loop eventually do?", options: ["Make no progress","Change relevant state so it can stop when appropriate","Ignore its condition","Delete its own source code"], correctIndex: 1, explanation: "A loop needs a clear stopping condition and progress toward it to avoid unintended endless repetition." },
];
