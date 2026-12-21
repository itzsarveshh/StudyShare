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
  const { profile, isAdmin, isAnonymous } = useAuth();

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
      <div className="ss-panel overflow-hidden rounded-2xl">
        <div className="divide-y" style={{ borderColor: 'var(--ss-border)' }}>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-4">
              <div className="h-9 w-9 animate-pulse rounded-lg bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-1/2 animate-pulse rounded bg-white/10" />
                <div className="h-2.5 w-1/3 animate-pulse rounded bg-white/5" />
              </div>
              <div className="hidden h-3 w-20 animate-pulse rounded bg-white/5 sm:block" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (files.length === 0) {
    return (
      <div className="ss-panel flex flex-col items-center justify-center rounded-2xl border-dashed px-6 py-14 text-center">
        <div
          className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            backgroundColor: 'var(--ss-accent-soft)',
            borderColor: 'var(--ss-border)',
            color: 'var(--ss-accent)',
          }}
        >
          <FileQuestion className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-semibold text-white">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-xs text-slate-400">{emptySubtitle}</p>
      </div>
    );
  }

  return (
    <div className="ss-panel overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr
              className="font-mono-tech border-b text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400"
              style={{
                borderColor: 'var(--ss-border)',
                backgroundColor: 'rgba(255,255,255,0.02)',
              }}
            >
              <th className="py-3 pl-4 pr-2">File Name</th>
              <th className="hidden px-2.5 py-3 md:table-cell">Folder</th>
              <th className="hidden px-2.5 py-3 sm:table-cell">Uploaded By</th>
              <th className="hidden px-2.5 py-3 lg:table-cell">Size</th>
              <th className="hidden px-2.5 py-3 lg:table-cell">Uploaded</th>
              <th className="hidden px-2.5 py-3 sm:table-cell">Downloads</th>
              <th className="py-3 pl-2 pr-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {files.map((file, idx) => {
              const canDelete =
                isAdmin ||
                Boolean(
                  !isAnonymous &&
                    profile &&
                    !profile.is_banned &&
                    file.uploader_id &&
                    file.uploader_id === profile.id
                );
              const previewable = isPreviewableExtension(file.extension);

              return (
                <tr
                  key={file.id}
                  className="group transition hover:bg-white/[0.035]"
                  style={{
                    borderTop: idx > 0 ? '1px solid var(--ss-border)' : undefined,
                  }}
                >
                  <td className="py-3 pl-4 pr-2">
                    <div className="flex items-start gap-3">
                      <FileTypeBadge extension={file.extension} />
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onPreview(file)}
                          className="block max-w-[180px] truncate text-left font-medium text-white transition hover:opacity-85 xl:max-w-[260px]"
                          style={{ color: undefined }}
                        >
                          {file.name}
                        </button>
                        {file.description && (
                          <p className="mt-0.5 line-clamp-1 max-w-[180px] text-xs text-slate-400 xl:max-w-[260px]">
                            {file.description}
                          </p>
                        )}
                        <div className="font-mono-tech mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-400 sm:hidden">
                          <span>
                            {file.is_anonymous_upload ? 'Anonymous' : file.uploader_name}
                          </span>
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
                      title={getFolderLabel(file.folder_id)}
                      className="block max-w-[170px] truncate rounded-lg border px-2 py-1 text-left text-[11px] font-medium transition hover:text-white xl:max-w-[210px]"
                      style={{
                        backgroundColor: 'var(--ss-accent-soft)',
                        borderColor: 'var(--ss-border)',
                        color: 'var(--ss-accent)',
                      }}
                    >
                      {getFolderLabel(file.folder_id)}
                    </button>
                  </td>

                  <td className="hidden px-2.5 py-3 sm:table-cell">
                    {file.is_anonymous_upload ? (
                      <span className="font-mono-tech inline-flex items-center rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                        Anonymous
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-slate-200">
                        {file.uploader_name}
                      </span>
                    )}
                  </td>

                  <td className="font-mono-tech hidden whitespace-nowrap px-2.5 py-3 text-[11px] text-slate-400 lg:table-cell">
                    {formatBytes(file.file_size)}
                  </td>

                  <td className="font-mono-tech hidden whitespace-nowrap px-2.5 py-3 text-[11px] text-slate-400 lg:table-cell">
                    {formatRelativeDate(file.created_at)}
                  </td>

                  <td
                    className="font-mono-tech hidden whitespace-nowrap px-2.5 py-3 text-xs font-semibold sm:table-cell"
                    style={{ color: 'var(--ss-accent)' }}
                  >
                    {file.download_count}
                  </td>

                  <td className="py-3 pl-2 pr-4 text-right">
                    <div className="inline-flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => onPreview(file)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                        title={previewable ? 'Preview file' : 'View details'}
                      >
                        <Eye className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownload(file)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10"
                        style={{ color: 'var(--ss-accent)' }}
                        title="Download file"
                      >
                        <Download className="h-4 w-4" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onReport(file)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-amber-500/15 hover:text-amber-300"
                        title="Report inappropriate file"
                      >
                        <Flag className="h-4 w-4" />
                      </button>

                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => onDelete(file)}
                          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-400"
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
