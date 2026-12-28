import type { LevelInfo, SessionProgressState } from '../types/app';

/**
 * STRICT SESSION-ONLY STORAGE
 * Uses ONLY `window.sessionStorage` (never localStorage, IndexedDB, cookies, or any backend API).
 * All data automatically clears when the browser tab session ends.
 */
export const SESSION_STORAGE_KEY = 'kannada_mitra_session_v1';
export const MAX_HEARTS = 5;

const LEVEL_THRESHOLDS = [
  { level: 1, title: 'Beginner', kannadaTitle: 'ಆರಂಭಿಕ', minXp: 0, nextXp: 60 },
  { level: 2, title: 'Explorer', kannadaTitle: 'ಅನ್ವೇಷಕ', minXp: 60, nextXp: 150 },
  { level: 3, title: 'Conversationalist', kannadaTitle: 'ಸಂಭಾಷಣಾಕಾರ', minXp: 150, nextXp: 280 },
  { level: 4, title: 'Storyteller', kannadaTitle: 'ಕಥೆಗಾರ', minXp: 280, nextXp: 450 },
  { level: 5, title: 'Kannada Scholar', kannadaTitle: 'ಕನ್ನಡ ಪಂಡಿತ', minXp: 450, nextXp: 700 },
];

export function getLevelInfo(xp: number): LevelInfo {
  let current = LEVEL_THRESHOLDS[0];
  for (const tier of LEVEL_THRESHOLDS) {
    if (xp >= tier.minXp) {
      current = tier;
    }
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const progressPercent = Math.min(100, Math.round(((xp - current.minXp) / span) * 100));

  return {
    level: current.level,
    title: current.title,
    kannadaTitle: current.kannadaTitle,
    minXp: current.minXp,
    nextXp: current.nextXp,
    progressPercent,
  };
}

export function createInitialSessionState(): SessionProgressState {
  return {
    xp: 0,
    hearts: MAX_HEARTS,
    maxHearts: MAX_HEARTS,
    level: 1,
    sessionStreak: 0,
    bestSessionStreak: 0,
    completedLessons: {},
    quizScores: [],
    dailyChallenge: {
      xpGoal: 50,
      xpEarned: 0,
      lessonsGoal: 2,
      lessonsCompleted: 0,
      perfectStreakGoal: 5,
      bestStreak: 0,
    },
    activeLesson: null,
    totalCorrectAnswers: 0,
    totalAnswered: 0,
    sessionStartedAt: Date.now(),
    wordsToRepeat: [],
  };
}

function isValidNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback;
}

export function loadSessionProgress(): { state: SessionProgressState; restored: boolean } {
  if (typeof window === 'undefined' || !window.sessionStorage) {
    return { state: createInitialSessionState(), restored: false };
  }

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) {
      return { state: createInitialSessionState(), restored: false };
    }
    const parsed = JSON.parse(raw) as Partial<SessionProgressState>;
    const base = createInitialSessionState();
    const xp = isValidNumber(parsed.xp, 0);
    const levelInfo = getLevelInfo(xp);

    const restoredState: SessionProgressState = {
      xp,
      hearts: Math.min(MAX_HEARTS, isValidNumber(parsed.hearts, MAX_HEARTS)),
      maxHearts: MAX_HEARTS,
      level: levelInfo.level,
      sessionStreak: isValidNumber(parsed.sessionStreak, 0),
      bestSessionStreak: isValidNumber(parsed.bestSessionStreak, 0),
      completedLessons:
        parsed.completedLessons && typeof parsed.completedLessons === 'object'
          ? parsed.completedLessons
          : {},
      quizScores: Array.isArray(parsed.quizScores) ? parsed.quizScores.slice(0, 40) : [],
      dailyChallenge: {
        xpGoal: 50,
        xpEarned: isValidNumber(parsed.dailyChallenge?.xpEarned, xp),
        lessonsGoal: 2,
        lessonsCompleted: isValidNumber(parsed.dailyChallenge?.lessonsCompleted, 0),
        perfectStreakGoal: 5,
        bestStreak: isValidNumber(parsed.dailyChallenge?.bestStreak, 0),
      },
      activeLesson:
        parsed.activeLesson && typeof parsed.activeLesson.lessonId === 'string'
          ? parsed.activeLesson
          : null,
      totalCorrectAnswers: isValidNumber(parsed.totalCorrectAnswers, 0),
      totalAnswered: isValidNumber(parsed.totalAnswered, 0),
      sessionStartedAt: isValidNumber(parsed.sessionStartedAt, base.sessionStartedAt),
      wordsToRepeat: Array.isArray(parsed.wordsToRepeat)
        ? parsed.wordsToRepeat
            .filter(
              (w): w is SessionProgressState['wordsToRepeat'][number] =>
                Boolean(w && typeof w.kannada === 'string' && typeof w.english === 'string')
            )
            .slice(0, 40)
        : [],
    };

    const hasMeaningfulProgress =
      restoredState.xp > 0 ||
      restoredState.quizScores.length > 0 ||
      Object.keys(restoredState.completedLessons).length > 0 ||
      restoredState.hearts < MAX_HEARTS;

    return { state: restoredState, restored: hasMeaningfulProgress };
  } catch {
    return { state: createInitialSessionState(), restored: false };
  }
}

export function saveSessionProgress(state: SessionProgressState): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully keep working purely in React memory if sessionStorage quota is unavailable
  }
}

export function clearSessionProgress(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
