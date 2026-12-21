import {
  AlertCircle,
  CheckCircle2,
  FileUp,
  Loader2,
  ShieldAlert,
  UploadCloud,
  X,
} from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  ANON_UPLOADS_PER_HOUR_LIMIT,
  formatBytes,
  MAX_ANON_FILE_SIZE_BYTES,
  MAX_AUTH_FILE_SIZE_BYTES,
  validateUploadFile,
} from '../lib/constants';
import { studyShareService } from '../services/studyShareService';
import type { Folder, StudyFile } from '../types';
import { TurnstileWidget } from './TurnstileWidget';

interface UploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  folders: Folder[];
  defaultFolderId?: string | null;
  onUploaded: (file: StudyFile) => void;
  onRequireAuth: () => void;
}

export function UploadModal({
  isOpen,
  onClose,
  folders,
  defaultFolderId,
  onUploaded,
  onRequireAuth,
}: UploadModalProps) {
  const { profile, isAnonymous } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const rootFolders = useMemo(
    () => folders.filter((f) => !f.parent_id),
    [folders]
  );

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedRootId, setSelectedRootId] = useState<string>(() => {
    if (defaultFolderId) {
      const f = folders.find((x) => x.id === defaultFolderId);
      if (f) return f.parent_id || f.id;
    }
    return rootFolders[0]?.id || '';
  });
  const [selectedSubId, setSelectedSubId] = useState<string>(() => {
    if (defaultFolderId) {
      const f = folders.find((x) => x.id === defaultFolderId);
      if (f?.parent_id) return f.id;
    }
    return '';
  });
  const [description, setDescription] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const subfolders = folders.filter((f) => f.parent_id === selectedRootId);
  const targetFolderId = selectedSubId || selectedRootId || rootFolders[0]?.id;
  const maxLimit = isAnonymous ? MAX_ANON_FILE_SIZE_BYTES : MAX_AUTH_FILE_SIZE_BYTES;

  const handleFilePick = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    const check = validateUploadFile(file, isAnonymous);
    if (!check.valid) {
      setError(check.error || 'Invalid file.');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFilePick(e.dataTransfer.files[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) {
      onRequireAuth();
      return;
    }
    if (!selectedFile) {
      setError('Please select a file to upload.');
      return;
    }
    if (!targetFolderId) {
      setError('Please choose a destination folder.');
      return;
    }
    if (isAnonymous && !captchaToken) {
      setError('Please complete the human verification check before uploading as a guest.');
      return;
    }

    setError(null);
    setUploading(true);
    try {
      const created = await studyShareService.uploadFile({
        file: selectedFile,
        folderId: targetFolderId,
        description,
        profile,
        captchaToken: captchaToken || undefined,
      });
      onUploaded(created);
      setSelectedFile(null);
      setDescription('');
      setCaptchaToken(null);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="animate-fade-in relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <FileUp className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Upload Study Material
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Max {formatBytes(maxLimit)} · PDF, DOC, PPT, JPG, PNG, TXT, ZIP
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isAnonymous && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-semibold">Guest Upload Restrictions</p>
              <p className="mt-0.5">
                Displayed as <strong>Anonymous</strong>. Limited to{' '}
                {ANON_UPLOADS_PER_HOUR_LIMIT} uploads/hour and {formatBytes(MAX_ANON_FILE_SIZE_BYTES)} per file.
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Drag and drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
              dragActive
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                : 'border-slate-300 bg-slate-50/70 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-800/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.jpg,.jpeg,.png,.txt,.zip"
              className="hidden"
              onChange={(e) => handleFilePick(e.target.files?.[0])}
            />
            {selectedFile ? (
              <div className="flex flex-col items-center gap-1.5">
                <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                <p className="max-w-full truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {formatBytes(selectedFile.size)} · Click to replace
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1.5">
                <UploadCloud className="h-8 w-8 text-indigo-500" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  Drag &amp; drop your file here, or <span className="text-indigo-600 dark:text-indigo-400">browse</span>
                </p>
                <p className="text-xs text-slate-400">
                  Supports PDF, DOCX, PPTX, JPG/PNG, TXT, ZIP
                </p>
              </div>
            )}
          </div>

          {/* Folder selection */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Subject / Folder
              </label>
              <select
                value={selectedRootId}
                onChange={(e) => {
                  setSelectedRootId(e.target.value);
                  setSelectedSubId('');
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                {rootFolders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Unit / Subfolder
              </label>
              <select
                value={selectedSubId}
                onChange={(e) => setSelectedSubId(e.target.value)}
                disabled={subfolders.length === 0}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">
                  {subfolders.length === 0 ? 'No subfolders' : 'Root folder (All)'}
                </option>
                {subfolders.map((sub) => (
                  <option key={sub.id} value={sub.id}>
                    {sub.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
              Description (Optional)
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe what topics or exam chapters this covers..."
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {isAnonymous && <TurnstileWidget onVerify={setCaptchaToken} />}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading || !selectedFile}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {uploading && <Loader2 className="h-4 w-4 animate-spin" />}
              {uploading ? 'Uploading...' : 'Upload File'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
