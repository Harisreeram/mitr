import { Flame, Heart, Trophy, Zap } from 'lucide-react';
import type { LevelInfo, SessionProgressState } from '../types/app';
import { PWAInstallButton } from './PWAInstallButton';

interface SessionStatsStripProps {
  session: SessionProgressState;
  levelInfo: LevelInfo;
  restoredNotice: boolean;
  onDismissNotice: () => void;
}

export function SessionStatsStrip({
  session,
  levelInfo,
  restoredNotice,
  onDismissNotice,
}: SessionStatsStripProps) {
  return (
    <section aria-label="Current session summary" className="border-b border-slate-200 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="grid grid-cols-2 gap-x-6 gap-y-2 sm:flex sm:items-center sm:gap-7">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-slate-900 tabular-nums">{session.xp}</span>
                <span className="text-xs text-slate-500">XP</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-orange-600 shrink-0" aria-hidden="true" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {session.sessionStreak}
                </span>
                <span className="text-xs text-slate-500">Streak</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Heart
                className={`h-4 w-4 shrink-0 ${
                  session.hearts > 0 ? 'text-red-600 fill-red-600' : 'text-slate-400'
                }`}
                aria-hidden="true"
              />
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  {session.hearts}/{session.maxHearts}
                </span>
                <span className="text-xs text-slate-500">Hearts</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <div className="flex items-baseline gap-1.5">
                <span className="text-sm font-bold text-slate-900 tabular-nums">
                  Lv {levelInfo.level}
                </span>
                <span className="text-xs text-slate-500">{levelInfo.title}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden lg:inline text-xs text-slate-500 whitespace-nowrap">
              Session storage only · clears when tab closes
            </span>
            <PWAInstallButton compact />
          </div>
        </div>

        {restoredNotice && (
          <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-slate-100 pt-2 text-xs text-emerald-800">
            <span>Temporary session progress restored from this browser tab.</span>
            <button
              type="button"
              onClick={onDismissNotice}
              className="font-semibold text-emerald-700 hover:text-emerald-900 whitespace-nowrap cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
