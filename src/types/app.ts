export type AppTab = 'learn' | 'practice' | 'script' | 'progress';

export type ExerciseType =
  | 'translate-to-en'
  | 'translate-to-kn'
  | 'word-bank'
  | 'match-pairs'
  | 'script-sound';

export interface ChoiceOption {
  id: string;
  label: string;
  sublabel?: string;
  kannada?: boolean;
}

export interface MatchPair {
  id: string;
  kannada: string;
  transliteration: string;
  english: string;
}

export interface Exercise {
  id: string;
  type: ExerciseType;
  promptLabel: string;
  kannada?: string;
  transliteration?: string;
  english?: string;
  hint: string;
  choices?: ChoiceOption[];
  correctChoiceId?: string;
  /** Word bank tokens in scrambled or source order */
  tokens?: { id: string; text: string; subtext?: string }[];
  /** Correct ordered token text sequence */
  correctSequence?: string[];
  pairs?: MatchPair[];
}

export interface LessonWord {
  kannada: string;
  transliteration: string;
  pronunciation: string;
  english: string;
  usageNote: string;
}

export interface Lesson {
  id: string;
  unitId: number;
  order: number;
  title: string;
  kannadaTitle: string;
  description: string;
  xpReward: number;
  estimatedMinutes: number;
  introWords: LessonWord[];
  exercises: Exercise[];
}

export interface Unit {
  id: number;
  title: string;
  kannadaTitle: string;
  description: string;
  accent: 'emerald' | 'marigold' | 'teal' | 'indigo';
}

export interface ScriptLetter {
  id: string;
  group: 'vowel' | 'consonant';
  glyph: string;
  transliteration: string;
  soundCue: string;
  exampleWord: string;
  exampleTranslit: string;
  exampleMeaning: string;
  strokeTip: string;
}

export interface QuizScoreRecord {
  id: string;
  lessonId: string;
  lessonTitle: string;
  score: number;
  total: number;
  accuracy: number;
  xpEarned: number;
  mode: 'lesson' | 'practice' | 'refill' | 'speed';
  timestamp: number;
}

export interface DailyChallengeProgress {
  xpGoal: number;
  xpEarned: number;
  lessonsGoal: number;
  lessonsCompleted: number;
  perfectStreakGoal: number;
  bestStreak: number;
}

export interface ActiveLessonResume {
  lessonId: string;
  mode: 'lesson' | 'practice' | 'refill' | 'speed';
  exerciseIndex: number;
  correctCount: number;
  answeredCount: number;
}

export interface SessionProgressState {
  xp: number;
  hearts: number;
  maxHearts: number;
  level: number;
  sessionStreak: number;
  bestSessionStreak: number;
  completedLessons: Record<string, { bestAccuracy: number; completions: number }>;
  quizScores: QuizScoreRecord[];
  dailyChallenge: DailyChallengeProgress;
  activeLesson: ActiveLessonResume | null;
  totalCorrectAnswers: number;
  totalAnswered: number;
  sessionStartedAt: number;
  /** Temporary list of new or missed words saved in SessionStorage for repetition */
  wordsToRepeat: LessonWord[];
}

export interface LevelInfo {
  level: number;
  title: string;
  kannadaTitle: string;
  minXp: number;
  nextXp: number;
  progressPercent: number;
}
