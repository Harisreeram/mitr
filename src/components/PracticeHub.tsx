import { useState } from 'react';
import { Check, Heart, RefreshCw, Repeat, Volume2, Zap } from 'lucide-react';
import type { SessionProgressState } from '../types/app';
import { speakKannada, speakKannadaRepeat } from '../utils/audio';

interface PracticeHubProps {
  session: SessionProgressState;
  onStartPractice: () => void;
  onStartSpeedDrill: () => void;
  onStartRefill: () => void;
  onRemoveRepeatWord: (kannada: string) => void;
}

export function PracticeHub({
  session,
  onStartPractice,
  onStartSpeedDrill,
  onStartRefill,
  onRemoveRepeatWord,
}: PracticeHubProps) {
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const completedCount = Object.keys(session.completedLessons).length;
  const accuracy =
    session.totalAnswered > 0
      ? Math.round((session.totalCorrectAnswers / session.totalAnswered) * 100)
      : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-xs font-medium text-slate-500">
          Review drills · Offline-ready lesson content
        </p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
          Practice Hub
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
          Repeat new and tricky Kannada words until they stick. All scores and word lists stay
          strictly in your current tab session.
        </p>
      </div>

      {/* Summary Metrics */}
      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Lessons completed</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {completedCount}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">This browser tab session</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Session accuracy</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {accuracy === null ? '—' : `${accuracy}%`}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {session.totalCorrectAnswers} correct out of {session.totalAnswered}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Words to repeat</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">
            {session.wordsToRepeat.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Saved temporarily for this session</div>
        </div>
      </div>

      {/* Drill Cards */}
      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Quick Review</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              A 4-question mix drawn from your unlocked Kannada vocabulary, pairs, and phrase
              builders.
            </p>
            <div className="mt-3 text-xs text-slate-500 tabular-nums">4 questions · +20 XP</div>
          </div>
          <button
            type="button"
            onClick={onStartPractice}
            className="btn-tactile-emerald mt-6 w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer"
          >
            Start Review
          </button>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Mixed Challenge</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Push your memory across 6 varied exercises from greetings, numbers, food, and script
              vowels.
            </p>
            <div className="mt-3 text-xs text-slate-500 tabular-nums">6 questions · +35 XP</div>
          </div>
          <button
            type="button"
            onClick={onStartSpeedDrill}
            className="btn-tactile-marigold mt-6 w-full rounded-xl py-2.5 text-sm font-bold cursor-pointer"
          >
            Start Challenge
          </button>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Refill Hearts</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Practice 2 gentle review questions with zero heart penalties to restore your hearts
              back up to {session.maxHearts}.
            </p>
            <div className="mt-3 text-xs text-slate-500 tabular-nums">
              Current hearts: {session.hearts}/{session.maxHearts}
            </div>
          </div>
          <button
            type="button"
            onClick={onStartRefill}
            disabled={session.hearts >= session.maxHearts}
            className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold ${
              session.hearts >= session.maxHearts
                ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                : 'btn-tactile-neutral cursor-pointer'
            }`}
          >
            {session.hearts >= session.maxHearts ? 'Hearts Are Full' : 'Practice to Refill'}
          </button>
        </article>
      </div>

      {/* Repeat Words Memory Deck */}
      <section className="mt-10" aria-labelledby="repeat-words-heading">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="repeat-words-heading" className="text-xl font-bold text-slate-900">
              Words to Repeat
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Words you completed, flagged as “Repeat later”, or missed during quizzes appear here
              so you can hear and review them again anytime in this session.
            </p>
          </div>
          {session.wordsToRepeat.length > 0 && (
            <button
              type="button"
              onClick={onStartPractice}
              className="btn-tactile-emerald inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
              Quiz These Words
            </button>
          )}
        </div>

        {session.wordsToRepeat.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              Start a lesson or tap <strong>Repeat later</strong> on any new word card to build your
              personal repeat list for this browser tab session.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {session.wordsToRepeat.map((word) => {
              const singleKey = `single:${word.kannada}`;
              const repeatKey = `repeat:${word.kannada}`;
              return (
                <article
                  key={word.kannada}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="font-kannada text-2xl font-bold text-slate-900">
                        {word.kannada}
                      </span>
                      <span className="text-sm font-bold text-emerald-700">{word.english}</span>
                    </div>
                    <div className="mt-1 text-xs font-medium text-slate-600">
                      Say it:{' '}
                      <span className="font-semibold text-slate-900">{word.pronunciation}</span>
                      <span aria-hidden="true"> · </span>
                      <span>{word.transliteration}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-slate-500">{word.usageNote}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        speakKannada(word.kannada, word.transliteration, {
                          onStart: () => setSpeakingKey(singleKey),
                          onEnd: () => setSpeakingKey((cur) => (cur === singleKey ? null : cur)),
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        speakingKey === singleKey
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Listen
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        speakKannadaRepeat(word.kannada, word.transliteration, 2, {
                          onStart: () => setSpeakingKey(repeatKey),
                          onEnd: () => setSpeakingKey((cur) => (cur === repeatKey ? null : cur)),
                        })
                      }
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        speakingKey === repeatKey
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                      Repeat 2×
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveRepeatWord(word.kannada)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Remembered
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
