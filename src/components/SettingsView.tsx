import { Check, Palette, ShieldCheck, Sparkles } from 'lucide-react';
import { THEMES, useTheme } from '../context/ThemeContext';

export function SettingsView() {
  const { theme, setTheme, activeThemeMeta } = useTheme();

  return (
    <div className="animate-fade-in space-y-6">
      <div className="ss-panel ss-panel-corners rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p
              className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--ss-accent)' }}
            >
              <Palette className="h-3.5 w-3.5" />
              Appearance &amp; Preferences
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white">
              Settings &amp; Theme Selector
            </h1>
            <p className="mt-1 text-xs" style={{ color: 'var(--ss-text-secondary)' }}>
              Choose a visual theme for StudyShare. Your selection is saved automatically across visits.
            </p>
          </div>
          <div
            className="font-mono-tech inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
            style={{
              backgroundColor: 'var(--ss-accent-soft)',
              borderColor: 'var(--ss-border-strong)',
              color: 'var(--ss-accent)',
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Active: {activeThemeMeta.name}
          </div>
        </div>
      </div>

      {/* Live Visual Theme Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {THEMES.map((item) => {
          const isSelected = theme === item.id;
          const cardIsLight = Boolean(item.isLight);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTheme(item.id)}
              className={`group relative overflow-hidden rounded-2xl border p-4 text-left transition-all duration-200 hover:-translate-y-0.5 ${
                cardIsLight ? '' : 'ss-theme-card-dark'
              }`}
              style={{
                backgroundColor: item.swatches.surface,
                borderColor: isSelected
                  ? item.swatches.accent
                  : cardIsLight
                    ? '#cbd5e1'
                    : 'rgba(148, 163, 184, 0.2)',
                boxShadow: isSelected
                  ? `0 0 24px -8px ${item.swatches.accent}66, inset 0 1px 0 rgba(255,255,255,0.12)`
                  : cardIsLight
                    ? '0 2px 10px -4px rgba(15,23,42,0.08)'
                    : '0 10px 24px -18px rgba(0,0,0,0.75)',
              }}
            >
              {/* Mini live UI preview mockup */}
              <div
                className="mb-4 overflow-hidden rounded-xl border p-3"
                style={{
                  backgroundColor: item.swatches.bg,
                  borderColor: `${item.swatches.accent}33`,
                }}
              >
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.swatches.accent }}
                    />
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.swatches.accent2 }}
                    />
                    <span
                      className="h-1.5 w-12 rounded-full"
                      style={{
                        backgroundColor: cardIsLight ? '#cbd5e1' : 'rgba(255,255,255,0.15)',
                      }}
                    />
                  </div>
                  <span
                    className="h-3 w-10 rounded-md"
                    style={{
                      background: `linear-gradient(135deg, ${item.swatches.accent}, ${item.swatches.accent2})`,
                    }}
                  />
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {[1, 2, 3].map((slot) => (
                    <div
                      key={slot}
                      className="h-9 rounded-lg border p-1.5"
                      style={{
                        backgroundColor: item.swatches.surface,
                        borderColor: cardIsLight ? '#e2e8f0' : `${item.swatches.accent}26`,
                      }}
                    >
                      <div
                        className="mb-1 h-1.5 w-5 rounded-full"
                        style={{ backgroundColor: `${item.swatches.accent}88` }}
                      />
                      <div
                        className="h-1 w-8 rounded-full"
                        style={{
                          backgroundColor: cardIsLight ? '#cbd5e1' : 'rgba(255,255,255,0.15)',
                        }}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Theme Info */}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3
                      className="text-sm font-semibold"
                      style={{ color: cardIsLight ? '#0f172a' : '#ffffff' }}
                    >
                      {item.name}
                    </h3>
                    {item.badge && (
                      <span
                        className="font-mono-tech rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                        style={{
                          backgroundColor: `${item.swatches.accent}22`,
                          color: item.swatches.accent,
                        }}
                      >
                        {item.badge}
                      </span>
                    )}
                  </div>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: cardIsLight ? '#475569' : '#94a3b8' }}
                  >
                    {item.description}
                  </p>
                </div>

                <span
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition"
                  style={{
                    backgroundColor: isSelected ? item.swatches.accent : 'transparent',
                    borderColor: isSelected
                      ? item.swatches.accent
                      : cardIsLight
                        ? '#cbd5e1'
                        : 'rgba(148,163,184,0.3)',
                    color: isSelected
                      ? cardIsLight
                        ? '#ffffff'
                        : item.swatches.bg
                      : 'transparent',
                  }}
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
              </div>

              {/* Color Swatch Dots */}
              <div className="mt-3 flex items-center gap-2">
                {[
                  item.swatches.bg,
                  item.swatches.surface,
                  item.swatches.accent,
                  item.swatches.accent2,
                ].map((hex, i) => (
                  <span
                    key={`${item.id}-${i}`}
                    className="h-3.5 w-3.5 rounded-full border border-white/15"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
                <span className="font-mono-tech ml-auto text-[10px] text-slate-500">
                  {item.swatches.accent}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Security & Persistence Note */}
      <div className="ss-panel flex items-start gap-3 rounded-2xl p-4 text-xs">
        <ShieldCheck
          className="mt-0.5 h-4 w-4 shrink-0"
          style={{ color: 'var(--ss-accent)' }}
        />
        <p style={{ color: 'var(--ss-text-secondary)' }}>
          Theme preferences are stored locally in your browser. All authentication,
          file storage, uploads, and admin controls remain strictly enforced by Supabase
          Row Level Security (RLS).
        </p>
      </div>
    </div>
  );
}
