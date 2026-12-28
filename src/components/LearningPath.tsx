import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Flame,
  Heart,
  Lock,
  Play,
  RotateCcw,
  Star,
  Target,
} from 'lucide-react';
import { LESSONS, UNITS } from '../data/lessons';
import type { Lesson, LevelInfo, SessionProgressState } from '../types/app';

const MASCOT_IMG = '/src/assets/images/kannada_mascot_bird_1798458916207.jpg';
const BANNER_IMG = '/src/assets/images/karnataka_learning_banner_1798458918162.jpg';

interface LearningPathProps {
  session: SessionProgressState;
  levelInfo: LevelInfo;
  onStartLesson: (lesson: Lesson, resume?: boolean) => void;
  onStartRefill: () => void;
  onOpenProgress: () => void;
}

const NODE_OFFSETS = ['translate-x-0', '-translate-x-8 sm:-translate-x-12', 'translate-x-0', 'translate-x-8 sm:translate-x-12'];

export function LearningPath({
  session,
  levelInfo,
  onStartLesson,
  onStartRefill,
  onOpenProgress,
}: LearningPathProps) {
  const [selectedLessonId, setSelectedLessonId] = useState<string | null>(null);
  const [mascotImgError, setMascotImgError] = useState(false);
  const [bannerImgError, setBannerImgError] = useState(false);

  const completedIds = Object.keys(session.completedLessons);
  const nextLesson =
    LESSONS.find((lesson) => !session.completedLessons[lesson.id]) ?? LESSONS[0];

  const resumeLesson = session.activeLesson
    ? LESSONS.find((l) => l.id === session.activeLesson?.lessonId)
    : undefined;

  const isUnlocked = (lessonIndex: number, lessonId: string) => {
    if (lessonIndex === 0) return true;
    if (session.completedLessons[lessonId]) return true;
    const prevLesson = LESSONS[lessonIndex - 1];
    return Boolean(prevLesson && session.completedLessons[prevLesson.id]);
  };

  const xpPct = Math.min(100, Math.round((session.dailyChallenge.xpEarned / session.dailyChallenge.xpGoal) * 100));
  const lessonPct = Math.min(
    100,
    Math.round((session.dailyChallenge.lessonsCompleted / session.dailyChallenge.lessonsGoal) * 100)
  );
  const streakPct = Math.min(
    100,
    Math.round((session.dailyChallenge.bestStreak / session.dailyChallenge.perfectStreakGoal) * 100)
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      {/* Hero Banner Split */}
      <section className="mb-8 grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-slate-200 bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Interactive Kannada course · Temporary session progress
            </p>
            <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Learn everyday Kannada, one joyful lesson at a time
            </h1>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-slate-600">
              Practice greetings, numbers, food phrases, and Kannada script right in your browser.
              No account or database — progress stays only in this tab session.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-4">
            {resumeLesson && session.activeLesson?.mode === 'lesson' ? (
              <button
                type="button"
                onClick={() => onStartLesson(resumeLesson, true)}
                className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Resume {resumeLesson.title}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onStartLesson(nextLesson)}
                className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
              >
                {completedIds.length > 0 ? 'Continue Learning' : 'Start First Lesson'}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            <button
              type="button"
              onClick={onOpenProgress}
              className="text-sm font-semibold text-slate-600 hover:text-emerald-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              View session details
            </button>
          </div>
        </div>

        <div className="relative min-h-[210px] bg-emerald-50 lg:col-span-5 lg:min-h-0">
          {!bannerImgError ? (
            <img
              src={BANNER_IMG}
              alt="Illustrated Karnataka landscape with Western Ghats hills, Mysore domes, marigold flowers, and brass filter coffee"
              referrerPolicy="no-referrer"
              onError={() => setBannerImgError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-emerald-50 p-6 text-center">
              <span className="font-kannada text-5xl font-bold text-emerald-700">ಕನ್ನಡ ಮಿತ್ರ</span>
              <span className="mt-2 text-sm text-emerald-800">Everyday Karnataka phrases</span>
            </div>
          )}
        </div>
      </section>

      {/* Low-hearts helpful banner */}
      {session.hearts === 0 && (
        <section className="mb-6 flex flex-col justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-5 sm:flex-row sm:items-center animate-slide-up">
          <div className="flex items-start gap-3">
            <Heart className="mt-0.5 h-5 w-5 text-red-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-red-900">Out of hearts for now</h2>
              <p className="text-sm text-red-800">
                Complete a quick 2-question review round to earn back hearts without resetting your XP.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onStartRefill}
            className="btn-tactile-danger inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Practice to Refill
          </button>
        </section>
      )}

      {/* Main 2-column Path + Session Deck */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left/Center Winding Lesson Path */}
        <div className="lg:col-span-8 space-y-10">
          {UNITS.map((unit) => {
            const unitLessons = LESSONS.filter((l) => l.unitId === unit.id);
            const completedInUnit = unitLessons.filter((l) => session.completedLessons[l.id]).length;

            const headerStyles =
              unit.accent === 'emerald'
                ? 'bg-emerald-700 text-white'
                : unit.accent === 'marigold'
                  ? 'bg-amber-600 text-white'
                  : unit.accent === 'teal'
                    ? 'bg-teal-700 text-white'
                    : 'bg-slate-800 text-white';

            return (
              <section key={unit.id} aria-labelledby={`unit-heading-${unit.id}`}>
                {/* Unit Header */}
                <div className={`rounded-2xl p-5 sm:p-6 ${headerStyles}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-white/80 tabular-nums">
                        Unit {unit.id} · {completedInUnit}/{unitLessons.length} completed
                      </p>
                      <h2
                        id={`unit-heading-${unit.id}`}
                        className="mt-1 text-xl font-bold tracking-tight sm:text-2xl"
                      >
                        {unit.title}
                      </h2>
                    </div>
                    <span className="font-kannada text-lg font-semibold text-white/95">
                      {unit.kannadaTitle}
                    </span>
                  </div>
                  <p className="mt-2 max-w-2xl text-sm text-white/90">{unit.description}</p>
                </div>

                {/* Winding Nodes */}
                <div className="relative mt-6 flex flex-col items-center gap-7 py-2">
                  {/* Subtle vertical spine */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-8 bottom-8 w-0.5 bg-slate-200"
                  />

                  {unitLessons.map((lesson, localIdx) => {
                    const globalIdx = LESSONS.findIndex((l) => l.id === lesson.id);
                    const doneRecord = session.completedLessons[lesson.id];
                    const unlocked = isUnlocked(globalIdx, lesson.id);
                    const isNext = nextLesson.id === lesson.id && !doneRecord;
                    const isSelected = selectedLessonId === lesson.id;
                    const offsetClass = NODE_OFFSETS[localIdx % NODE_OFFSETS.length];

                    return (
                      <div key={lesson.id} className={`relative z-10 flex flex-col items-center ${offsetClass}`}>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedLessonId((prev) => (prev === lesson.id ? null : lesson.id))
                          }
                          aria-expanded={isSelected}
                          aria-label={`${lesson.title} — ${doneRecord ? 'Completed' : unlocked ? 'Ready to start' : 'Locked preview'}`}
                          className={`group relative flex h-20 w-20 items-center justify-center rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-300 ${
                            doneRecord
                              ? 'bg-amber-500 text-white node-tactile-done'
                              : unlocked
                                ? 'bg-emerald-600 text-white node-tactile-active'
                                : 'bg-slate-200 text-slate-500 node-tactile-locked'
                          }`}
                        >
                          {doneRecord ? (
                            <Check className="h-9 w-9 stroke-[3]" aria-hidden="true" />
                          ) : unlocked ? (
                            <Star className="h-8 w-8 fill-white/25 stroke-[2.2]" aria-hidden="true" />
                          ) : (
                            <Lock className="h-7 w-7" aria-hidden="true" />
                          )}
                        </button>

                        <div className="mt-3 text-center">
                          <div className="text-sm font-bold text-slate-900">
                            {lesson.order}. {lesson.title}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            <span className="font-kannada text-slate-600">{lesson.kannadaTitle}</span>
                            <span aria-hidden="true"> · </span>
                            {doneRecord ? (
                              <span className="font-medium text-amber-700">
                                Best {doneRecord.bestAccuracy}%
                              </span>
                            ) : isNext ? (
                              <span className="font-semibold text-emerald-700">Up next</span>
                            ) : (
                              <span>+{lesson.xpReward} XP</span>
                            )}
                          </div>
                        </div>

                        {/* Expandable Lesson Card */}
                        {isSelected && (
                          <div className="mt-4 w-72 sm:w-80 rounded-2xl border border-slate-200 bg-white p-5 text-left animate-pop-in">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-base font-bold text-slate-900">{lesson.title}</h3>
                                <p className="font-kannada text-sm text-emerald-700">
                                  {lesson.kannadaTitle}
                                </p>
                              </div>
                              <span className="text-xs font-medium text-slate-500 tabular-nums whitespace-nowrap">
                                {lesson.estimatedMinutes} min
                              </span>
                            </div>
                            <p className="mt-2 text-sm text-slate-600">{lesson.description}</p>
                            <p className="mt-2.5 text-xs leading-relaxed text-slate-600">
                              <span className="font-semibold text-emerald-700">
                                {lesson.introWords.length} words taught first:{' '}
                              </span>
                              {lesson.introWords
                                .slice(0, 3)
                                .map((w) => w.english)
                                .join(', ')}
                              {lesson.introWords.length > 3 ? '…' : ''}
                            </p>
                            <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-500 tabular-nums">
                              <span>{lesson.exercises.length} quiz questions</span>
                              <span aria-hidden="true">·</span>
                              <span>+{lesson.xpReward} XP</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onStartLesson(lesson)}
                              className={`mt-4 w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer ${
                                doneRecord ? 'btn-tactile-marigold' : 'btn-tactile-emerald'
                              }`}
                            >
                              {doneRecord
                                ? 'Review Words & Practice'
                                : unlocked
                                  ? 'Learn Words & Start'
                                  : 'Preview & Start'}
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>

        {/* Right Deck: Daily Challenge, Level Progress, Mascot Tip */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24 lg:self-start">
          {/* Mascot Welcome */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 overflow-hidden rounded-2xl bg-slate-50 shrink-0">
                {!mascotImgError ? (
                  <img
                    src={MASCOT_IMG}
                    alt="Mitra, the friendly blue-green Indian Roller mascot bird"
                    referrerPolicy="no-referrer"
                    onError={() => setMascotImgError(true)}
                    className="h-full w-full object-cover animate-float-gentle"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-emerald-100 text-emerald-800 font-kannada text-2xl font-bold">
                    ಮಿ
                  </div>
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Namaskāra, learner!</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Short daily practice builds confidence fast. Try saying every Kannada phrase aloud!
                </p>
              </div>
            </div>
          </div>

          {/* Learning Level Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">Current Level</h3>
              <span className="font-kannada text-sm font-semibold text-emerald-700">
                {levelInfo.kannadaTitle}
              </span>
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                Level {levelInfo.level}
              </span>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {session.xp} / {levelInfo.nextXp} XP
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-600">{levelInfo.title}</p>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>

          {/* Daily Challenge Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <h3 className="text-base font-bold text-slate-900">Daily Session Challenges</h3>
            </div>
            <p className="mt-1 text-xs text-slate-500">Tracked temporarily for this tab session.</p>

            <div className="mt-4 space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-700">Earn {session.dailyChallenge.xpGoal} XP</span>
                  <span className="text-slate-500 tabular-nums">
                    {Math.min(session.dailyChallenge.xpEarned, session.dailyChallenge.xpGoal)} /{' '}
                    {session.dailyChallenge.xpGoal}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-[width] duration-300"
                    style={{ width: `${xpPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-700">
                    Complete {session.dailyChallenge.lessonsGoal} lessons
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {Math.min(
                      session.dailyChallenge.lessonsCompleted,
                      session.dailyChallenge.lessonsGoal
                    )}{' '}
                    / {session.dailyChallenge.lessonsGoal}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                    style={{ width: `${lessonPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <Flame className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
                    Reach {session.dailyChallenge.perfectStreakGoal} in a row
                  </span>
                  <span className="text-slate-500 tabular-nums">
                    {Math.min(
                      session.dailyChallenge.bestStreak,
                      session.dailyChallenge.perfectStreakGoal
                    )}{' '}
                    / {session.dailyChallenge.perfectStreakGoal}
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-orange-500 transition-[width] duration-300"
                    style={{ width: `${streakPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Honest Temporary Storage Note */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
            <div className="flex items-start gap-3">
              <BookOpen className="mt-0.5 h-4 w-4 text-slate-600 shrink-0" aria-hidden="true" />
              <div className="text-xs leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">Temporary session mode.</span>{' '}
                Your progress is kept in browser SessionStorage only and clears when you close this
                tab. Nothing is saved permanently or sent to any server.
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
