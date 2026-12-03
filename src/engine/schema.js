/**
 * Standard Question Schema for SkillSprint
 * Every question across all topics and modes MUST follow this structure.
 */

export const GAME_MODES = {
  SPRINT: "sprint",     // Timed 4-option MCQ
  BUG: "bug",           // Spot the buggy line / fix in a code snippet
  SEQUENCE: "sequence"  // Arrange shuffled steps into the right order
};

export const TOPICS = ["Python", "Data Science", "Web Development", "SQL & Logic"];

/**
 * Sample valid question objects for each mode (Aryan can copy-paste & expand this in questions.json)
 */
export const SAMPLE_QUESTIONS = [
  {
    id: "py_01",
    topic: "Python",
    subtopic: "List Comprehensions",
    mode: GAME_MODES.SPRINT,
    prompt: "What does [x * 2 for x in range(3)] evaluate to?",
    codeSnippet: null,
    options: ["[0, 2, 4]", "[2, 4, 6]", "[0, 1, 2]", "[1, 2, 3]"],
    correctAnswer: 0,
    explanation: "range(3) yields 0, 1, and 2. Multiplying each by 2 produces [0, 2, 4]."
  },
  {
    id: "py_02",
    topic: "Python",
    subtopic: "Functions & Mutability",
    mode: GAME_MODES.BUG,
    prompt: "Which line causes a bug when calling add_item(5) multiple times?",
    codeSnippet: [
      "1: def add_item(val, items=[]):",
      "2:     items.append(val)",
      "3:     return items"
    ].join("\n"),
    options: [
      "Line 1: Mutable default list [] is shared across calls",
      "Line 2: .append() does not return anything",
      "Line 3: Cannot return a list from a function",
      "No bug: It creates a fresh list each time"
    ],
    correctAnswer: 0,
    explanation: "Default mutable arguments in Python are evaluated once at function definition, retaining state across calls."
  },
  {
    id: "ds_01",
    topic: "Data Science",
    subtopic: "ML Pipeline Order",
    mode: GAME_MODES.SEQUENCE,
    prompt: "Arrange these machine learning workflow steps in the proper order:",
    codeSnippet: null,
    options: [
      "Split dataset into train and test sets",
      "Fit scaler/preprocessor on training data only",
      "Train the model on preprocessed training data",
      "Evaluate predictions on the unseen test set"
    ],
    correctAnswer: [0, 1, 2, 3],
    explanation: "Splitting before scaling prevents data leakage from the test set into the training pipeline."
  }
];

/**
 * Validates that a question object matches the SkillSprint schema
 */
export function validateQuestion(q) {
  if (!q || typeof q !== "object") return false;
  const hasBasicFields =
    q.id &&
    q.topic &&
    q.subtopic &&
    q.mode &&
    q.prompt &&
    Array.isArray(q.options) &&
    q.explanation;

  if (!hasBasicFields || q.options.length < 2) return false;

  if (q.mode === GAME_MODES.SEQUENCE) {
    return Array.isArray(q.correctAnswer) && q.correctAnswer.length === q.options.length;
  }
  return typeof q.correctAnswer === "number" && q.correctAnswer >= 0 && q.correctAnswer < q.options.length;
}