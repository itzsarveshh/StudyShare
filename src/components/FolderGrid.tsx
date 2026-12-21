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
            className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-2.5 w-1/3 rounded bg-slate-100 dark:bg-slate-800/70" />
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
            className="group relative flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-300 hover:shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
          >
            <button
              type="button"
              onClick={() => onOpenFolder(folder.id)}
              className="flex min-w-0 flex-1 items-center gap-3.5 text-left"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white dark:bg-indigo-950/60 dark:text-indigo-400">
                <FolderIcon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {folder.name}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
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
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                    title="Rename folder"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDeleteFolder && (
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(folder)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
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
          className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/60 p-4 text-sm font-medium text-slate-600 transition hover:border-indigo-400 hover:bg-indigo-50/40 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900/40 dark:text-slate-400 dark:hover:border-indigo-600 dark:hover:text-indigo-400"
        >
          <FolderPlus className="h-4 w-4" />
          New Folder
        </button>
      )}
    </div>
  );
}
