import { Award, CheckCircle2, Flame, HardDrive, RotateCcw, ShieldCheck, Wifi } from 'lucide-react';
import { LESSONS } from '../data/lessons';
import { useOnlineStatus, useServiceWorkerStatus } from '../hooks/usePWAInstall';
import type { LevelInfo, SessionProgressState } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';

interface SessionProgressViewProps {
  session: SessionProgressState;
  levelInfo: LevelInfo;
  onRequestReset: () => void;
}

export function SessionProgressView({
  session,
  levelInfo,
  onRequestReset,
}: SessionProgressViewProps) {
  const isOnline = useOnlineStatus();
  const cachedReady = useServiceWorkerStatus();

  const completedCount = Object.keys(session.completedLessons).length;
  const accuracy =
    session.totalAnswered > 0
      ? Math.round((session.totalCorrectAnswers / session.totalAnswered) * 100)
      : 0;

  const milestones = [
    {
      id: 'm1',
      title: 'First Step',
      desc: 'Complete 1 lesson in this session',
      done: completedCount >= 1,
    },
    {
      id: 'm2',
      title: 'Streak Builder',
      desc: 'Answer 5 questions right in a row',
      done: session.bestSessionStreak >= 5,
    },
    {
      id: 'm3',
      title: '50 XP Club',
      desc: 'Earn 50 temporary session XP',
      done: session.xp >= 50,
    },
    {
      id: 'm4',
      title: 'Unit Explorer',
      desc: 'Complete 3 lessons in this session',
      done: completedCount >= 3,
    },
  ];

  const formatTime = (ts: number) => {
    try {
      return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '—';
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Session overview · Browser SessionStorage only
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
            Temporary Progress
          </h1>
          <p className="mt-1.5 max-w-xl text-[15px] text-slate-600">
            Nothing here is permanently saved or sent to a server. Your progress restores when you
            refresh this page and clears automatically when the browser tab closes.
          </p>
        </div>

        <button
          type="button"
          onClick={onRequestReset}
          className="btn-tactile-danger inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold whitespace-nowrap self-start cursor-pointer"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Reset Session
        </button>
      </div>

      {/* Primary Metrics Grid */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Session XP</div>
          <div className="mt-1 text-2xl font-extrabold text-amber-600 tabular-nums">{session.xp}</div>
          <div className="mt-0.5 text-xs text-slate-500">
            Level {levelInfo.level} · {levelInfo.title}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Lessons Done</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700 tabular-nums">
            {completedCount}/{LESSONS.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">In this tab session</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Quiz Accuracy</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900 tabular-nums">
            {session.totalAnswered > 0 ? `${accuracy}%` : '—'}
          </div>
          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
            {session.totalCorrectAnswers}/{session.totalAnswered} correct
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Hearts & Streak</div>
          <div className="mt-1 text-2xl font-extrabold text-red-600 tabular-nums">
            {session.hearts}/{session.maxHearts}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500 tabular-nums">
            <Flame className="h-3.5 w-3.5 text-orange-600" aria-hidden="true" />
            Best streak {session.bestSessionStreak}
          </div>
        </div>
      </div>

      {/* Storage Disclosure + Offline Readiness */}
      <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-emerald-600" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">How your data is handled</h2>
          </div>
          <ul className="mt-3 space-y-2 text-sm text-slate-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>React memory + browser SessionStorage hold temporary XP, scores, hearts, and streak.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>No database, cloud sync, LocalStorage, IndexedDB, or backend server is used.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>No personal information is requested or stored anywhere.</span>
            </li>
          </ul>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-5 w-5 text-slate-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">Offline Static Cache</h2>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              All Kannada lesson text is bundled directly in the app. Your browser caches static
              app resources so Kannada Mitra remains usable without internet after its initial visit.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Wifi className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                {isOnline ? 'Connected' : 'Offline mode'}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Static cache: {cachedReady ? 'Ready' : 'Supported in standard browsers'}
              </span>
            </div>
          </div>

          <div className="mt-5">
            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Session Milestones */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">Session Milestones</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {milestones.map((m) => (
            <div
              key={m.id}
              className={`rounded-2xl border p-4 ${
                m.done ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <Award
                  className={`h-5 w-5 ${m.done ? 'text-amber-600' : 'text-slate-300'}`}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium text-slate-500">
                  {m.done ? 'Unlocked' : 'Pending'}
                </span>
              </div>
              <div className="mt-2.5 text-sm font-bold text-slate-900">{m.title}</div>
              <p className="mt-0.5 text-xs text-slate-600">{m.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Quiz Score History Table */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-slate-900">Quiz Scores (This Session)</h2>
        {session.quizScores.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-sm text-slate-600">
              No quiz attempts recorded in this tab session yet. Complete any lesson or review drill
              to see your temporary scores here.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[520px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">Lesson</th>
                  <th className="px-5 py-3">Mode</th>
                  <th className="px-5 py-3 text-right">Score</th>
                  <th className="px-5 py-3 text-right">Accuracy</th>
                  <th className="px-5 py-3 text-right">XP</th>
                  <th className="px-5 py-3 text-right">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {session.quizScores.map((record) => (
                  <tr key={record.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-semibold text-slate-900">{record.lessonTitle}</td>
                    <td className="px-5 py-3 capitalize text-slate-600">{record.mode}</td>
                    <td className="px-5 py-3 text-right font-medium text-slate-900 tabular-nums">
                      {record.score}/{record.total}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-emerald-700 tabular-nums">
                      {record.accuracy}%
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-amber-600 tabular-nums">
                      +{record.xpEarned}
                    </td>
                    <td className="px-5 py-3 text-right text-slate-500 tabular-nums">
                      {formatTime(record.timestamp)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
