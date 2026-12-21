import {
  ChevronDown,
  LogIn,
  LogOut,
  Menu,
  Search,
  Shield,
  Upload,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenUpload: () => void;
  onOpenAuth: () => void;
  onOpenMobileMenu: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  onOpenUpload,
  onOpenAuth,
  onOpenMobileMenu,
}: HeaderProps) {
  const { profile, isAnonymous, isAdmin, signOut, switchDemoRole } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Global Search Bar */}
        <div className="relative max-w-xl flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, PYQs, subjects, or uploaders..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-9 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-800"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenUpload}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.99]"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">Upload</span>
        </button>

        {profile ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-left transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700/80"
            >
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white ${
                  isAdmin
                    ? 'bg-amber-600'
                    : isAnonymous
                      ? 'bg-slate-500'
                      : 'bg-indigo-600'
                }`}
              >
                {isAnonymous ? 'G' : profile.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="hidden max-w-[130px] sm:block">
                <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                  {isAnonymous ? 'Guest (Anonymous)' : profile.full_name}
                </p>
                <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                  {isAdmin ? 'Admin' : isAnonymous ? 'Guest access' : 'Student'}
                </p>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                />
                <div className="animate-fade-in absolute right-0 z-20 mt-2 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-slate-900">
                  <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                      {isAnonymous ? 'Guest User' : profile.full_name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {profile.email || 'Anonymous session'}
                    </p>
                    {isAdmin && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                        <Shield className="h-3 w-3" />
                        Administrator
                      </span>
                    )}
                  </div>

                  {!isSupabaseConfigured && (
                    <div className="border-b border-slate-100 py-2 dark:border-slate-800">
                      <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Demo Role Switcher
                      </p>
                      {(['student', 'admin', 'guest'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            switchDemoRole(r);
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium capitalize text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <UserIcon className="h-3.5 w-3.5 text-slate-400" />
                          Switch to {r}
                        </button>
                      ))}
                    </div>
                  )}

                  {isAnonymous && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenAuth();
                      }}
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-indigo-600 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:bg-indigo-950/50"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      Sign In / Register
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      signOut();
                    }}
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Log out
                  </button>
                </div>
              </>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={onOpenAuth}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <LogIn className="h-4 w-4" />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
