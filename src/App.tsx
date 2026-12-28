import { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, BookOpen, Compass, Dumbbell, RotateCcw } from 'lucide-react';
import { LearningPath } from './components/LearningPath';
import { LessonRunner, type QuizMode } from './components/LessonRunner';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PracticeHub } from './components/PracticeHub';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import { ScriptGuide } from './components/ScriptGuide';
import { SessionProgressView } from './components/SessionProgressView';
import { SessionStatsStrip } from './components/SessionStatsStrip';
import { buildPracticeQuiz, getIntroWordsForExercises, LESSONS } from './data/lessons';
import { useServiceWorkerStatus } from './hooks/usePWAInstall';
import type { AppTab, Exercise, Lesson, LessonWord, SessionProgressState } from './types/app';
import {
  clearSessionProgress,
  createInitialSessionState,
  getLevelInfo,
  loadSessionProgress,
  MAX_HEARTS,
  saveSessionProgress,
} from './utils/sessionStore';

interface ActiveQuizSession {
  lessonId: string;
  lessonTitle: string;
  kannadaTitle: string;
  mode: QuizMode;
  xpReward: number;
  exercises: Exercise[];
  introWords: LessonWord[];
  initialIndex: number;
  initialCorrect: number;
  initialAnswered: number;
}

const NAV_ITEMS: { id: AppTab; label: string; icon: typeof Compass }[] = [
  { id: 'learn', label: 'Learn', icon: Compass },
  { id: 'practice', label: 'Practice', icon: Dumbbell },
  { id: 'script', label: 'Script', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('learn');
  const [session, setSession] = useState<SessionProgressState>(() => createInitialSessionState());
  const [hydrated, setHydrated] = useState(false);
  const [restoredNotice, setRestoredNotice] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [resetOpen, setResetOpen] = useState(false);
  const [activeQuiz, setActiveQuiz] = useState<ActiveQuizSession | null>(null);
  const [resetToast, setResetToast] = useState(false);

  // Register static-only Service Worker for offline resource caching (Cache API only, zero IndexedDB).
  useServiceWorkerStatus();

  // Restore temporary learning progress from SessionStorage on initial mount / refresh.
  useEffect(() => {
    const { state, restored } = loadSessionProgress();
    setSession(state);
    setRestoredNotice(restored);
    setHydrated(true);
  }, []);

  // Persist temporary learning progress to SessionStorage whenever state changes.
  useEffect(() => {
    if (!hydrated) return;
    saveSessionProgress(session);
  }, [session, hydrated]);

  const levelInfo = useMemo(() => getLevelInfo(session.xp), [session.xp]);

  const handleStartLesson = useCallback(
    (lesson: Lesson, resume = false) => {
      const canResume =
        resume &&
        session.activeLesson &&
        session.activeLesson.lessonId === lesson.id &&
        session.activeLesson.mode === 'lesson';

      setActiveQuiz({
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        kannadaTitle: lesson.kannadaTitle,
        mode: 'lesson',
        xpReward: lesson.xpReward,
        exercises: lesson.exercises,
        introWords: lesson.introWords,
        initialIndex: canResume ? session.activeLesson!.exerciseIndex : 0,
        initialCorrect: canResume ? session.activeLesson!.correctCount : 0,
        initialAnswered: canResume ? session.activeLesson!.answeredCount : 0,
      });

      if (!canResume) {
        setSession((prev) => ({
          ...prev,
          activeLesson: {
            lessonId: lesson.id,
            mode: 'lesson',
            exerciseIndex: 0,
            correctCount: 0,
            answeredCount: 0,
          },
        }));
      }
    },
    [session.activeLesson]
  );

  const handleStartPractice = useCallback(() => {
    const completedIds = Object.keys(session.completedLessons);
    const exercises = buildPracticeQuiz(completedIds, 4, 'practice');
    setActiveQuiz({
      lessonId: 'practice-review',
      lessonTitle: 'Quick Review',
      kannadaTitle: 'ಪುನರಾವರ್ತನೆ',
      mode: 'practice',
      xpReward: 20,
      exercises,
      introWords: getIntroWordsForExercises(exercises),
      initialIndex: 0,
      initialCorrect: 0,
      initialAnswered: 0,
    });
  }, [session.completedLessons]);

  const handleStartSpeedDrill = useCallback(() => {
    const completedIds = Object.keys(session.completedLessons);
    const exercises = buildPracticeQuiz(completedIds, 6, 'speed');
    setActiveQuiz({
      lessonId: 'mixed-challenge',
      lessonTitle: 'Mixed Challenge',
      kannadaTitle: 'ಸವಾಲು',
      mode: 'speed',
      xpReward: 35,
      exercises,
      introWords: getIntroWordsForExercises(exercises),
      initialIndex: 0,
      initialCorrect: 0,
      initialAnswered: 0,
    });
  }, [session.completedLessons]);

  const handleStartRefill = useCallback(() => {
    const completedIds = Object.keys(session.completedLessons);
    const exercises = buildPracticeQuiz(completedIds, 2, 'refill');
    setActiveQuiz({
      lessonId: 'heart-refill',
      lessonTitle: 'Heart Refill Review',
      kannadaTitle: 'ಅಭ್ಯಾಸ',
      mode: 'refill',
      xpReward: 15,
      exercises,
      introWords: getIntroWordsForExercises(exercises),
      initialIndex: 0,
      initialCorrect: 0,
      initialAnswered: 0,
    });
  }, [session.completedLessons]);

  const handleAnswerResult = useCallback(
    (isCorrect: boolean) => {
      const isRefillMode = activeQuiz?.mode === 'refill';
      setSession((prev) => {
        const nextStreak = isCorrect ? prev.sessionStreak + 1 : 0;
        const nextBestStreak = Math.max(prev.bestSessionStreak, nextStreak);
        const nextHearts = isCorrect || isRefillMode ? prev.hearts : Math.max(0, prev.hearts - 1);

        return {
          ...prev,
          hearts: nextHearts,
          sessionStreak: nextStreak,
          bestSessionStreak: nextBestStreak,
          totalCorrectAnswers: prev.totalCorrectAnswers + (isCorrect ? 1 : 0),
          totalAnswered: prev.totalAnswered + 1,
          dailyChallenge: {
            ...prev.dailyChallenge,
            bestStreak: Math.max(prev.dailyChallenge.bestStreak, nextBestStreak),
          },
        };
      });
    },
    [activeQuiz?.mode]
  );

  const handleProgressStep = useCallback(
    (exerciseIndex: number, correctCount: number, answeredCount: number) => {
      if (!activeQuiz || activeQuiz.mode !== 'lesson') return;
      setSession((prev) => ({
        ...prev,
        activeLesson: {
          lessonId: activeQuiz.lessonId,
          mode: activeQuiz.mode,
          exerciseIndex,
          correctCount,
          answeredCount,
        },
      }));
    },
    [activeQuiz]
  );

  const handleCompleteQuiz = useCallback(
    (result: {
      lessonId: string;
      lessonTitle: string;
      mode: QuizMode;
      correct: number;
      total: number;
      xpEarned: number;
    }) => {
      const accuracy = Math.round((result.correct / Math.max(1, result.total)) * 100);

      setSession((prev) => {
        const nextXp = prev.xp + result.xpEarned;
        const nextLevel = getLevelInfo(nextXp).level;
        const updatedCompleted = { ...prev.completedLessons };

        if (result.mode === 'lesson') {
          const existing = updatedCompleted[result.lessonId];
          updatedCompleted[result.lessonId] = {
            bestAccuracy: existing ? Math.max(existing.bestAccuracy, accuracy) : accuracy,
            completions: existing ? existing.completions + 1 : 1,
          };
        }

        const newRecord = {
          id: `${result.lessonId}-${Date.now()}`,
          lessonId: result.lessonId,
          lessonTitle: result.lessonTitle,
          score: result.correct,
          total: result.total,
          accuracy,
          xpEarned: result.xpEarned,
          mode: result.mode,
          timestamp: Date.now(),
        };

        return {
          ...prev,
          xp: nextXp,
          level: nextLevel,
          hearts: result.mode === 'refill' ? MAX_HEARTS : prev.hearts,
          completedLessons: updatedCompleted,
          quizScores: [newRecord, ...prev.quizScores].slice(0, 40),
          dailyChallenge: {
            ...prev.dailyChallenge,
            xpEarned: prev.dailyChallenge.xpEarned + result.xpEarned,
            lessonsCompleted:
              result.mode === 'lesson'
                ? prev.dailyChallenge.lessonsCompleted + 1
                : prev.dailyChallenge.lessonsCompleted,
          },
          activeLesson: result.mode === 'lesson' ? null : prev.activeLesson,
        };
      });
    },
    []
  );

  const handleTrackRepeatWords = useCallback((words: LessonWord[]) => {
    if (words.length === 0) return;
    setSession((prev) => {
      const existingMap = new Map(prev.wordsToRepeat.map((w) => [w.kannada, w]));
      for (const word of words) {
        existingMap.delete(word.kannada);
        existingMap.set(word.kannada, word);
      }
      // Most recently missed/learned words first, capped at 40 inside SessionStorage
      const updated = Array.from(existingMap.values()).reverse().slice(0, 40);
      return {
        ...prev,
        wordsToRepeat: updated,
      };
    });
  }, []);

  const handleRemoveRepeatWord = useCallback((kannada: string) => {
    setSession((prev) => ({
      ...prev,
      wordsToRepeat: prev.wordsToRepeat.filter((w) => w.kannada !== kannada),
    }));
  }, []);

  const handleConfirmReset = useCallback(() => {
    clearSessionProgress();
    setSession(createInitialSessionState());
    setActiveQuiz(null);
    setRestoredNotice(false);
    setResetOpen(false);
    setResetToast(true);
    window.setTimeout(() => setResetToast(false), 3200);
  }, []);

  const completedCount = Object.keys(session.completedLessons).length;
  const resumedLessonExists =
    session.activeLesson && LESSONS.some((l) => l.id === session.activeLesson?.lessonId);

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('learn')}
            className="font-display text-xl font-extrabold tracking-tight text-emerald-700 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Kannada Mitra
          </button>

          {/* Zone 2: Clean single-line text navigation links */}
          <nav
            className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600"
            aria-label="Primary navigation"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'border-emerald-600 text-slate-900'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <button
            type="button"
            onClick={() => setResetOpen(true)}
            className="btn-tactile-neutral inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Session
          </button>
        </div>
      </header>

      {/* Live Session Metrics Strip */}
      <SessionStatsStrip
        session={session}
        levelInfo={levelInfo}
        restoredNotice={
          restoredNotice &&
          Boolean(
            resumedLessonExists ||
              session.xp > 0 ||
              completedCount > 0 ||
              session.hearts < session.maxHearts
          )
        }
        onDismissNotice={() => setRestoredNotice(false)}
      />

      {/* Main Content */}
      <main className="flex-1 pb-24 md:pb-12">
        {activeTab === 'learn' && (
          <LearningPath
            session={session}
            levelInfo={levelInfo}
            onStartLesson={handleStartLesson}
            onStartRefill={handleStartRefill}
            onOpenProgress={() => setActiveTab('progress')}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeHub
            session={session}
            onStartPractice={handleStartPractice}
            onStartSpeedDrill={handleStartSpeedDrill}
            onStartRefill={handleStartRefill}
            onRemoveRepeatWord={handleRemoveRepeatWord}
          />
        )}

        {activeTab === 'script' && <ScriptGuide />}

        {activeTab === 'progress' && (
          <SessionProgressView
            session={session}
            levelInfo={levelInfo}
            onRequestReset={() => setResetOpen(true)}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="hidden md:block border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5 text-xs text-slate-500 lg:px-8">
          <span>Kannada Mitra · Built for focused everyday practice</span>
          <span>Temporary SessionStorage only · No personal data or external database</span>
        </div>
      </footer>

      {/* Mobile Bottom Navigation (compact, well under 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white md:hidden"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold cursor-pointer ${
                  isActive ? 'text-emerald-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Fullscreen Focused Lesson Runner */}
      {activeQuiz && (
        <LessonRunner
          key={activeQuiz.lessonId + '-' + activeQuiz.initialIndex}
          lessonId={activeQuiz.lessonId}
          lessonTitle={activeQuiz.lessonTitle}
          kannadaTitle={activeQuiz.kannadaTitle}
          exercises={activeQuiz.exercises}
          introWords={activeQuiz.introWords}
          mode={activeQuiz.mode}
          xpReward={activeQuiz.xpReward}
          hearts={session.hearts}
          maxHearts={session.maxHearts}
          sessionStreak={session.sessionStreak}
          initialIndex={activeQuiz.initialIndex}
          initialCorrect={activeQuiz.initialCorrect}
          initialAnswered={activeQuiz.initialAnswered}
          soundEnabled={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onAnswerResult={handleAnswerResult}
          onProgressStep={handleProgressStep}
          onComplete={handleCompleteQuiz}
          onExit={() => setActiveQuiz(null)}
          onStartRefill={handleStartRefill}
          onResetSession={() => setResetOpen(true)}
          onTrackRepeatWords={handleTrackRepeatWords}
        />
      )}

      {/* Reset Session Confirmation Dialog */}
      <ResetConfirmModal
        open={resetOpen}
        xp={session.xp}
        completedCount={completedCount}
        onCancel={() => setResetOpen(false)}
        onConfirm={handleConfirmReset}
      />

      {/* Reset Confirmation Toast */}
      {resetToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 md:bottom-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900 animate-slide-up"
        >
          Temporary session data cleared. Starting fresh!
        </div>
      )}

      {/* Non-intrusive Offline Mode Banner */}
      <OfflineIndicator />
    </div>
  );
}
