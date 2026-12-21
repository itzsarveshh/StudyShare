import { CheckCircle2, RefreshCw, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { TURNSTILE_SITE_KEY } from '../lib/supabase';

interface TurnstileWidgetProps {
  onVerify: (token: string | null) => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (
        el: HTMLElement,
        opts: {
          sitekey: string;
          callback: (token: string) => void;
          'expired-callback'?: () => void;
          'error-callback'?: () => void;
        }
      ) => string;
      remove?: (id: string) => void;
    };
  }
}

export function TurnstileWidget({ onVerify }: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [challengeSeed, setChallengeSeed] = useState(1);
  const [answer, setAnswer] = useState('');
  const [verified, setVerified] = useState(false);

  const challenge = useMemo(() => {
    const a = ((challengeSeed * 7) % 8) + 2;
    const b = ((challengeSeed * 5) % 9) + 1;
    return { a, b, sum: a + b };
  }, [challengeSeed]);

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;

    let widgetId: string | undefined;
    const renderWidget = () => {
      if (containerRef.current && window.turnstile) {
        widgetId = window.turnstile.render(containerRef.current, {
          sitekey: TURNSTILE_SITE_KEY,
          callback: (token) => {
            setVerified(true);
            onVerify(token);
          },
          'expired-callback': () => {
            setVerified(false);
            onVerify(null);
          },
          'error-callback': () => {
            setVerified(false);
            onVerify(null);
          },
        });
      }
    };

    if (window.turnstile) {
      renderWidget();
    } else {
      const existingScript = document.querySelector(
        'script[src*="challenges.cloudflare.com/turnstile"]'
      );
      if (!existingScript) {
        const script = document.createElement('script');
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
        script.async = true;
        script.defer = true;
        script.onload = renderWidget;
        document.head.appendChild(script);
      } else {
        existingScript.addEventListener('load', renderWidget);
      }
    }

    return () => {
      if (widgetId && window.turnstile?.remove) {
        window.turnstile.remove(widgetId);
      }
    };
  }, [onVerify]);

  if (TURNSTILE_SITE_KEY) {
    return <div ref={containerRef} className="my-2" />;
  }

  // Fallback human-verification challenge when Turnstile site key is not yet configured
  const handleInputChange = (val: string) => {
    setAnswer(val);
    if (parseInt(val.trim(), 10) === challenge.sum) {
      setVerified(true);
      onVerify('local-human-verified');
    } else {
      setVerified(false);
      onVerify(null);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/70">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <span>Guest Human Verification</span>
        </div>
        <button
          type="button"
          onClick={() => {
            setChallengeSeed((s) => s + 1);
            setAnswer('');
            setVerified(false);
            onVerify(null);
          }}
          className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
          title="New challenge"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh
        </button>
      </div>
      <div className="mt-2 flex items-center gap-3">
        <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
          {challenge.a} + {challenge.b} = ?
        </span>
        <input
          type="text"
          inputMode="numeric"
          value={answer}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder="Answer"
          className="w-24 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
        />
        {verified && (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            Verified
          </span>
        )}
      </div>
    </div>
  );
}
