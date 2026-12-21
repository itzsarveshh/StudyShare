import { Database, X } from 'lucide-react';
import { useState } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';

export function DemoBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (isSupabaseConfigured || dismissed) return null;

  return (
    <div className="flex items-center justify-between gap-3 border-b border-indigo-200 bg-indigo-50 px-4 py-2 text-xs text-indigo-800 sm:px-6 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-200">
      <div className="flex items-center gap-2">
        <Database className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
        <span>
          <strong>Demo Mode:</strong> Running with local sample data. Add{' '}
          <code className="rounded bg-indigo-100 px-1 py-0.5 font-mono text-[11px] dark:bg-indigo-900/80">
            VITE_SUPABASE_URL
          </code>{' '}
          and{' '}
          <code className="rounded bg-indigo-100 px-1 py-0.5 font-mono text-[11px] dark:bg-indigo-900/80">
            VITE_SUPABASE_ANON_KEY
          </code>{' '}
          to <code className="font-mono text-[11px]">.env</code> to connect live Supabase Auth, PostgreSQL &amp; Storage.
        </span>
      </div>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded p-1 text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900"
        aria-label="Dismiss demo mode banner"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
