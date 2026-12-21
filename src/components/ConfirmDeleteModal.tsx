import { AlertCircle, AlertTriangle, Loader2, Trash2, X } from 'lucide-react';
import { formatBytes } from '../lib/constants';
import type { StudyFile } from '../types';

interface ConfirmDeleteModalProps {
  file: StudyFile | null;
  deleting: boolean;
  error?: string | null;
  contextLabel?: string;
  onCancel: () => void;
  onConfirm: (file: StudyFile) => void;
}

export function ConfirmDeleteModal({
  file,
  deleting,
  error = null,
  contextLabel,
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  if (!file) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-delete-title"
    >
      <div className="ss-panel animate-fade-in w-full max-w-md rounded-2xl p-6 shadow-2xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="confirm-delete-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                Delete File Permanently?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {contextLabel || 'This action cannot be undone.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600 disabled:opacity-50 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Close delete confirmation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="ss-subcard mb-4 rounded-xl p-3.5 text-xs">
          <p className="truncate font-semibold text-slate-900 dark:text-white">
            {file.name}
          </p>
          <p className="mt-1 text-slate-500 dark:text-slate-400">
            {formatBytes(file.file_size)} · Uploaded by{' '}
            {file.is_anonymous_upload ? 'Anonymous' : file.uploader_name}
          </p>
        </div>

        <p className="mb-4 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
          Both the cloud storage file and its database record will be permanently removed.
        </p>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={deleting}
            onClick={onCancel}
            className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={() => onConfirm(file)}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {deleting ? 'Deleting...' : 'Delete File'}
          </button>
        </div>
      </div>
    </div>
  );
}
