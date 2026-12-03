import { GAME_MODES } from "./schema.js";

/**
 * Fisher-Yates shuffle (non-mutating)
 */
export function shuffleArray(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * 1. Initialize a new SkillSprint session
 */
export function createGameSession(allQuestions, { topic = "All", mode = "All", limit = 10 } = {}) {
  let filtered = allQuestions;

  if (topic !== "All") {
    filtered = filtered.filter((q) => q.topic === topic);
  }
  if (mode !== "All") {
    filtered = filtered.filter((q) => q.mode === mode);
  }

  const selected = shuffleArray(filtered).slice(0, limit).map((q) => {
    if (q.mode === GAME_MODES.SEQUENCE) {
      const indexedOptions = q.options.map((text, originalIdx) => ({ text, originalIdx }));
      return {
        ...q,
        shuffledSequence: shuffleArray(indexedOptions)
      };
    }
    return q;
  });

  return {
    questions: selected,
    currentIndex: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    history: [],
    isComplete: selected.length === 0
  };
}

/**
 * 2. Compute streak multiplier and XP earned for a single question
 */
export function calculatePoints(isCorrect, timeLeftSeconds, currentStreak) {
  if (!isCorrect) {
    return {
      pointsEarned: 0,
      newStreak: 0,
      multiplier: 1
    };
  }

  const newStreak = currentStreak + 1;
  let multiplier = 1;
  if (newStreak >= 5) multiplier = 2;
  else if (newStreak >= 3) multiplier = 1.5;

  const baseXP = 100;
  const speedBonus = Math.max(0, Math.floor(timeLeftSeconds)) * 5;
  const pointsEarned = Math.round((baseXP + speedBonus) * multiplier);

  return {
    pointsEarned,
    newStreak,
    multiplier
  };
}

/**
 * 3. Submit an answer for the current question and return updated state + feedback
 */
export function submitAnswer(session, userAnswer, timeLeftSeconds = 0) {
  if (session.isComplete) return { nextSession: session, feedback: null };

  const currentQ = session.questions[session.currentIndex];
  let isCorrect = false;

  if (userAnswer !== null && userAnswer !== undefined) {
    if (currentQ.mode === GAME_MODES.SEQUENCE) {
      isCorrect =
        Array.isArray(userAnswer) &&
        userAnswer.length === currentQ.correctAnswer.length &&
        userAnswer.every((val, idx) => val === currentQ.correctAnswer[idx]);
    } else {
      isCorrect = userAnswer === currentQ.correctAnswer;
    }
  }

  const { pointsEarned, newStreak, multiplier } = calculatePoints(
    isCorrect,
    timeLeftSeconds,
    session.streak
  );

  const record = {
    questionId: currentQ.id,
    topic: currentQ.topic,
    subtopic: currentQ.subtopic,
    mode: currentQ.mode,
    isCorrect,
    pointsEarned,
    timeLeftSeconds
  };

  const nextIndex = session.currentIndex + 1;
  const isComplete = nextIndex >= session.questions.length;

  const nextSession = {
    ...session,
    currentIndex: nextIndex,
    score: session.score + pointsEarned,
    streak: newStreak,
    maxStreak: Math.max(session.maxStreak, newStreak),
    history: [...session.history, record],
    isComplete
  };

  const feedback = {
    isCorrect,
    pointsEarned,
    multiplier,
    streak: newStreak,
    correctAnswer: currentQ.correctAnswer,
    explanation: currentQ.explanation
  };

  return { nextSession, feedback };
}

/**
 * 4. Generate end-of-game Mastery Summary, Badges & Weakest Subtopic
 */
export function generateMasteryReport(session) {
  const total = session.history.length;
  if (total === 0) {
    return {
      totalXP: 0,
      accuracy: 0,
      correctCount: 0,
      totalQuestions: 0,
      maxStreak: 0,
      subtopicBreakdown: [],
      weakestSubtopic: null,
      badges: []
    };
  }

  const correctCount = session.history.filter((h) => h.isCorrect).length;
  const accuracy = Math.round((correctCount / total) * 100);

  const subtopicMap = {};
  for (const item of session.history) {
    if (!subtopicMap[item.subtopic]) {
      subtopicMap[item.subtopic] = { subtopic: item.subtopic, correct: 0, total: 0 };
    }
    subtopicMap[item.subtopic].total += 1;
    if (item.isCorrect) subtopicMap[item.subtopic].correct += 1;
  }

  const subtopicBreakdown = Object.values(subtopicMap).map((entry) => ({
    ...entry,
    accuracy: Math.round((entry.correct / entry.total) * 100)
  }));

  const sortedByAccuracy = [...subtopicBreakdown].sort((a, b) => a.accuracy - b.accuracy);
  const weakestSubtopic =
    sortedByAccuracy.length > 0 && sortedByAccuracy[0].accuracy < 80
      ? sortedByAccuracy[0]
      : null;

  const badges = [];
  if (accuracy === 100) badges.push({ id: "flawless", label: "Flawless Run (100%)" });
  if (session.maxStreak >= 5) badges.push({ id: "unstoppable", label: "5x Unstoppable Streak" });
  else if (session.maxStreak >= 3) badges.push({ id: "hot_streak", label: "3x Hot Streak" });

  const avgTimeLeft =
    session.history.reduce((sum, h) => sum + (h.isCorrect ? h.timeLeftSeconds : 0), 0) /
    Math.max(1, correctCount);
  if (correctCount >= 3 && avgTimeLeft >= 10) {
    badges.push({ id: "speed_demon", label: "Speed Demon" });
  }

  return {
    totalXP: session.score,
    accuracy,
    correctCount,
    totalQuestions: total,
    maxStreak: session.maxStreak,
    subtopicBreakdown,
    weakestSubtopic,
    badges
  };
}