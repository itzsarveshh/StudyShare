import { Folder as FolderIcon, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Folder, StudyFile } from '../types';

interface FolderGridProps {
  folders: Folder[];
  allFolders: Folder[];
  files: StudyFile[];
  onOpenFolder: (folderId: string) => void;
  onCreateFolder?: () => void;
  onRenameFolder?: (folder: Folder) => void;
  onDeleteFolder?: (folder: Folder) => void;
  loading?: boolean;
}

export function FolderGrid({
  folders,
  allFolders,
  files,
  onOpenFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  loading = false,
}: FolderGridProps) {
  const { isAdmin } = useAuth();

  const getFolderFileCount = (folderId: string): number => {
    const childIds = new Set(
      allFolders.filter((f) => f.parent_id === folderId).map((f) => f.id)
    );
    return files.filter(
      (file) => file.folder_id === folderId || childIds.has(file.folder_id)
    ).length;
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, idx) => (
          <div
            key={idx}
            className="ss-panel h-24 animate-pulse rounded-2xl p-4"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-white/10" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-white/10" />
                <div className="h-2.5 w-1/3 rounded bg-white/5" />
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {folders.map((folder) => {
        const count = getFolderFileCount(folder.id);
        const subfolderCount = allFolders.filter((f) => f.parent_id === folder.id).length;

        return (
          <div
            key={folder.id}
            className="ss-panel group relative flex items-center justify-between rounded-2xl p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-400/45"
          >
            <button
              type="button"
              onClick={() => onOpenFolder(folder.id)}
              className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-all duration-200 group-hover:scale-105"
                style={{
                  backgroundColor: 'var(--ss-accent-soft)',
                  borderColor: 'var(--ss-border)',
                  color: 'var(--ss-accent)',
                }}
              >
                <FolderIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-white">
                  {folder.name}
                </h3>
                <p className="font-mono-tech mt-0.5 text-[11px] text-slate-400">
                  {count} {count === 1 ? 'file' : 'files'}
                  {subfolderCount > 0 ? ` · ${subfolderCount} units` : ''}
                </p>
              </div>
            </button>

            {isAdmin && (onRenameFolder || onDeleteFolder) && (
              <div className="ml-2 flex items-center gap-1 opacity-0 transition group-hover:opacity-100">
                {onRenameFolder && (
                  <button
                    type="button"
                    onClick={() => onRenameFolder(folder)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                    title="Rename folder"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDeleteFolder && (
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                    title="Delete folder"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      {isAdmin && onCreateFolder && (
        <button
          type="button"
          onClick={onCreateFolder}
          className="flex items-center justify-center gap-2 rounded-2xl border border-dashed p-4 text-sm font-medium transition hover:bg-white/5 hover:text-white"
          style={{
            borderColor: 'var(--ss-border-strong)',
            color: 'var(--ss-accent)',
          }}
        >
          <FolderPlus className="h-4 w-4" />
          New Folder
        </button>
      )}
    </div>
  );
}
