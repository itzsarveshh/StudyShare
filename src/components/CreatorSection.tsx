import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Edit3,
  Code2,
  GraduationCap,
  Loader2,
  Mail,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatRelativeDate } from '../lib/constants';
import { studyShareService } from '../services/studyShareService';

const CREATOR_EMAIL = 'sarvesh22pandey@gmail.com';
const GITHUB_URL = 'https://github.com/itzsarveshh/StudyShare';
const DEFAULT_STUDY_STATUS = 'Status not updated yet.';

interface CreatorSectionProps {
  compact?: boolean;
  onOpenFull?: () => void;
  onNotify?: (msg: string) => void;
}

export function CreatorSection({
  compact = false,
  onOpenFull,
  onNotify,
}: CreatorSectionProps) {
  const { profile } = useAuth();

  // Only the exact authorized creator email with active admin role may see the editor.
  // Backend RLS independently enforces this on every database UPDATE request.
  const canEditStatus = Boolean(
    profile &&
      !profile.is_anonymous &&
      !profile.is_banned &&
      profile.role === 'admin' &&
      profile.email?.toLowerCase() === CREATOR_EMAIL
  );

  const [studyStatus, setStudyStatus] = useState<string>(DEFAULT_STUDY_STATUS);
  const [statusUpdatedAt, setStatusUpdatedAt] = useState<string | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(!compact);
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  useEffect(() => {
    if (compact) return;
    let active = true;
    setLoadingStatus(true);
    studyShareService
      .getCreatorStudyStatus()
      .then((res) => {
        if (!active) return;
        setStudyStatus(res.value || DEFAULT_STUDY_STATUS);
        setStatusUpdatedAt(res.updated_at);
      })
      .catch(() => {
        if (!active) return;
        setStudyStatus(DEFAULT_STUDY_STATUS);
      })
      .finally(() => {
        if (active) setLoadingStatus(false);
      });

    return () => {
      active = false;
    };
  }, [compact]);

  // Immediately close editor if account/role changes to unauthorized
  useEffect(() => {
    if (!canEditStatus && isEditingStatus) {
      setIsEditingStatus(false);
    }
  }, [canEditStatus, isEditingStatus]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(CREATOR_EMAIL);
      setCopiedEmail(true);
      onNotify?.('Email copied to clipboard');
      setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      onNotify?.(CREATOR_EMAIL);
    }
  };

  const startEditing = () => {
    if (!canEditStatus) return;
    setStatusFeedback(null);
    setDraftStatus(studyStatus === DEFAULT_STUDY_STATUS ? '' : studyStatus);
    setIsEditingStatus(true);
  };

  const saveStatus = async () => {
    if (!canEditStatus || !profile) return;
    const cleaned = draftStatus.trim();
    if (!cleaned) {
      setStatusFeedback({
        type: 'error',
        message: 'Study status cannot be empty.',
      });
      return;
    }

    setSavingStatus(true);
    setStatusFeedback(null);
    try {
      const updated = await studyShareService.updateCreatorStudyStatus(cleaned, profile);
      setStudyStatus(updated.value);
      setStatusUpdatedAt(updated.updated_at);
      setIsEditingStatus(false);
      setStatusFeedback({
        type: 'success',
        message: 'Study status saved for all visitors.',
      });
      onNotify?.('Study status updated');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save study status. Please try again.';
      setStatusFeedback({
        type: 'error',
        message: msg,
      });
      onNotify?.(msg);
    } finally {
      setSavingStatus(false);
    }
  };

  if (compact) {
    return (
      <section className="ss-panel ss-panel-corners ss-creator-sweep overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="relative z-10 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div
              className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border p-0.5 sm:h-20 sm:w-20"
              style={{
                borderColor: 'var(--ss-border-strong)',
                boxShadow: '0 0 28px -8px var(--ss-accent-glow)',
              }}
            >
              <picture>
                <source srcSet="/images/creator-sarvesh.webp" type="image/webp" />
                <img
                  src="/images/creator-sarvesh.jpg"
                  alt="Sarvesh Pandey — Creator of StudyShare"
                  className="h-full w-full rounded-[14px] object-cover object-top"
                  loading="lazy"
                />
              </picture>
            </div>
            <div>
              <p
                className="font-mono-tech inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
                style={{ color: 'var(--ss-accent)' }}
              >
                <Sparkles className="h-3 w-3" />
                Meet the Creator
              </p>
              <h2 className="mt-1 bg-gradient-to-r from-white via-sky-200 to-cyan-300 bg-clip-text text-xl font-bold tracking-tight text-transparent sm:text-2xl">
                Sarvesh Pandey
              </h2>
              <p className="text-xs" style={{ color: 'var(--ss-text-secondary)' }}>
                Creator &amp; Developer of StudyShare ·{' '}
                <a
                  href={`mailto:${CREATOR_EMAIL}`}
                  className="hover:underline"
                  style={{ color: 'var(--ss-accent)' }}
                >
                  {CREATOR_EMAIL}
                </a>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenFull && (
              <button
                type="button"
                onClick={onOpenFull}
                className="ss-btn-shine ss-subcard inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition hover:border-sky-400/50"
              >
                About Developer
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
            <a
              href={`mailto:${CREATOR_EMAIL}`}
              className="ss-btn-primary ss-btn-shine inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold"
            >
              <Mail className="h-3.5 w-3.5" />
              Contact
            </a>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      {/* Main Founder Showcase Card */}
      <section className="ss-panel ss-panel-corners ss-creator-sweep overflow-hidden rounded-2xl p-6 sm:p-8 lg:p-10">
        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          {/* Portrait Column */}
          <div className="flex justify-center lg:col-span-4 lg:justify-start">
            <div className="relative w-full max-w-[300px]">
              {/* Soft Ambient Halo */}
              <div
                className="pointer-events-none absolute -inset-3 rounded-3xl opacity-45 blur-2xl"
                style={{
                  background:
                    'radial-gradient(circle, var(--ss-accent) 0%, var(--ss-accent-2) 45%, transparent 75%)',
                }}
              />
              {/* Portrait Frame */}
              <div
                className="relative aspect-square overflow-hidden rounded-2xl border p-1.5"
                style={{
                  backgroundColor: 'var(--ss-bg)',
                  borderColor: 'var(--ss-border-strong)',
                  boxShadow:
                    '0 0 36px -10px var(--ss-accent-glow), inset 0 1px 0 rgba(255,255,255,0.12)',
                }}
              >
                <picture>
                  <source srcSet="/images/creator-sarvesh.webp" type="image/webp" />
                  <img
                    src="/images/creator-sarvesh.jpg"
                    alt="Sarvesh Pandey — Creator & Developer of StudyShare"
                    className="h-full w-full rounded-xl object-cover object-top"
                  />
                </picture>
              </div>
              <div
                className="font-mono-tech mt-3 flex items-center justify-center gap-2 text-[10px] uppercase tracking-[0.18em]"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                <span
                  className="animate-subtle-pulse inline-block h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: 'var(--ss-success)' }}
                />
                Builder · StudyShare Platform
              </div>
            </div>
          </div>

          {/* Identity & Intro Column */}
          <div className="space-y-5 lg:col-span-8">
            <div className="space-y-2.5">
              <div
                className="font-mono-tech inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em]"
                style={{
                  backgroundColor: 'var(--ss-accent-soft)',
                  borderColor: 'var(--ss-border-strong)',
                  color: 'var(--ss-accent)',
                }}
              >
                <Sparkles className="h-3 w-3" />
                About the Developer
              </div>

              <h1 className="bg-gradient-to-r from-white via-sky-200 to-cyan-300 bg-clip-text text-3xl font-bold tracking-tight text-transparent sm:text-4xl lg:text-5xl">
                Sarvesh Pandey
              </h1>

              <p
                className="text-sm font-medium sm:text-base"
                style={{ color: 'var(--ss-text-secondary)' }}
              >
                Creator &amp; Developer of{' '}
                <span className="font-semibold text-white">StudyShare</span>
              </p>
            </div>

            <p
              className="max-w-2xl text-sm leading-relaxed sm:text-[15px]"
              style={{ color: 'var(--ss-text-secondary)' }}
            >
              I built StudyShare to give college classmates a single, clean, and reliable
              space to organize lecture notes, assignments, previous year question papers,
              and reference books—without getting buried in scattered chat messages or dead
              links.
            </p>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href={`mailto:${CREATOR_EMAIL}`}
                className="ss-btn-primary ss-btn-shine inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                <Mail className="h-4 w-4" />
                Send Email
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="ss-subcard inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" style={{ color: 'var(--ss-accent)' }} />
                    Copy Email
                  </>
                )}
              </button>

              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ss-subcard inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-sky-400/50 hover:text-white"
              >
                <Code2 className="h-4 w-4" style={{ color: 'var(--ss-accent)' }} />
                GitHub Repo
                <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
              </a>
            </div>
          </div>
        </div>

        {/* 3-Column Info Grid */}
        <div
          className="relative z-10 mt-8 grid grid-cols-1 gap-4 border-t pt-8 md:grid-cols-3"
          style={{ borderColor: 'var(--ss-border)' }}
        >
          {/* About StudyShare */}
          <div className="ss-subcard rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--ss-accent-soft)',
                  borderColor: 'var(--ss-border)',
                  color: 'var(--ss-accent)',
                }}
              >
                <BookOpen className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-white">About StudyShare</h2>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--ss-text-secondary)' }}
            >
              A lightweight, Google Drive-inspired academic platform tailored for college
              students. Supports subject &amp; unit folders, fast search and filtering,
              guest browsing, secure cloud storage, file previews, reporting, and
              role-based admin moderation. A personal project built by Sarvesh Pandey.
            </p>
          </div>

          {/* Project Vision */}
          <div className="ss-subcard rounded-2xl p-5">
            <div className="mb-3 flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--ss-accent-soft)',
                  borderColor: 'var(--ss-border)',
                  color: 'var(--ss-accent-2)',
                }}
              >
                <Compass className="h-4 w-4" />
              </div>
              <h2 className="text-sm font-semibold text-white">Project Vision</h2>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--ss-text-secondary)' }}
            >
              Make study materials effortlessly accessible to every student—fast to upload,
              simple to discover, safe from spam, and clean enough to use comfortably
              before exams across desktop, tablet, and phone.
            </p>
          </div>

          {/* My Current Study Status (Shared via Supabase, Admin-only editing) */}
          <div className="ss-subcard rounded-2xl p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--ss-accent-soft)',
                    borderColor: 'var(--ss-border)',
                    color: 'var(--ss-accent)',
                  }}
                >
                  <GraduationCap className="h-4 w-4" />
                </div>
                <h2 className="text-sm font-semibold text-white">
                  My Current Study Status
                </h2>
              </div>

              {canEditStatus && !isEditingStatus && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition hover:text-white"
                  style={{
                    borderColor: 'var(--ss-border)',
                    color: 'var(--ss-accent)',
                  }}
                  title="Edit shared study status"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              )}
            </div>

            {statusFeedback && (
              <div
                role="status"
                className={`mb-2.5 flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium ${
                  statusFeedback.type === 'success'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300'
                }`}
              >
                {statusFeedback.type === 'success' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{statusFeedback.message}</span>
              </div>
            )}

            {canEditStatus && isEditingStatus ? (
              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  maxLength={500}
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  disabled={savingStatus}
                  placeholder="Write your current semester, subjects, or learning focus..."
                  className="w-full rounded-xl border bg-black/30 px-3 py-2 text-xs text-white outline-none focus:border-sky-400 disabled:opacity-60"
                  style={{ borderColor: 'var(--ss-border-strong)' }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-[10px] text-slate-400">
                    {draftStatus.trim().length}/500
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={() => {
                        setIsEditingStatus(false);
                        setStatusFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium text-slate-300 disabled:opacity-60"
                      style={{ borderColor: 'var(--ss-border)' }}
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={savingStatus}
                      onClick={saveStatus}
                      className="ss-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold disabled:opacity-60"
                    >
                      {savingStatus ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Save className="h-3 w-3" />
                      )}
                      {savingStatus ? 'Saving...' : 'Save'}
                    </button>
                  </div>
                </div>
              </div>
            ) : loadingStatus ? (
              <div className="space-y-2 py-1">
                <div className="h-3 w-5/6 animate-pulse rounded bg-white/10" />
                <div className="h-3 w-2/3 animate-pulse rounded bg-white/10" />
              </div>
            ) : (
              <div className="space-y-2">
                <p
                  className={`whitespace-pre-wrap text-xs leading-relaxed ${
                    studyStatus !== DEFAULT_STUDY_STATUS
                      ? 'text-slate-200'
                      : 'italic text-slate-400'
                  }`}
                >
                  {studyStatus}
                </p>
                {statusUpdatedAt && (
                  <p className="font-mono-tech text-[10px] text-slate-400">
                    Updated {formatRelativeDate(statusUpdatedAt)}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Direct Connect Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <a
          href={`mailto:${CREATOR_EMAIL}`}
          className="ss-panel group flex items-center justify-between rounded-2xl p-4 transition hover:border-sky-400/50"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                borderColor: 'var(--ss-border)',
                color: 'var(--ss-accent)',
              }}
            >
              <Mail className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Contact · Sarvesh Pandey
              </p>
              <p className="truncate text-sm font-semibold text-white">{CREATOR_EMAIL}</p>
            </div>
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: 'var(--ss-accent)' }}
          />
        </a>

        <a
          href="https://www.instagram.com/is_this_sarvesh/"
          target="_blank"
          rel="noopener noreferrer"
          className="ss-panel group flex items-center justify-between rounded-2xl p-4 transition hover:border-pink-400/50"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                borderColor: 'var(--ss-border)',
                color: 'var(--ss-accent)',
              }}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Instagram
              </p>
              <p className="truncate text-sm font-semibold text-white">@is_this_sarvesh</p>
            </div>
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: 'var(--ss-accent)' }}
          />
        </a>

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="ss-panel group flex items-center justify-between rounded-2xl p-4 transition hover:border-sky-400/50"
        >
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                borderColor: 'var(--ss-border)',
                color: 'var(--ss-accent-2)',
              }}
            >
              <Code2 className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Source Repository
              </p>
              <p className="truncate text-sm font-semibold text-white">itzsarveshh/StudyShare</p>
            </div>
          </div>
          <ArrowUpRight
            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: 'var(--ss-accent)' }}
          />
        </a>
      </section>
    </div>
  );
}
