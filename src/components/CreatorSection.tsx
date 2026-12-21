import {
  ArrowUpRight,
  BookOpen,
  Check,
  Compass,
  Copy,
  Edit3,
  Code2,
  GraduationCap,
  Mail,
  RotateCcw,
  Save,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';

const CREATOR_EMAIL = 'sarvesh22pandey@gmail.com';
const GITHUB_URL = 'https://github.com/itzsarveshh/StudyShare';
const STUDY_STATUS_KEY = 'studyshare_creator_study_status';
const DEFAULT_STUDY_STATUS =
  'Click Edit to add your current semester, branch, subjects, or ongoing focus.';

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
  const [studyStatus, setStudyStatus] = useState<string>(() => {
    return localStorage.getItem(STUDY_STATUS_KEY) || '';
  });
  const [isEditingStatus, setIsEditingStatus] = useState(false);
  const [draftStatus, setDraftStatus] = useState('');
  const [copiedEmail, setCopiedEmail] = useState(false);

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
    setDraftStatus(studyStatus);
    setIsEditingStatus(true);
  };

  const saveStatus = () => {
    const cleaned = draftStatus.trim();
    setStudyStatus(cleaned);
    if (cleaned) {
      localStorage.setItem(STUDY_STATUS_KEY, cleaned);
    } else {
      localStorage.removeItem(STUDY_STATUS_KEY);
    }
    setIsEditingStatus(false);
    onNotify?.('Study status updated locally');
  };

  const resetStatus = () => {
    setDraftStatus('');
    setStudyStatus('');
    localStorage.removeItem(STUDY_STATUS_KEY);
    setIsEditingStatus(false);
    onNotify?.('Study status cleared');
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

          {/* Editable Current Study Status */}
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

              {!isEditingStatus && (
                <button
                  type="button"
                  onClick={startEditing}
                  className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium transition hover:text-white"
                  style={{
                    borderColor: 'var(--ss-border)',
                    color: 'var(--ss-accent)',
                  }}
                  title="Edit your study status"
                >
                  <Edit3 className="h-3 w-3" />
                  Edit
                </button>
              )}
            </div>

            {isEditingStatus ? (
              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  maxLength={280}
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value)}
                  placeholder="Write your current semester, subjects, or learning focus..."
                  className="w-full rounded-xl border bg-black/30 px-3 py-2 text-xs text-white outline-none focus:border-sky-400"
                  style={{ borderColor: 'var(--ss-border-strong)' }}
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={resetStatus}
                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Clear
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingStatus(false)}
                      className="inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium text-slate-300"
                      style={{ borderColor: 'var(--ss-border)' }}
                    >
                      <X className="h-3 w-3" />
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={saveStatus}
                      className="ss-btn-primary inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold"
                    >
                      <Save className="h-3 w-3" />
                      Save
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                <p
                  className={`text-xs leading-relaxed ${
                    studyStatus ? 'text-slate-200' : 'italic text-slate-400'
                  }`}
                >
                  {studyStatus || DEFAULT_STUDY_STATUS}
                </p>
                <p className="font-mono-tech text-[10px] text-slate-500">
                  Editable · saved in your browser
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Direct Connect Strip */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <a
          href={`mailto:${CREATOR_EMAIL}`}
          className="ss-panel group flex items-center justify-between rounded-2xl p-4 transition hover:border-sky-400/50"
        >
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                borderColor: 'var(--ss-border)',
                color: 'var(--ss-accent)',
              }}
            >
              <Mail className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Contact · Sarvesh Pandey
              </p>
              <p className="text-sm font-semibold text-white">{CREATOR_EMAIL}</p>
            </div>
          </div>
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: 'var(--ss-accent)' }}
          />
        </a>

        <a
          href={GITHUB_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="ss-panel group flex items-center justify-between rounded-2xl p-4 transition hover:border-sky-400/50"
        >
          <div className="flex items-center gap-3.5">
            <div
              className="flex h-10 w-10 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'var(--ss-accent-soft)',
                borderColor: 'var(--ss-border)',
                color: 'var(--ss-accent-2)',
              }}
            >
              <Code2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono-tech text-[10px] uppercase tracking-wider text-slate-400">
                Source Repository
              </p>
              <p className="text-sm font-semibold text-white">itzsarveshh/StudyShare</p>
            </div>
          </div>
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            style={{ color: 'var(--ss-accent)' }}
          />
        </a>
      </section>
    </div>
  );
}
