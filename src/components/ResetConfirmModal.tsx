import { RotateCcw, X } from 'lucide-react';

interface ResetConfirmModalProps {
  open: boolean;
  xp: number;
  completedCount: number;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ResetConfirmModal({
  open,
  xp,
  completedCount,
  onCancel,
  onConfirm,
}: ResetConfirmModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-session-title"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 border border-slate-200 animate-pop-in">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
            <RotateCcw className="h-5 w-5" aria-hidden="true" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <h3 id="reset-session-title" className="mt-4 text-xl font-bold text-slate-900">
          Reset this session?
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          This clears all temporary learning data stored in your current browser tab session, including your{' '}
          <span className="font-semibold text-slate-900 tabular-nums">{xp} XP</span>,{' '}
          <span className="font-semibold text-slate-900 tabular-nums">
            {completedCount} completed {completedCount === 1 ? 'lesson' : 'lessons'}
          </span>
          , quiz scores, hearts, daily challenge progress, and session streak.
        </p>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            className="btn-tactile-neutral rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Keep learning
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="btn-tactile-danger rounded-xl px-5 py-2.5 text-sm font-semibold whitespace-nowrap cursor-pointer"
          >
            Reset Session
          </button>
        </div>
      </div>
    </div>
  );
}
