import {
  BookOpen,
  Clock,
  FolderOpen,
  HardDrive,
  LayoutDashboard,
  MessageSquare,
  Palette,
  Settings,
  ShieldAlert,
  Sparkles,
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
  const { cycleTheme, activeThemeMeta } = useTheme();

  const storagePercent = Math.min(
    100,
    Math.round((totalStorageBytes / STORAGE_QUOTA_BYTES) * 100)
  );

  const navItems: {
    id: NavSection;
    label: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'browse', label: 'All Folders', icon: FolderOpen },
    { id: 'recent', label: 'Recent Uploads', icon: Clock },
    { id: 'popular', label: 'Popular Downloads', icon: TrendingUp },
    { id: 'chat', label: 'Chat Space', icon: MessageSquare },
    { id: 'creator', label: 'About Creator', icon: Sparkles },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (isAdmin) {
    navItems.splice(5, 0, {
      id: 'admin',
      label: 'Admin Dashboard',
      icon: ShieldAlert,
      badge: pendingReportsCount > 0 ? pendingReportsCount : undefined,
    });
  }

  const sidebarContent = (
    <div
      className="flex h-full flex-col border-r backdrop-blur-xl"
      style={{
        backgroundColor: 'var(--ss-header)',
        borderColor: 'var(--ss-border)',
      }}
    >
      {/* Brand */}
      <div
        className="flex h-16 items-center justify-between border-b px-5"
        style={{ borderColor: 'var(--ss-border)' }}
      >
        <button
          type="button"
          onClick={() => {
            onSelectNav('dashboard');
            onSelectFolder(null);
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl border"
            style={{
              background: 'linear-gradient(135deg, var(--ss-accent), var(--ss-accent-2))',
              borderColor: 'rgba(255,255,255,0.2)',
              color: 'var(--ss-accent-text)',
              boxShadow: '0 0 20px -6px var(--ss-accent-glow)',
            }}
          >
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <span className="font-display block text-base font-bold leading-tight tracking-tight text-white">
              StudyShare
            </span>
            <span
              className="mt-0.5 block truncate text-[10.5px] italic tracking-[0.01em]"
              style={{ color: 'var(--ss-accent)' }}
            >
              Created by Sarvesh Pandey
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"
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
            const isActive =
              activeNav === item.id && !(item.id === 'browse' && selectedFolderId);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectNav(item.id);
                  onSelectFolder(null);
                  onCloseMobile();
                }}
                className="flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm font-medium transition-all"
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--ss-accent-soft)',
                        borderColor: 'var(--ss-border-strong)',
                        color: 'var(--ss-accent)',
                        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
                      }
                    : {
                        backgroundColor: 'transparent',
                        borderColor: 'transparent',
                        color: 'var(--ss-text-secondary)',
                      }
                }
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className={isActive ? 'text-white' : ''}>{item.label}</span>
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
          <div className="font-mono-tech mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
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
                  className="flex w-full items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left text-xs font-medium transition hover:bg-white/5 hover:text-white"
                  style={
                    isSelected
                      ? {
                          backgroundColor: 'var(--ss-accent-soft)',
                          borderColor: 'var(--ss-border)',
                          color: 'var(--ss-accent)',
                        }
                      : {
                          borderColor: 'transparent',
                          color: 'var(--ss-text-secondary)',
                        }
                  }
                >
                  <FolderOpen
                    className="h-3.5 w-3.5 shrink-0"
                    style={{
                      color: isSelected ? 'var(--ss-accent)' : 'var(--ss-text-muted)',
                    }}
                  />
                  <span className="truncate">{folder.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Footer: Storage + Theme Quick Switch */}
      <div
        className="border-t p-3.5"
        style={{ borderColor: 'var(--ss-border)' }}
      >
        <div className="ss-subcard mb-2.5 rounded-xl p-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 font-medium text-slate-200">
              <HardDrive className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent)' }} />
              Class Storage
            </span>
            <span className="font-mono-tech text-[11px] text-slate-400">
              {storagePercent}%
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${Math.max(2, storagePercent)}%`,
                background: 'linear-gradient(90deg, var(--ss-accent), var(--ss-accent-2))',
              }}
            />
          </div>
          <p className="font-mono-tech mt-1.5 text-[10px] text-slate-400">
            {formatBytes(totalStorageBytes)} / {formatBytes(STORAGE_QUOTA_BYTES)}
          </p>
        </div>

        <button
          type="button"
          onClick={cycleTheme}
          className="ss-subcard flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-sky-400/50"
          title="Click to cycle themes, or open Settings for visual previews"
        >
          <span className="flex items-center gap-2">
            <Palette className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent)' }} />
            <span className="truncate">{activeThemeMeta.name}</span>
          </span>
          <span
            className="font-mono-tech rounded px-1.5 py-0.5 text-[9px] font-semibold uppercase"
            style={{
              backgroundColor: 'var(--ss-accent-soft)',
              color: 'var(--ss-accent)',
            }}
          >
            Cycle
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-64 max-w-[82vw]">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
