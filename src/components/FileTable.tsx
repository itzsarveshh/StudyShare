import {
  Download,
  Eye,
  FileQuestion,
  Flag,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  formatBytes,
  formatRelativeDate,
  isPreviewableExtension,
} from '../lib/constants';
import type { Folder, StudyFile } from '../types';
import { FileTypeBadge } from './FileTypeBadge';

interface FileTableProps {
  files: StudyFile[];
  folders: Folder[];
  loading?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  onPreview: (file: StudyFile) => void;
  onDownload: (file: StudyFile) => void;
  onDelete: (file: StudyFile) => void;
  onReport: (file: StudyFile) => void;
  onSelectFolder?: (folderId: string) => void;
}

export function FileTable({
  files,
  folders,
  loading = false,
  emptyTitle = 'No files found',
  emptySubtitle = 'Try adjusting your search or upload the first study material to this folder.',
  onPreview,
  onDownload,
  onDelete,
  onReport,
  onSelectFolder,
}: FileTableProps) {
  const { profile, isAdmin } = useAuth();

  const folderMap = new Map(folders.map((f) => [f.id, f]));

  const getFolderLabel = (folderId: string) => {
    const folder = folderMap.get(folderId);
    if (!folder) return 'General';
    if (folder.parent_id) {
      const parent = folderMap.get(folder.parent_id);
      return parent ? `${parent.name} / ${folder.name}` : folder.name;
    }
    return folder.name;
  };

  if (loading) {
    return (
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-2.5 w-1/3 animate-pulse rounded bg-slate-100 dark:bg-slate-800/70" />
              </div>
              <div className="hidden h-3 w-20 animate-pulse rounded bg-slate-100 sm:block dark:bg-slate-800" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
          <FileQuestion className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          {emptyTitle}
        </h3>
        <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
          {emptySubtitle}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
              <th className="py-3 pl-4 pr-3">File Name</th>
              <th className="hidden px-3 py-3 md:table-cell">Folder</th>
              <th className="hidden px-3 py-3 sm:table-cell">Uploaded By</th>
              <th className="hidden px-3 py-3 lg:table-cell">Size</th>
              <th className="hidden px-3 py-3 lg:table-cell">Uploaded</th>
              <th className="hidden px-3 py-3 sm:table-cell">Downloads</th>
              <th className="py-3 pl-3 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
            {files.map((file) => {
              const canDelete =
                isAdmin || (profile && file.uploader_id && file.uploader_id === profile.id);
              const previewable = isPreviewableExtension(file.extension);

              return (
                <tr
                  key={file.id}
                  className="group transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 pl-4 pr-2">
                    <div className="flex items-start gap-3">
                      <FileTypeBadge extension={file.extension} />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onPreview(file)}
                          className="block max-w-[180px] truncate text-left font-medium text-slate-900 hover:text-indigo-600 xl:max-w-[260px] dark:text-slate-100 dark:hover:text-indigo-400"
                        >
                          {file.name}
                        </button>
                        {file.description && (
                          <p className="mt-0.5 line-clamp-1 max-w-[180px] text-xs text-slate-500 xl:max-w-[260px] dark:text-slate-400">
                            {file.description}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-400 sm:hidden">
                          <span>{file.is_anonymous_upload ? 'Anonymous' : file.uploader_name}</span>
                          <span>·</span>
                          <span>{formatBytes(file.file_size)}</span>
                          <span>·</span>
                          <span>{file.download_count} dl</span>
                        </div>
                      </div>
                    </div>
                  </td>

                  <td className="hidden px-2.5 py-3 md:table-cell">
                    <button
                      type="button"
                      onClick={() => onSelectFolder?.(file.folder_id)}
                      className="inline-flex max-w-[140px] truncate rounded-lg bg-slate-100 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                    >
                      {getFolderLabel(file.folder_id)}
                    </button>
                  </td>

                  <td className="hidden px-3 py-3 sm:table-cell">
                    {file.is_anonymous_upload ? (
                      <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Anonymous
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {file.uploader_name}
                      </span>
                    )}
                  </td>

                  <td className="hidden whitespace-nowrap px-3 py-3 text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                    {formatBytes(file.file_size)}
                  </td>

                  <td className="hidden whitespace-nowrap px-3 py-3 text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                    {formatRelativeDate(file.created_at)}
                  </td>

                  <td className="hidden whitespace-nowrap px-3 py-3 text-xs font-medium text-slate-600 sm:table-cell dark:text-slate-300">
                    {file.download_count}
                  </td>

                  <td className="py-3 pl-3 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                        title={previewable ? 'Preview file' : 'View details'}
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownload(file)}
                        className="rounded-lg p-1.5 text-slate-500 transition hover:bg-indigo-50 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-400"
                        title="Download file"
                      >
                        <Download className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onReport(file)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40 dark:hover:text-amber-400"
                        title="Report inappropriate file"
                      >
                        <Flag className="h-4 w-4" />
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(file)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                          title="Delete file"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
