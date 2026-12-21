import {
  BookOpen,
  Clock,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  Moon,
  ShieldAlert,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { formatBytes, STORAGE_QUOTA_BYTES } from '../lib/constants';
import type { Folder, NavSection } from '../types';

interface SidebarProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  rootFolders: Folder[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  totalStorageBytes: number;
  pendingReportsCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeNav,
  onSelectNav,
  rootFolders,
  selectedFolderId,
  onSelectFolder,
  totalStorageBytes,
  pendingReportsCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { isAdmin } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const storagePercent = Math.min(
    100,
    Math.round((totalStorageBytes / STORAGE_QUOTA_BYTES) * 100)
  );

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browse', label: 'All Folders', icon: FolderOpen },
    { id: 'recent', label: 'Recent Uploads', icon: Clock },
    { id: 'popular', label: 'Popular Downloads', icon: TrendingUp },
  ];

  if (isAdmin) {
    navItems.push({
      id: 'admin',
      label: 'Admin Dashboard',
      icon: ShieldAlert,
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    });
  }

  const sidebarContent = (
    <div className="flex h-full flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      {/* Brand */}
      <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5 dark:border-slate-800">
        <button
          type="button"
          onClick={() => {
            onSelectNav('dashboard');
            onSelectFolder(null);
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900 dark:text-white">
              StudyShare
            </span>
            <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Class Drive
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Main Nav */}
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id && !(item.id === 'browse' && selectedFolderId);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  if (item.id !== 'browse') onSelectFolder(null);
                  else onSelectFolder(null);
                  onCloseMobile();
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge !== undefined && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Subject Folders */}
        <div className="mt-6">
          <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Subjects &amp; Folders
          </div>
          <div className="space-y-0.5">
            {rootFolders.map((folder) => {
              const isSelected = activeNav === 'browse' && selectedFolderId === folder.id;
              return (
                <button
                  key={folder.id}
                  type="button"
                  onClick={() => {
                    onSelectNav('browse');
                    onSelectFolder(folder.id);
                    onCloseMobile();
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                    isSelected
                      ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <span className="truncate">{folder.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Storage + Theme */}
      <div className="border-t border-slate-100 p-4 dark:border-slate-800">
        <div className="mb-3 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/70">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
              <HardDrive className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              Class Storage
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              {storagePercent}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300"
              style={{ width: `${Math.max(2, storagePercent)}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
            {formatBytes(totalStorageBytes)} of {formatBytes(STORAGE_QUOTA_BYTES)} used
          </p>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <span className="flex items-center gap-2">
            {theme === 'dark' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
          </span>
          <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500 dark:bg-slate-800 dark:text-slate-400">
            Switch
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[80vw]">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
