# Rootcause: honest evaluation and validation plan

## Current prototype status

Rootcause is an early educational prototype. It demonstrates a deterministic prerequisite-graph workflow across mathematics, biology, physics, chemistry, English language, and computer science.

The current prototype can:
- let a learner choose a curriculum topic;
- select diagnostic questions for that topic and its prerequisite closure;
- score submitted answers on the server;
- identify candidate gaps and trace a prerequisite path;
- show a colour-coded skill map, question review, and curated study tips;
- optionally rewrite hints with an AI provider.

The curriculum now contains 29 skills and 20 topic entry points. Mathematics retains one question per skill. The five added subject areas currently have two questions per skill. The question bank is curated by the project author and has not been reviewed or calibrated by a panel of subject educators.

## What we have not demonstrated

We have not yet run a study with real learners or teachers. Therefore we do not know:
- whether the questions reliably measure the intended skill;
- whether a wrong answer reflects a misconception, a reading issue, a careless mistake, or unfamiliar wording;
- how often the graph selects the correct earliest prerequisite gap;
- whether the suggested study plan improves understanding;
- whether learners retain that understanding after a delay;
- whether the curriculum aligns with each learner's local syllabus or grade expectations.

Unit tests demonstrate that the software follows its programmed rules. They are not evidence of educational effectiveness. A provisional root-cause label must not be presented as a confirmed diagnosis.

## Known product gaps

1. **Small curriculum sample.** Six subject areas are represented, but coverage is shallow and is not a complete school curriculum.
2. **Limited diagnostic evidence.** Mathematics has one item per skill; the other subject areas have two. These counts are too small to establish mastery or diagnose misconceptions confidently.
3. **No adaptive retest.** The app does not yet create a fresh, unseen assessment after a learner studies a recommended skill.
4. **No mastery history.** Study-plan completion and changes in understanding are not persisted as a learner progress record.
5. **No educator review workflow.** Teachers cannot review, correct, or approve a proposed root cause in the product.
6. **No account-based roles.** Shared result URLs are bearer links. Student ownership, teacher permissions, and class-level access controls are not implemented.
7. **No field validation.** No learner pilot, teacher review study, accessibility study, or measured learning-gain evaluation has been completed.
8. **No confirmed production evidence.** A successful local or CI build does not by itself establish that the live Neon configuration, production deployment, and access controls work end to end.

## Proposed evaluation study

This is a proposed protocol, not a report of completed research.

### Phase 1: educator content review

- Invite subject teachers to review a small sample of questions, prerequisite edges, explanations, and grade labels.
- Ask reviewers to identify ambiguous wording, incorrect content, missing prerequisites, and distractors that do not represent plausible misconceptions.
- Record each proposed correction and its reviewer rationale.
- Do not publish an item as validated merely because it passes a software test.

### Phase 2: formative usability pilot

- Recruit a small, voluntary group of learners with appropriate school and parent/guardian consent where required.
- Explain what data is collected, why it is collected, and how participants can withdraw.
- Avoid collecting names, contact details, sensitive records, or unnecessary demographic information.
- Observe whether learners understand the questions, map legend, provisional wording, and study plan.
- Record completion problems and confusing interactions without treating this small pilot as proof of impact.

### Phase 3: diagnostic agreement

- Ask educators to independently review a sample of anonymised learner responses and identify likely prerequisite gaps.
- Compare the system's candidate root with educator judgements.
- Report agreement, precision, false-positive cases, unanswered rates, and cases where the available evidence is insufficient.
- Review disagreements rather than silently changing labels to improve a headline score.

### Phase 4: learning and retest

- Add a remediation step with a short explanation and worked example.
- Generate a new assessment using unseen questions that test the same skill in a different way.
- Compare pre- and post-remediation performance, while clearly reporting sample size and limitations.
- Where feasible, repeat a short check after a delay to explore retention.
- Do not claim causation from a small uncontrolled pilot.

### Phase 5: accessibility and reliability

- Test keyboard-only navigation, screen-reader labels, contrast, responsive layouts, and readable question formatting.
- Test API validation, duplicate answers, missing answers, rate limits, storage failure, and result-link access.
- Before using class data, implement authenticated student ownership and explicit teacher authorization.

## Metrics to report

| Area | Metric | Why it matters |
| --- | --- | --- |
| Content quality | Educator review agreement and item correction rate | Checks whether the curriculum is accurate and clear |
| Diagnostic quality | Agreement with educator-reviewed candidate gaps | Checks whether graph output is useful |
| Reliability | False-positive candidate-gap rate | Measures how often the app suggests an unsupported gap |
| Usability | Completion rate and question-level abandonment | Finds friction in the diagnostic experience |
| Learning | Pre/post performance on unseen parallel questions | Tests whether remediation is associated with improvement |
| Retention | Delayed retest performance | Checks whether improvement persists |
| Accessibility | Critical issues found in keyboard and screen-reader testing | Checks whether learners can use the prototype |

Every report should include the number of participants, recruitment method, assessment version, missing data, and limitations. Do not publish invented metrics or imply that a prototype test is a validated educational study.

## Prioritised build plan

1. Have educators review the existing six-subject sample and correct content issues.
2. Add more items per skill, including misconception-specific distractors and varied question formats.
3. Implement remediation completion and unseen-question retesting.
4. Persist attempts and skill evidence with privacy-conscious data minimisation.
5. Add student accounts and explicit teacher permissions before class analytics.
6. Run and publish the formative evaluation described above.
7. Expand curriculum depth based on educator review and evidence, not topic count alone.
