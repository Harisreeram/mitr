import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Heart,
  HelpCircle,
  LayoutGrid,
  Repeat,
  Square,
  Volume2,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import type { Exercise, LessonWord } from '../types/app';
import {
  playCompleteFanfare,
  playCorrectChime,
  playWrongTone,
  speakKannada,
  speakKannadaRepeat,
  stopRepeatingSpeech,
} from '../utils/audio';

const TROPHY_IMG = '/src/assets/images/session_trophy_badge_1798458916296.jpg';

export type QuizMode = 'lesson' | 'practice' | 'refill' | 'speed';

interface LessonRunnerProps {
  lessonId: string;
  lessonTitle: string;
  kannadaTitle: string;
  exercises: Exercise[];
  introWords?: LessonWord[];
  mode: QuizMode;
  xpReward: number;
  hearts: number;
  maxHearts: number;
  sessionStreak: number;
  initialIndex?: number;
  initialCorrect?: number;
  initialAnswered?: number;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onAnswerResult: (isCorrect: boolean) => void;
  onProgressStep: (index: number, correctCount: number, answeredCount: number) => void;
  onComplete: (result: {
    lessonId: string;
    lessonTitle: string;
    mode: QuizMode;
    correct: number;
    total: number;
    xpEarned: number;
  }) => void;
  onExit: () => void;
  onStartRefill: () => void;
  onResetSession: () => void;
  onTrackRepeatWords?: (words: LessonWord[]) => void;
}

const CONFETTI_PIECES = [
  { left: '8%', bg: 'bg-emerald-500', delay: '0ms' },
  { left: '18%', bg: 'bg-amber-400', delay: '120ms' },
  { left: '30%', bg: 'bg-teal-500', delay: '60ms' },
  { left: '44%', bg: 'bg-orange-400', delay: '180ms' },
  { left: '56%', bg: 'bg-emerald-400', delay: '40ms' },
  { left: '68%', bg: 'bg-amber-500', delay: '160ms' },
  { left: '80%', bg: 'bg-teal-400', delay: '90ms' },
  { left: '91%', bg: 'bg-amber-300', delay: '220ms' },
];

