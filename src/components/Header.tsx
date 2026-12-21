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
  const { profile, isAnonymous, isAdmin, isDevPreview, signOut, switchDemoRole } =
    useAuth();
  const [menuOpen, setMenuOpen] = useState(false);

  const canSwitchDemoRole = !isSupabaseConfigured || (import.meta.env.DEV && isDevPreview);

  return (
    <header
      className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b px-4 backdrop-blur-xl sm:px-6"
      style={{
        backgroundColor: 'var(--ss-header)',
        borderColor: 'var(--ss-border)',
        boxShadow: '0 14px 36px -26px var(--ss-accent-glow)',
      }}
    >
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        {/* Global Search Bar */}
        <div className="relative max-w-xl flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--ss-accent)' }}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search notes, PYQs, subjects, or uploaders..."
            className="w-full rounded-xl border py-2 pl-10 pr-9 text-sm text-white placeholder-slate-400 outline-none transition focus:ring-2 focus:ring-sky-400/20"
            style={{
              backgroundColor: 'var(--ss-subcard)',
              borderColor: 'var(--ss-border)',
            }}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-white"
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
          className="ss-btn-primary ss-btn-shine inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold"
        >
          <Upload className="h-4 w-4" />
          <span className="hidden sm:inline">Upload</span>
        </button>

        {profile ? (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              className="ss-subcard flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left transition hover:border-sky-400/45"
            >
              <div
                className="flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold"
                style={
                  isAdmin
                    ? { backgroundColor: '#d97706', color: '#fff' }
                    : isAnonymous
                      ? { backgroundColor: '#334155', color: '#e2e8f0' }
                      : {
                          background:
                            'linear-gradient(135deg, var(--ss-accent), var(--ss-accent-2))',
                          color: 'var(--ss-accent-text)',
                        }
                }
              >
                {isAnonymous ? 'G' : profile.full_name.charAt(0).toUpperCase()}
              </div>
              <div className="hidden max-w-[130px] sm:block">
                <p className="truncate text-xs font-semibold text-white">
                  {isAnonymous ? 'Guest (Anonymous)' : profile.full_name}
                </p>
                <p className="truncate text-[10px] text-slate-400">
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
                <div
                  className="ss-panel animate-fade-in absolute right-0 z-20 mt-2 w-60 rounded-2xl p-2"
                  style={{ backgroundColor: 'var(--ss-surface-solid)' }}
                >
                  <div
                    className="border-b px-3 py-2"
                    style={{ borderColor: 'var(--ss-border)' }}
                  >
                    <p className="truncate text-xs font-semibold text-white">
                      {isAnonymous ? 'Guest User' : profile.full_name}
                    </p>
                    <p className="truncate text-[11px] text-slate-400">
                      {profile.email || 'Anonymous session'}
                    </p>
                    {isAdmin && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        <Shield className="h-3 w-3" />
                        Administrator
                      </span>
                    )}
                  </div>

                  {canSwitchDemoRole && (
                    <div
                      className="border-b py-2"
                      style={{ borderColor: 'var(--ss-border)' }}
                    >
                      <p className="font-mono-tech px-3 pb-1 text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                        Dev Role Switcher
                      </p>
                      {(['student', 'admin', 'guest'] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => {
                            switchDemoRole(r);
                            setMenuOpen(false);
                          }}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium capitalize text-slate-300 transition hover:bg-white/10 hover:text-white"
                        >
                          <UserIcon
                            className="h-3.5 w-3.5"
                            style={{ color: 'var(--ss-accent)' }}
                          />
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
                      className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition hover:bg-white/10"
                      style={{ color: 'var(--ss-accent)' }}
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
                    className="mt-1 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 transition hover:bg-rose-500/10"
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
            className="ss-subcard inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium text-white transition hover:border-sky-400/50"
          >
            <LogIn className="h-4 w-4" style={{ color: 'var(--ss-accent)' }} />
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
