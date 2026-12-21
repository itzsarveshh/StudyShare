import { Database, LogOut, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { isSupabaseConfigured } from '../lib/supabase';

export function DemoBanner() {
  const { isDevPreview, exitDevPreview } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  const showDevPreview = import.meta.env.DEV && isDevPreview;
  if ((!showDevPreview && isSupabaseConfigured) || dismissed) return null;

  return (
    <div
      className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-xs sm:px-6"
      style={{
        backgroundColor: 'var(--ss-accent-soft)',
        borderColor: 'var(--ss-border)',
        color: 'var(--ss-text)',
      }}
    >
      <div className="flex items-center gap-2">
        <Database className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--ss-accent)' }} />
        {showDevPreview ? (
          <span>
            <strong style={{ color: 'var(--ss-accent)' }}>Dev Preview Mode:</strong>{' '}
            Local sample data active for UI preview only. Production builds always enforce live Supabase Auth &amp; RLS.
          </span>
        ) : (
          <span>
            <strong style={{ color: 'var(--ss-accent)' }}>Demo Mode:</strong> Running with local sample data. Add{' '}
            <code className="font-mono-tech rounded bg-black/30 px-1 py-0.5 text-[11px]">
              VITE_SUPABASE_URL
            </code>{' '}
            and{' '}
            <code className="font-mono-tech rounded bg-black/30 px-1 py-0.5 text-[11px]">
              VITE_SUPABASE_ANON_KEY
            </code>{' '}
            to <code className="font-mono-tech text-[11px]">.env</code>.
          </span>
        )}
      </div>
      <div className="flex items-center gap-2">
        {showDevPreview && (
          <button
            type="button"
            onClick={exitDevPreview}
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition hover:bg-white/10"
            style={{ borderColor: 'var(--ss-border-strong)', color: 'var(--ss-accent)' }}
          >
            <LogOut className="h-3 w-3" />
            Exit Preview
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="rounded p-1 opacity-70 transition hover:opacity-100"
          aria-label="Dismiss banner"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
