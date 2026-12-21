import {
  Calendar,
  Download,
  FileText,
  Flag,
  HardDrive,
  Loader2,
  User,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  formatBytes,
  formatRelativeDate,
  isPreviewableExtension,
} from '../lib/constants';
import { isSupabaseConfigured } from '../lib/supabase';
import { studyShareService } from '../services/studyShareService';
import type { StudyFile } from '../types';
import { FileTypeBadge } from './FileTypeBadge';

interface FilePreviewModalProps {
  file: StudyFile | null;
  onClose: () => void;
  onDownload: (file: StudyFile) => void;
  onReport: (file: StudyFile) => void;
}

export function FilePreviewModal({
  file,
  onClose,
  onDownload,
  onReport,
}: FilePreviewModalProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!file) return;
    let active = true;
    setPreviewUrl(null);
    setTextContent(null);

    if (!isPreviewableExtension(file.extension)) return;

    setLoading(true);
    studyShareService
      .getSignedFileUrl(file, false)
      .then(async (url) => {
        if (!active) return;
        setPreviewUrl(url);
        if (file.extension.toLowerCase() === 'txt') {
          const res = await fetch(url);
          const txt = await res.text();
          if (active) setTextContent(txt);
        }
      })
      .catch(() => {
        if (active) setPreviewUrl(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [file]);

  if (!file) return null;

  const ext = file.extension.toLowerCase();
  const isImage = ext === 'jpg' || ext === 'jpeg' || ext === 'png';
  const isPdf = ext === 'pdf';
  const isTxt = ext === 'txt';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
      <div className="animate-fade-in flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-center gap-3">
            <FileTypeBadge extension={file.extension} />
            <div className="min-w-0">
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                {file.name}
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <User className="h-3 w-3" />
                  {file.is_anonymous_upload ? 'Anonymous' : file.uploader_name}
                </span>
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="h-3 w-3" />
                  {formatBytes(file.file_size)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatRelativeDate(file.created_at)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onReport(file)}
              className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-amber-50 hover:text-amber-600 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-amber-950/40"
              title="Report file"
            >
              <Flag className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDownload(file)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Download className="h-4 w-4" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Description */}
        {file.description && (
          <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-300">
            {file.description}
          </div>
        )}

        {/* Preview Area */}
        <div className="flex-1 overflow-auto bg-slate-100 p-4 dark:bg-slate-950">
          {loading ? (
            <div className="flex h-72 items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
            </div>
          ) : isTxt && textContent !== null ? (
            <pre className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
              {textContent}
            </pre>
          ) : isImage && previewUrl && (isSupabaseConfigured || previewUrl.startsWith('blob:')) ? (
            <div className="flex justify-center">
              <img
                src={previewUrl}
                alt={file.name}
                className="max-h-[62vh] rounded-xl object-contain shadow-sm"
              />
            </div>
          ) : isPdf && previewUrl && isSupabaseConfigured ? (
            <iframe
              src={previewUrl}
              title={file.name}
              className="h-[62vh] w-full rounded-xl border border-slate-200 bg-white dark:border-slate-800"
            />
          ) : (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
              <FileText className="mb-3 h-10 w-10 text-indigo-500" />
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {!isSupabaseConfigured && (isPdf || isImage)
                  ? 'Demo Mode Preview'
                  : 'Preview not available for this format'}
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                {!isSupabaseConfigured && (isPdf || isImage)
                  ? 'Connect your Supabase Storage credentials to preview real PDFs and images in-browser, or upload a local file right now to test live preview.'
                  : `.${ext.toUpperCase()} files can be downloaded directly to open on your device.`}
              </p>
              <button
                type="button"
                onClick={() => onDownload(file)}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <Download className="h-4 w-4" />
                Download {file.name}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