export function LessonRunner({
  lessonId,
  lessonTitle,
  kannadaTitle,
  exercises,
  introWords = [],
  mode,
  xpReward,
  hearts,
  maxHearts,
  sessionStreak,
  initialIndex = 0,
  initialCorrect = 0,
  initialAnswered = 0,
  soundEnabled,
  onToggleSound,
  onAnswerResult,
  onProgressStep,
  onComplete,
  onExit,
  onStartRefill,
  onResetSession,
  onTrackRepeatWords,
}: LessonRunnerProps) {
  const safeInitialIdx = Math.min(Math.max(0, initialIndex), Math.max(0, exercises.length - 1));
  const shouldShowIntro = introWords.length > 0 && initialIndex === 0 && mode !== 'refill';
  const [phase, setPhase] = useState<'intro' | 'quiz'>(shouldShowIntro ? 'intro' : 'quiz');
  const [introDeck, setIntroDeck] = useState<LessonWord[]>(introWords);
  const [introIdx, setIntroIdx] = useState(0);
  const [introView, setIntroView] = useState<'card' | 'list'>('card');
  const [showWordGuide, setShowWordGuide] = useState(false);

  const [exerciseQueue, setExerciseQueue] = useState<
    Array<Exercise & { _isRepeat?: boolean; _isSpacer?: boolean; _baseId?: string }>
  >(() => exercises.map((ex) => ({ ...ex, _baseId: ex.id })));
  const [masteredBaseIds, setMasteredBaseIds] = useState<string[]>([]);
  const [repeatSeq, setRepeatSeq] = useState(0);
  const [index, setIndex] = useState(safeInitialIdx);
  const [correctCount, setCorrectCount] = useState(initialCorrect);
  const [answeredCount, setAnsweredCount] = useState(initialAnswered);
  const [showTranslit, setShowTranslit] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [feedback, setFeedback] = useState<'none' | 'correct' | 'wrong'>('none');
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [wrongDetail, setWrongDetail] = useState<{
    kannada?: string;
    transliteration?: string;
    pronunciation?: string;
    english?: string;
    tip?: string;
  } | null>(null);
  const [pairCorrection, setPairCorrection] = useState<{
    kannada: string;
    transliteration: string;
    english: string;
  } | null>(null);
  const [finished, setFinished] = useState(false);
  const [shakeCard, setShakeCard] = useState(false);
  const [trophyError, setTrophyError] = useState(false);
  const [speechNotice, setSpeechNotice] = useState('');
  const [speakingText, setSpeakingText] = useState<string | null>(null);

  // Choice state
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);

  // Word bank state
  const [selectedTokenIds, setSelectedTokenIds] = useState<string[]>([]);

  // Matching pairs state
  const [selectedLeftId, setSelectedLeftId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<string[]>([]);
  const [mismatchFlash, setMismatchFlash] = useState(false);
  const [hadPairMistake, setHadPairMistake] = useState(false);

  const exercise = exerciseQueue[index];

  const shuffledRightPairs = useMemo(() => {
    if (!exercise?.pairs) return [];
    return [...exercise.pairs].sort((a, b) => a.english.localeCompare(b.english));
  }, [exercise]);

  useEffect(() => {
    return () => {
      stopRepeatingSpeech();
    };
  }, []);

  useEffect(() => {
    setSelectedChoiceId(null);
    setSelectedTokenIds([]);
    setSelectedLeftId(null);
    setMatchedPairIds([]);
    setHadPairMistake(false);
    setPairCorrection(null);
    setFeedback('none');
    setFeedbackMessage('');
    setWrongDetail(null);
    setShowHint(false);
    setSpeechNotice('');
  }, [index, exercise?.id]);

  const progressPct = finished
    ? 100
    : Math.min(
        99,
        Math.round((masteredBaseIds.length / Math.max(1, exercises.length)) * 100)
      );

  const outOfHearts = mode !== 'refill' && hearts <= 0 && feedback === 'none' && !finished;

  const canCheck = useMemo(() => {
    if (!exercise || feedback !== 'none') return false;
    if (exercise.type === 'word-bank') {
      return selectedTokenIds.length > 0;
    }
    if (exercise.type === 'match-pairs') {
      return exercise.pairs ? matchedPairIds.length === exercise.pairs.length : false;
    }
    return Boolean(selectedChoiceId);
  }, [exercise, feedback, selectedChoiceId, selectedTokenIds, matchedPairIds]);

  const triggerShake = () => {
    setShakeCard(true);
    window.setTimeout(() => setShakeCard(false), 380);
  };

  const handleSpeak = (kannadaText?: string, fallbackText?: string) => {
    if (!kannadaText) return;
    stopRepeatingSpeech();
    const result = speakKannada(kannadaText, fallbackText, {
      onStart: () => setSpeakingText(kannadaText),
      onEnd: () => setSpeakingText((cur) => (cur === kannadaText ? null : cur)),
    });
    if (!result.ok || result.message) {
      setSpeechNotice(result.message ?? 'Voice playback is not available in this browser.');
      window.setTimeout(() => setSpeechNotice(''), 4200);
    } else {
      setSpeechNotice('');
    }
  };

  const handleSpeakRepeat = (kannadaText?: string, fallbackText?: string, times = 2) => {
    if (!kannadaText) return;
    const key = `repeat:${kannadaText}`;
    const result = speakKannadaRepeat(kannadaText, fallbackText, times, {
      onStart: () => setSpeakingText(key),
      onEnd: () => setSpeakingText((cur) => (cur === key ? null : cur)),
    });
    if (!result.ok || result.message) {
      setSpeechNotice(result.message ?? 'Voice playback is not available in this browser.');
      window.setTimeout(() => setSpeechNotice(''), 4200);
    } else {
      setSpeechNotice('');
    }
  };

  const enqueueRepeatExercise = useCallback(
    (item: Exercise & { _baseId?: string }) => {
      if (mode === 'refill') return;
      const baseId = item._baseId ?? item.id;
      const seqNum = repeatSeq + 1;
      setRepeatSeq(seqNum);

      // Shuffle choices or word-bank tokens so learners recognize the Kannada word, not position.
      const shuffledChoices =
        item.choices && item.choices.length > 1
          ? [...item.choices].sort(() => Math.random() - 0.5)
          : item.choices;
      const shuffledTokens =
        item.tokens && item.tokens.length > 1
          ? [...item.tokens].sort(() => Math.random() - 0.5)
          : item.tokens;

      const repeatItem: Exercise & { _isRepeat?: boolean; _baseId?: string } = {
        ...item,
        choices: shuffledChoices,
        tokens: shuffledTokens,
        id: `${baseId}-repeat-${seqNum}`,
        _baseId: baseId,
        _isRepeat: true,
      };

      setExerciseQueue((queue) => {
        const nextQueue = [...queue];
        const remainingAhead = nextQueue.length - (index + 1);

        if (remainingAhead >= 2) {
          // Insert randomly between index + 2 and the end so it never appears back-to-back.
          const minPos = index + 2;
          const maxPos = nextQueue.length;
          const randomPos = minPos + Math.floor(Math.random() * (maxPos - minPos + 1));
          nextQueue.splice(randomPos, 0, repeatItem);
          return nextQueue;
        }

        if (remainingAhead === 1) {
          // Only one card ahead: check it isn't the same base word; place missed item after it.
          const nextIsSame = (nextQueue[index + 1]._baseId ?? nextQueue[index + 1].id) === baseId;
          if (!nextIsSame) {
            nextQueue.push(repeatItem);
            return nextQueue;
          }
        }

        // At the end (or only duplicate ahead): pull a random different word as a spacer first
        // so the learner NEVER faces the exact same question continuously one-by-one.
        const spacerPool = exercises.filter((ex) => ex.id !== baseId);
        if (spacerPool.length > 0) {
          const picked = spacerPool[Math.floor(Math.random() * spacerPool.length)];
          const spacerItem: Exercise & { _isSpacer?: boolean; _baseId?: string } = {
            ...picked,
            choices:
              picked.choices && picked.choices.length > 1
                ? [...picked.choices].sort(() => Math.random() - 0.5)
                : picked.choices,
            tokens:
              picked.tokens && picked.tokens.length > 1
                ? [...picked.tokens].sort(() => Math.random() - 0.5)
                : picked.tokens,
            id: `${picked.id}-spacer-${seqNum}`,
            _baseId: picked.id,
            _isSpacer: true,
          };
          nextQueue.push(spacerItem, repeatItem);
        } else {
          nextQueue.push(repeatItem);
        }
        return nextQueue;
      });
    },
    [mode, repeatSeq, index, exercises]
  );

  const markMastered = useCallback(
    (item: Exercise & { _baseId?: string; _isSpacer?: boolean }) => {
      if (item._isSpacer) return;
      const baseId = item._baseId ?? item.id;
      setMasteredBaseIds((prev) => (prev.includes(baseId) ? prev : [...prev, baseId]));
    },
    []
  );

  const handlePairRightClick = (rightPairId: string) => {
    if (!exercise?.pairs || !selectedLeftId || matchedPairIds.includes(rightPairId) || feedback !== 'none') {
      return;
    }
    if (selectedLeftId === rightPairId) {
      playCorrectChime(soundEnabled);
      const updated = [...matchedPairIds, rightPairId];
      setMatchedPairIds(updated);
      setSelectedLeftId(null);
      setPairCorrection(null);

      if (updated.length === exercise.pairs.length) {
        const isClean = !hadPairMistake;
        const nextCorrect = correctCount + (isClean && !exercise._isSpacer ? 1 : 0);
        const nextAnswered = answeredCount + (exercise._isSpacer ? 0 : 1);
        setCorrectCount(nextCorrect);
        setAnsweredCount(nextAnswered);
        if (isClean) {
          markMastered(exercise);
          setFeedback('correct');
          setFeedbackMessage('Great job matching all four Kannada pairs cleanly!');
        } else {
          // Re-queue randomly ahead so the learner matches all four cleanly without mistakes.
          enqueueRepeatExercise(exercise);
          setFeedback('correct');
          setFeedbackMessage(
            'All matched! Since you missed one earlier, we mixed this set back in to practice again shortly.'
          );
        }
        onAnswerResult(isClean);
        onProgressStep(index, nextCorrect, nextAnswered);
      }
    } else {
      playWrongTone(soundEnabled);
      const leftPair = exercise.pairs.find((p) => p.id === selectedLeftId);
      if (leftPair) {
        setPairCorrection({
          kannada: leftPair.kannada,
          transliteration: leftPair.transliteration,
          english: leftPair.english,
        });
      }
      setHadPairMistake(true);
      setMismatchFlash(true);
      triggerShake();
      window.setTimeout(() => {
        setMismatchFlash(false);
        setSelectedLeftId(null);
      }, 420);
      if (mode !== 'refill') {
        onAnswerResult(false);
      }
    }
  };

  const handleCheck = useCallback(() => {
    if (!exercise || feedback !== 'none') return;

    if (exercise.type === 'word-bank') {
      const tokens = exercise.tokens ?? [];
      const built = selectedTokenIds
        .map((id) => tokens.find((t) => t.id === id)?.text ?? '')
        .filter(Boolean);
      const expected = exercise.correctSequence ?? [];
      const isCorrect =
        built.length === expected.length && built.every((word, i) => word === expected[i]);

      const nextCorrect = correctCount + (isCorrect && !exercise._isSpacer ? 1 : 0);
      const nextAnswered = answeredCount + (exercise._isSpacer ? 0 : 1);
      setCorrectCount(nextCorrect);
      setAnsweredCount(nextAnswered);
      onAnswerResult(isCorrect);
      onProgressStep(Math.min(index, exercises.length - 1), nextCorrect, nextAnswered);

      if (isCorrect) {
        playCorrectChime(soundEnabled);
        markMastered(exercise);
        setFeedback('correct');
        setFeedbackMessage(exercise.hint);
        setWrongDetail(null);
      } else {
        playWrongTone(soundEnabled);
        triggerShake();
        setFeedback('wrong');
        enqueueRepeatExercise(exercise);
        const orderedPhrase = expected.join(' ');
        const orderedTranslit = expected
          .map((word) => tokens.find((t) => t.text === word)?.subtext ?? '')
          .filter(Boolean)
          .join(' ');
        const matchedIntro = introWords.find(
          (w) => w.kannada.replace(/[?.!]/g, '') === orderedPhrase.replace(/[?.!]/g, '')
        );
        if (matchedIntro) {
          onTrackRepeatWords?.([matchedIntro]);
        }
        setFeedbackMessage(`Correct sentence: ${orderedPhrase}`);
        setWrongDetail({
          kannada: orderedPhrase,
          transliteration: matchedIntro?.transliteration ?? orderedTranslit,
          pronunciation: matchedIntro?.pronunciation,
          english: exercise.english,
          tip: exercise.hint,
        });
      }
      return;
    }

    if (exercise.type === 'match-pairs') {
      return;
    }

    if (!selectedChoiceId) return;
    const isCorrect = selectedChoiceId === exercise.correctChoiceId;
    const correctChoice = exercise.choices?.find((c) => c.id === exercise.correctChoiceId);

    const nextCorrect = correctCount + (isCorrect && !exercise._isSpacer ? 1 : 0);
    const nextAnswered = answeredCount + (exercise._isSpacer ? 0 : 1);
    setCorrectCount(nextCorrect);
    setAnsweredCount(nextAnswered);
    onAnswerResult(isCorrect);
    onProgressStep(Math.min(index, exercises.length - 1), nextCorrect, nextAnswered);

    if (isCorrect) {
      playCorrectChime(soundEnabled);
      markMastered(exercise);
      setFeedback('correct');
      setFeedbackMessage(exercise.hint);
      setWrongDetail(null);
    } else {
      playWrongTone(soundEnabled);
      triggerShake();
      setFeedback('wrong');
      enqueueRepeatExercise(exercise);
      if (exercise.type === 'translate-to-kn' && correctChoice) {
        const matchedIntro = introWords.find(
          (w) => w.kannada.replace(/[?.!]/g, '') === correctChoice.label.replace(/[?.!]/g, '')
        );
        if (matchedIntro) onTrackRepeatWords?.([matchedIntro]);
        setFeedbackMessage(`Correct phrase: ${correctChoice.label}`);
        setWrongDetail({
          kannada: correctChoice.label,
          transliteration: matchedIntro?.transliteration ?? correctChoice.sublabel,
          pronunciation: matchedIntro?.pronunciation,
          english: exercise.english,
          tip: exercise.hint,
        });
      } else {
        const matchedIntro = exercise.kannada
          ? introWords.find(
              (w) => w.kannada.replace(/[?.!]/g, '') === exercise.kannada?.replace(/[?.!]/g, '')
            )
          : undefined;
        if (matchedIntro) onTrackRepeatWords?.([matchedIntro]);
        setFeedbackMessage(
          correctChoice
            ? `Correct answer: ${correctChoice.label}${correctChoice.sublabel ? ` (${correctChoice.sublabel})` : ''}`
            : exercise.hint
        );
        setWrongDetail({
          kannada: exercise.kannada,
          transliteration:
            exercise.transliteration ?? matchedIntro?.transliteration ?? correctChoice?.label,
          pronunciation: matchedIntro?.pronunciation,
          english:
            exercise.type === 'script-sound' && correctChoice
              ? `Sound: ${correctChoice.label}${correctChoice.sublabel ? ` (${correctChoice.sublabel})` : ''}`
              : correctChoice?.label,
          tip: exercise.hint,
        });
      }
    }
  }, [
    exercise,
    feedback,
    selectedTokenIds,
    selectedChoiceId,
    correctCount,
    answeredCount,
    index,
    introWords,
    exercises.length,
    soundEnabled,
    onAnswerResult,
    onProgressStep,
    enqueueRepeatExercise,
    markMastered,
    onTrackRepeatWords,
  ]);

  const handleContinue = useCallback(() => {
    if (index + 1 >= exerciseQueue.length) {
      const totalOriginal = Math.max(1, exercises.length);
      const boundedCorrect = Math.min(totalOriginal, correctCount);
      const accuracy = Math.round((boundedCorrect / totalOriginal) * 100);
      const earned =
        mode === 'refill'
          ? 15
          : Math.max(10, Math.round(xpReward * (accuracy >= 80 ? 1 : 0.75)));
      setFinished(true);
      playCompleteFanfare(soundEnabled);
      if (introWords.length > 0 && mode === 'lesson') {
        onTrackRepeatWords?.(introWords);
      }
      onComplete({
        lessonId,
        lessonTitle,
        mode,
        correct: boundedCorrect,
        total: totalOriginal,
        xpEarned: earned,
      });
    } else {
      const nextIdx = index + 1;
      setIndex(nextIdx);
      onProgressStep(Math.min(nextIdx, exercises.length - 1), correctCount, answeredCount);
    }
  }, [
    index,
    exerciseQueue.length,
    exercises.length,
    correctCount,
    answeredCount,
    mode,
    xpReward,
    soundEnabled,
    lessonId,
    lessonTitle,
    introWords,
    onComplete,
    onProgressStep,
    onTrackRepeatWords,
  ]);

  // Keyboard shortcuts: 1-4 for options, Enter to check/continue
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'intro' || showWordGuide || finished || outOfHearts || !exercise) return;
      if (e.key === 'Enter') {
        if (feedback !== 'none') {
          e.preventDefault();
          handleContinue();
        } else if (canCheck) {
          e.preventDefault();
          handleCheck();
        }
      } else if (
        feedback === 'none' &&
        (exercise.type === 'translate-to-en' ||
          exercise.type === 'translate-to-kn' ||
          exercise.type === 'script-sound')
      ) {
        const num = Number(e.key);
        if (num >= 1 && num <= (exercise.choices?.length ?? 0)) {
          setSelectedChoiceId(exercise.choices![num - 1].id);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, showWordGuide, finished, outOfHearts, exercise, feedback, canCheck, handleCheck, handleContinue]);

  if (finished) {
    const accuracy = Math.round(
      (Math.min(exercises.length, correctCount) / Math.max(1, exercises.length)) * 100
    );
    const earned =
      mode === 'refill'
        ? 15
        : Math.max(10, Math.round(xpReward * (accuracy >= 80 ? 1 : 0.75)));

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC] overflow-y-auto">
        <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-6 py-12 text-center overflow-hidden">
          {/* Confetti celebration */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-64" aria-hidden="true">
            {CONFETTI_PIECES.map((piece, i) => (
              <span
                key={i}
                style={{ left: piece.left, animationDelay: piece.delay }}
                className={`absolute top-2 h-3 w-3 rounded-sm ${piece.bg} animate-confetti`}
              />
            ))}
          </div>

          <div className="relative h-36 w-36 overflow-hidden rounded-3xl border border-slate-200 bg-white animate-pop-in">
            {!trophyError ? (
              <img
                src={TROPHY_IMG}
                alt="Golden celebration trophy with jasmine blossom"
                referrerPolicy="no-referrer"
                onError={() => setTrophyError(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-amber-50 text-amber-600 font-kannada text-4xl font-bold">
                ಜಯ
              </div>
            )}
          </div>

          <h2 className="mt-6 text-3xl font-extrabold text-slate-900">
            {mode === 'refill' ? 'Hearts refilled!' : 'Lesson complete!'}
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            <span className="font-kannada font-semibold text-emerald-700">{kannadaTitle}</span>
            <span aria-hidden="true"> · </span>
            {mode === 'refill'
              ? 'Great review round — keep practicing in this session.'
              : `${lessonTitle} added to your current session progress.`}
          </p>

          <div className="mt-8 grid w-full grid-cols-3 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">XP Earned</div>
              <div className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">
                +{earned}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Accuracy</div>
              <div className="mt-1 text-2xl font-extrabold text-emerald-600 tabular-nums">
                {accuracy}%
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-medium text-slate-500">Score</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
                {Math.min(exercises.length, correctCount)}/{exercises.length}
              </div>
            </div>
          </div>

          {introWords.length > 0 && (
            <div className="mt-6 w-full rounded-2xl border border-slate-200 bg-white p-5 text-left">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Words to remember — tap to repeat
                </h3>
                <span className="text-xs text-slate-500 tabular-nums">
                  {introWords.length} words
                </span>
              </div>
              <div className="mt-3 divide-y divide-slate-100">
                {introWords.map((w) => (
                  <div key={w.kannada} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-kannada text-lg font-bold text-slate-900">
                          {w.kannada}
                        </span>
                        <span className="text-xs font-semibold text-emerald-700">
                          {w.english}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{w.pronunciation}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSpeakRepeat(w.kannada, w.transliteration, 2)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold shrink-0 cursor-pointer ${
                        speakingText === `repeat:${w.kannada}`
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                      Repeat 2×
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <p className="mt-6 text-xs text-slate-500">
            Stored temporarily in browser SessionStorage only — clears when this tab closes.
          </p>

          <button
            type="button"
            onClick={() => {
              stopRepeatingSpeech();
              onExit();
            }}
            className="btn-tactile-emerald mt-6 w-full rounded-xl py-3.5 text-base font-bold cursor-pointer"
          >
            Continue
          </button>
        </div>
      </div>
    );
  }

  // Step 1: Friendly Learn-the-Words-First introduction screen before any quiz starts
  if (phase === 'intro' && introDeck.length > 0) {
    const currentWord = introDeck[introIdx] ?? introDeck[0];
    const isLastWord = introIdx >= introDeck.length - 1;
    const introProgressPct = Math.round(((introIdx + 1) / introDeck.length) * 100);

    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC]">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onExit}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              aria-label="Exit lesson"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex-1 text-center sm:text-left">
              <div className="text-xs font-medium text-slate-500">
                Learn the words first · {introWords.length} {introWords.length === 1 ? 'word' : 'words'}
              </div>
              <div className="text-sm font-bold text-slate-900">
                {lessonTitle}{' '}
                <span className="font-kannada font-semibold text-emerald-700">{kannadaTitle}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPhase('quiz')}
              className="text-xs font-semibold text-slate-600 hover:text-emerald-700 whitespace-nowrap cursor-pointer"
            >
              Skip to quiz
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8">
          <div className="mx-auto max-w-2xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                  Meet your new Kannada words
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Review each word and its English meaning before the quiz begins. No hearts are lost here.
                </p>
              </div>

              <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
                <button
                  type="button"
                  onClick={() => setIntroView('card')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    introView === 'card'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Square className="h-3.5 w-3.5" aria-hidden="true" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setIntroView('list')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    introView === 'list'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  All words
                </button>
              </div>
            </div>

            {introView === 'card' ? (
              <div className="mt-6">
                <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500 tabular-nums">
                  <span>
                    Word {introIdx + 1} of {introDeck.length}
                  </span>
                  <span>{introProgressPct}% reviewed</span>
                </div>
                <div className="mb-5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                    style={{ width: `${introProgressPct}%` }}
                  />
                </div>

                <article
                  key={`${currentWord.kannada}-${introIdx}`}
                  className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 animate-pop-in"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-semibold text-emerald-700">Kannada word</div>
                      <div className="mt-2 font-kannada text-4xl font-bold text-slate-900 sm:text-5xl">
                        {currentWord.kannada}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSpeak(currentWord.kannada, currentWord.transliteration)}
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl cursor-pointer transition-colors ${
                          speakingText === currentWord.kannada
                            ? 'bg-emerald-600 text-white'
                            : 'btn-tactile-neutral text-emerald-700'
                        }`}
                        aria-label={`Listen to ${currentWord.transliteration}`}
                        title="Listen once"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          handleSpeakRepeat(currentWord.kannada, currentWord.transliteration, 2)
                        }
                        className={`inline-flex h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                          speakingText === `repeat:${currentWord.kannada}`
                            ? 'bg-emerald-600 text-white'
                            : 'btn-tactile-neutral text-slate-700'
                        }`}
                        title="Hear this word repeated twice"
                      >
                        <Repeat className="h-4 w-4" aria-hidden="true" />
                        Repeat 2×
                      </button>
                    </div>
                  </div>

                  {speechNotice && <p className="mt-2 text-xs text-slate-500">{speechNotice}</p>}

                  <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                    <div>
                      <div className="text-xs font-medium text-slate-500">Meaning in English</div>
                      <div className="mt-1 text-2xl font-extrabold text-slate-900">
                        {currentWord.english}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-medium text-slate-500">How to say it</div>
                      <div className="mt-1 text-lg font-bold text-emerald-700">
                        {currentWord.pronunciation}
                      </div>
                      <div className="text-xs text-slate-500">{currentWord.transliteration}</div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-700">
                    <div>
                      <span className="font-semibold text-slate-900">Usage tip: </span>
                      {currentWord.usageNote}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setIntroDeck((prev) => [...prev, currentWord]);
                        onTrackRepeatWords?.([currentWord]);
                        setIntroIdx((i) => i + 1);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
                    >
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                      Repeat later
                    </button>
                  </div>
                </article>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {introDeck.map((w, i) => (
                    <button
                      key={`${w.kannada}-${i}`}
                      type="button"
                      onClick={() => setIntroIdx(i)}
                      aria-label={`Show word ${i + 1}: ${w.english}`}
                      className={`h-2.5 rounded-full transition-all cursor-pointer ${
                        i === introIdx ? 'w-7 bg-emerald-600' : 'w-2.5 bg-slate-300 hover:bg-slate-400'
                      }`}
                    />
                  ))}
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                {introWords.map((w) => (
                  <article
                    key={w.kannada}
                    className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <span className="font-kannada text-2xl font-bold text-slate-900">
                          {w.kannada}
                        </span>
                        <span className="text-base font-bold text-emerald-700">{w.english}</span>
                      </div>
                      <div className="mt-1 text-xs font-medium text-slate-600">
                        Say it: <span className="font-semibold text-slate-900">{w.pronunciation}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{w.transliteration}</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-500">{w.usageNote}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSpeak(w.kannada, w.transliteration)}
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 cursor-pointer transition-colors ${
                        speakingText === w.kannada
                          ? 'bg-emerald-600 text-white'
                          : 'btn-tactile-neutral text-emerald-700'
                      }`}
                      aria-label={`Listen to ${w.transliteration}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </main>

        <footer className="border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
          <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
            {introView === 'card' ? (
              <>
                <button
                  type="button"
                  disabled={introIdx === 0}
                  onClick={() => setIntroIdx((i) => Math.max(0, i - 1))}
                  className="btn-tactile-neutral inline-flex items-center gap-1.5 rounded-xl px-5 py-3 text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </button>

                {isLastWord ? (
                  <button
                    type="button"
                    onClick={() => setPhase('quiz')}
                    className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold cursor-pointer"
                  >
                    Start Quiz
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIntroIdx((i) => Math.min(introDeck.length - 1, i + 1))}
                    className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold cursor-pointer"
                  >
                    Next Word
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <div className="flex w-full items-center justify-between gap-4">
                <span className="text-xs text-slate-500">
                  Tip: You can reopen this Word Guide anytime during the quiz.
                </span>
                <button
                  type="button"
                  onClick={() => setPhase('quiz')}
                  className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-7 py-3 text-sm font-bold whitespace-nowrap cursor-pointer"
                >
                  Start Quiz
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        </footer>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC]">
      {/* Top Quiz Header */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onExit}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Exit lesson"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="flex-1">
            <div
              className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full rounded-full bg-emerald-600 transition-[width] duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleSound}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          >
            {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>

          <div className="flex items-center gap-1.5 text-sm font-bold text-orange-600 tabular-nums">
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>{sessionStreak}</span>
          </div>

          <div className="flex items-center gap-1.5 text-sm font-bold text-red-600 tabular-nums">
            <Heart className="h-4 w-4 fill-red-600" aria-hidden="true" />
            <span>
              {hearts}/{maxHearts}
            </span>
          </div>
        </div>
      </header>

      {/* Main Exercise Body */}
      <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 sm:py-10">
        <div className="mx-auto max-w-2xl">
          {outOfHearts ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center animate-pop-in">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                <Heart className="h-7 w-7" aria-hidden="true" />
              </div>
              <h2 className="mt-4 text-2xl font-extrabold text-slate-900">You ran out of hearts</h2>
              <p className="mt-2 text-sm text-slate-600">
                No worries — complete a quick 2-question practice round to earn hearts back, or reset
                your current session.
              </p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={onStartRefill}
                  className="btn-tactile-emerald rounded-xl px-6 py-3 text-sm font-bold cursor-pointer"
                >
                  Practice to Refill Hearts
                </button>
                <button
                  type="button"
                  onClick={onResetSession}
                  className="btn-tactile-neutral rounded-xl px-6 py-3 text-sm font-semibold cursor-pointer"
                >
                  Reset Session
                </button>
              </div>
            </div>
          ) : exercise ? (
            <div className={shakeCard ? 'animate-shake' : ''}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="tabular-nums">
                  {lessonTitle} · {masteredBaseIds.length}/{exercises.length} mastered
                  {exercise._isRepeat
                    ? ' · Repeat review'
                    : exercise._isSpacer
                      ? ' · Quick refresher'
                      : ''}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {introWords.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setShowWordGuide(true)}
                      className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:text-emerald-900 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Word guide
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowTranslit((v) => !v)}
                    className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
                  >
                    {showTranslit ? (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {showTranslit ? 'Hide pronunciation' : 'Show pronunciation'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-emerald-700 cursor-pointer"
                  >
                    <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Tip
                  </button>
                </div>
              </div>

              <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {exercise.promptLabel}
              </h1>

              {showHint && (
                <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 animate-slide-up">
                  {exercise.hint}
                </p>
              )}

              {/* Prompt Card for Translate / Script */}
              {(exercise.kannada || exercise.english) && exercise.type !== 'match-pairs' && (
                <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      {exercise.kannada ? (
                        <>
                          <div
                            className={`font-kannada font-bold text-slate-900 ${
                              exercise.type === 'script-sound' ? 'text-6xl leading-tight' : 'text-3xl sm:text-4xl'
                            }`}
                          >
                            {exercise.kannada}
                          </div>
                          {showTranslit && exercise.transliteration && (
                            <div className="mt-1.5 text-sm font-medium text-emerald-700">
                              {exercise.transliteration}
                            </div>
                          )}
                        </>
                      ) : (
                        <div className="text-2xl font-bold text-slate-900 sm:text-3xl">
                          “{exercise.english}”
                        </div>
                      )}
                    </div>

                    {exercise.kannada && (
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeak(
                            exercise.kannada,
                            exercise.transliteration ||
                              exercise.choices?.find((c) => c.id === exercise.correctChoiceId)?.label
                          )
                        }
                        className={`inline-flex h-12 w-12 items-center justify-center rounded-xl shrink-0 cursor-pointer transition-colors ${
                          speakingText === exercise.kannada
                            ? 'bg-emerald-600 text-white'
                            : 'btn-tactile-neutral text-emerald-700'
                        }`}
                        aria-label="Listen to Kannada pronunciation"
                        title="Listen"
                      >
                        <Volume2 className="h-5 w-5" />
                      </button>
                    )}
                  </div>
                  {speechNotice && <p className="mt-2 text-xs text-slate-500">{speechNotice}</p>}
                </div>
              )}

              {/* Choice Exercises */}
              {(exercise.type === 'translate-to-en' ||
                exercise.type === 'translate-to-kn' ||
                exercise.type === 'script-sound') && (
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {exercise.choices?.map((choice, idx) => {
                    const isSelected = selectedChoiceId === choice.id;
                    const isCorrectReveal =
                      feedback !== 'none' && choice.id === exercise.correctChoiceId;
                    const isWrongSelected =
                      feedback === 'wrong' && isSelected && choice.id !== exercise.correctChoiceId;

                    let cardStyle = 'btn-tactile-neutral text-slate-900';
                    if (isCorrectReveal) {
                      cardStyle =
                        'border-2 border-emerald-600 bg-emerald-50 text-emerald-900 shadow-none';
                    } else if (isWrongSelected) {
                      cardStyle = 'border-2 border-red-500 bg-red-50 text-red-900 shadow-none';
                    } else if (isSelected) {
                      cardStyle =
                        'border-2 border-emerald-600 bg-emerald-50 text-emerald-900 shadow-[0_3px_0_#059669]';
                    }

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        disabled={feedback !== 'none'}
                        onClick={() => setSelectedChoiceId(choice.id)}
                        className={`flex items-center gap-3 rounded-2xl p-4 text-left cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-current/20 text-xs font-bold tabular-nums shrink-0 opacity-70">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div
                            className={`font-bold ${
                              choice.kannada ? 'font-kannada text-xl' : 'text-base'
                            }`}
                          >
                            {choice.label}
                          </div>
                          {choice.sublabel && (showTranslit || exercise.type === 'script-sound') && (
                            <div className="mt-0.5 text-xs opacity-75">{choice.sublabel}</div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Word Bank Exercise */}
              {exercise.type === 'word-bank' && (
                <div className="mt-6 space-y-5">
                  <div className="min-h-[80px] rounded-2xl border-2 border-dashed border-slate-300 bg-white p-4">
                    {selectedTokenIds.length === 0 ? (
                      <p className="text-sm text-slate-400">
                        Tap the Kannada word tiles below to assemble the phrase.
                      </p>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        {selectedTokenIds.map((id) => {
                          const tok = exercise.tokens?.find((t) => t.id === id);
                          if (!tok) return null;
                          return (
                            <button
                              key={id}
                              type="button"
                              disabled={feedback !== 'none'}
                              onClick={() =>
                                setSelectedTokenIds((prev) => prev.filter((tId) => tId !== id))
                              }
                              className="rounded-xl border-2 border-emerald-600 bg-emerald-50 px-4 py-2 text-left text-emerald-900 cursor-pointer disabled:cursor-default"
                            >
                              <div className="font-kannada text-lg font-bold leading-snug">
                                {tok.text}
                              </div>
                              {showTranslit && tok.subtext && (
                                <div className="text-[11px] text-emerald-700">{tok.subtext}</div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap justify-center gap-3">
                    {exercise.tokens?.map((tok) => {
                      const used = selectedTokenIds.includes(tok.id);
                      return (
                        <button
                          key={tok.id}
                          type="button"
                          disabled={used || feedback !== 'none'}
                          onClick={() => setSelectedTokenIds((prev) => [...prev, tok.id])}
                          className={`rounded-xl px-4 py-2.5 text-left cursor-pointer ${
                            used
                              ? 'border border-slate-200 bg-slate-100 text-slate-300 cursor-default'
                              : 'btn-tactile-neutral'
                          }`}
                        >
                          <div className="font-kannada text-lg font-bold leading-snug">
                            {tok.text}
                          </div>
                          {showTranslit && tok.subtext && (
                            <div className="text-[11px] opacity-70">{tok.subtext}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Matching Pairs Exercise */}
              {exercise.type === 'match-pairs' && exercise.pairs && (
                <div className="mt-6 space-y-4">
                  {pairCorrection && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 animate-slide-up">
                      <div className="text-sm text-red-900">
                        <span className="font-kannada text-base font-bold">
                          {pairCorrection.kannada}
                        </span>{' '}
                        <span className="text-xs font-medium text-red-700">
                          ({pairCorrection.transliteration})
                        </span>{' '}
                        means <span className="font-bold">{pairCorrection.english}</span>.
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleSpeak(pairCorrection.kannada, pairCorrection.transliteration)
                        }
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          speakingText === pairCorrection.kannada
                            ? 'bg-red-600 text-white'
                            : 'border border-red-300 bg-white text-red-800 hover:bg-red-100'
                        }`}
                      >
                        <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Listen
                      </button>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-3">
                    {exercise.pairs.map((pair) => {
                      const matched = matchedPairIds.includes(pair.id);
                      const selected = selectedLeftId === pair.id;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          disabled={matched || feedback !== 'none'}
                          onClick={() => setSelectedLeftId(pair.id)}
                          className={`w-full rounded-2xl p-4 text-left cursor-pointer ${
                            matched
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 opacity-65 cursor-default'
                              : selected
                                ? mismatchFlash
                                  ? 'border-2 border-red-500 bg-red-50 text-red-900'
                                  : 'border-2 border-emerald-600 bg-emerald-50 text-emerald-900'
                                : 'btn-tactile-neutral'
                          }`}
                        >
                          <div className="font-kannada text-xl font-bold">{pair.kannada}</div>
                          {showTranslit && (
                            <div className="mt-0.5 text-xs opacity-75">{pair.transliteration}</div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="space-y-3">
                    {shuffledRightPairs.map((pair) => {
                      const matched = matchedPairIds.includes(pair.id);
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          disabled={matched || !selectedLeftId || feedback !== 'none'}
                          onClick={() => handlePairRightClick(pair.id)}
                          className={`flex h-[74px] w-full items-center rounded-2xl px-4 text-left text-sm font-bold cursor-pointer ${
                            matched
                              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 opacity-65 cursor-default'
                              : 'btn-tactile-neutral disabled:opacity-75 disabled:cursor-default'
                          }`}
                        >
                          {pair.english}
                        </button>
                      );
                    })}
                  </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      </main>

      {/* Sticky Bottom Action / Feedback Bar */}
      {!outOfHearts && exercise && (
        <footer
          className={`border-t px-4 py-4 sm:px-6 ${
            feedback === 'correct'
              ? 'border-emerald-200 bg-emerald-50'
              : feedback === 'wrong'
                ? 'border-red-200 bg-red-50'
                : 'border-slate-200 bg-white'
          }`}
        >
          <div className="mx-auto flex max-w-4xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            {feedback === 'correct' ? (
              <div className="flex items-start gap-3 animate-slide-up">
                <CheckCircle2 className="mt-0.5 h-6 w-6 text-emerald-600 shrink-0" aria-hidden="true" />
                <div>
                  <div className="text-base font-extrabold text-emerald-900">Correct!</div>
                  <p className="text-sm text-emerald-800">{feedbackMessage}</p>
                </div>
              </div>
            ) : feedback === 'wrong' ? (
              <div className="flex items-start gap-3 animate-slide-up flex-1 min-w-0">
                <XCircle className="mt-0.5 h-6 w-6 text-red-600 shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <div className="text-base font-extrabold text-red-900">
                    Not quite right — here is how to say it
                  </div>
                  {wrongDetail?.kannada ? (
                    <div className="mt-1.5 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-kannada text-lg font-bold text-red-950">
                          {wrongDetail.kannada}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeak(
                              wrongDetail.kannada,
                              wrongDetail.transliteration || wrongDetail.pronunciation
                            )
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
                            speakingText === wrongDetail.kannada
                              ? 'bg-red-700 text-white'
                              : 'border border-red-300 bg-white text-red-800 hover:bg-red-100'
                          }`}
                        >
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Listen
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSpeakRepeat(
                              wrongDetail.kannada,
                              wrongDetail.transliteration || wrongDetail.pronunciation,
                              2
                            )
                          }
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer whitespace-nowrap ${
                            speakingText === `repeat:${wrongDetail.kannada}`
                              ? 'bg-red-700 text-white'
                              : 'border border-red-300 bg-white text-red-800 hover:bg-red-100'
                          }`}
                        >
                          <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                          Repeat 2×
                        </button>
                      </div>
                      {mode !== 'refill' && (
                        <p className="text-xs font-semibold text-red-800">
                          Mixed back in randomly later — we will keep repeating until you get it right.
                        </p>
                      )}
                      {(wrongDetail.pronunciation || wrongDetail.transliteration) && (
                        <p className="text-sm font-semibold text-red-900">
                          Say it:{' '}
                          <span className="underline decoration-red-300 underline-offset-2">
                            {wrongDetail.pronunciation || wrongDetail.transliteration}
                          </span>
                          {wrongDetail.pronunciation &&
                            wrongDetail.transliteration &&
                            wrongDetail.pronunciation !== wrongDetail.transliteration && (
                              <span className="font-normal text-red-800">
                                {' '}
                                ({wrongDetail.transliteration})
                              </span>
                            )}
                        </p>
                      )}
                      {wrongDetail.english && (
                        <p className="text-xs text-red-800">
                          Meaning: <span className="font-semibold">{wrongDetail.english}</span>
                        </p>
                      )}
                      {wrongDetail.tip && (
                        <p className="text-xs text-red-700/90">{wrongDetail.tip}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-red-800">{feedbackMessage}</p>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-slate-500">
                Press <kbd className="rounded border border-slate-300 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd> to check your answer
              </div>
            )}

            {feedback === 'none' ? (
              exercise.type === 'match-pairs' ? (
                <span className="text-xs font-semibold text-slate-600 tabular-nums">
                  {matchedPairIds.length} / {exercise.pairs?.length ?? 0} pairs matched
                </span>
              ) : (
                <button
                  type="button"
                  disabled={!canCheck}
                  onClick={handleCheck}
                  className={`rounded-xl px-8 py-3 text-sm font-bold whitespace-nowrap cursor-pointer ${
                    canCheck
                      ? 'btn-tactile-emerald'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  Check Answer
                </button>
              )
            ) : (
              <button
                type="button"
                onClick={handleContinue}
                className={`rounded-xl px-8 py-3 text-sm font-bold whitespace-nowrap cursor-pointer ${
                  feedback === 'correct' ? 'btn-tactile-emerald' : 'btn-tactile-danger'
                }`}
              >
                {index + 1 >= exerciseQueue.length ? 'Finish Lesson' : 'Continue'}
              </button>
            )}
          </div>
        </footer>
      )}

      {/* Mid-Quiz Word Guide Cheat Sheet Modal */}
      {showWordGuide && introWords.length > 0 && (
        <div
          className="fixed inset-0 z-[55] flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="word-guide-title"
        >
          <div className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white animate-pop-in">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <h2 id="word-guide-title" className="text-lg font-bold text-slate-900">
                  Word Guide · {lessonTitle}
                </h2>
                <p className="text-xs text-slate-500">
                  Check English meanings and pronunciation anytime while learning.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowWordGuide(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                aria-label="Close word guide"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-3">
              {introWords.map((w) => (
                <div
                  key={w.kannada}
                  className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="font-kannada text-xl font-bold text-slate-900">
                        {w.kannada}
                      </span>
                      <span className="text-sm font-bold text-emerald-700">{w.english}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-600">
                      <span className="font-semibold">{w.pronunciation}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{w.transliteration}</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{w.usageNote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSpeak(w.kannada, w.transliteration)}
                    className={`inline-flex h-9 w-9 items-center justify-center rounded-lg shrink-0 cursor-pointer transition-colors ${
                      speakingText === w.kannada
                        ? 'bg-emerald-600 text-white'
                        : 'btn-tactile-neutral text-emerald-700'
                    }`}
                    aria-label={`Listen to ${w.transliteration}`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-200 px-6 py-3.5 text-right">
              <button
                type="button"
                onClick={() => setShowWordGuide(false)}
                className="btn-tactile-emerald rounded-xl px-6 py-2 text-sm font-bold cursor-pointer"
              >
                Back to Quiz
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
