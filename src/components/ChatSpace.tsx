import {
  AlertCircle,
  Flag,
  Loader2,
  MessageSquare,
  RefreshCw,
  Send,
  Shield,
  Trash2,
  UserCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatRelativeDate } from '../lib/constants';
import { studyShareService } from '../services/studyShareService';
import type { ChatMessage } from '../types';

const GUEST_NAME_SESSION_KEY = 'studyshare_chat_guest_name';
const MAX_MESSAGE_LENGTH = 1000;
const MAX_NAME_LENGTH = 40;

const CHAT_REPORT_REASONS = [
  'Spam or flooding',
  'Harassment or inappropriate language',
  'Off-topic or misleading content',
  'Sharing unsafe links',
  'Other',
];

interface ChatSpaceProps {
  onRequireAuth: () => void;
  onNotify: (msg: string) => void;
}

export function ChatSpace({ onRequireAuth, onNotify }: ChatSpaceProps) {
  const { profile, isAnonymous, isAdmin } = useAuth();

  const [guestName, setGuestName] = useState<string>(() => {
    return sessionStorage.getItem(GUEST_NAME_SESSION_KEY) || '';
  });
  const [guestNameDraft, setGuestNameDraft] = useState('');
  const [guestNameError, setGuestNameError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [draftMessage, setDraftMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);

  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [reportReason, setReportReason] = useState<string>(CHAT_REPORT_REASONS[0]);
  const [reporting, setReporting] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  const needsGuestName = Boolean(profile && isAnonymous && !guestName.trim());
  const activeDisplayName = isAnonymous
    ? guestName.trim()
    : profile?.full_name || 'Student';

  const scrollToBottom = useCallback(() => {
    requestAnimationFrame(() => {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    });
  }, []);

  const loadMessages = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await studyShareService.getChatMessages();
      setMessages(data);
      scrollToBottom();
    } catch (err) {
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Unable to load messages. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }
    loadMessages();

    const unsubscribe = studyShareService.subscribeToChatMessages({
      onInsert: (newMsg) => {
        setMessages((prev) =>
          prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
        );
        scrollToBottom();
      },
      onDelete: (id) => {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      },
    });

    return () => {
      unsubscribe();
    };
  }, [profile, loadMessages, scrollToBottom]);

  const handleGuestNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guestNameDraft.replace(/\0/g, '').trim();
    if (!cleaned) {
      setGuestNameError('Please enter a display name to join the chat.');
      return;
    }
    if (cleaned.length > MAX_NAME_LENGTH) {
      setGuestNameError(`Display name must be ${MAX_NAME_LENGTH} characters or fewer.`);
      return;
    }
    sessionStorage.setItem(GUEST_NAME_SESSION_KEY, cleaned);
    setGuestName(cleaned);
    setGuestNameError(null);
    onNotify(`Joined chat as "${cleaned}" (Guest)`);
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!profile || needsGuestName || sending) return;

    const cleaned = draftMessage.replace(/\0/g, '').trim();
    if (!cleaned) {
      setSendError('Message cannot be empty.');
      return;
    }
    if (cleaned.length > MAX_MESSAGE_LENGTH) {
      setSendError(`Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
      return;
    }

    setSending(true);
    setSendError(null);
    try {
      const sent = await studyShareService.sendChatMessage({
        content: cleaned,
        displayName: activeDisplayName,
        profile,
      });
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent]
      );
      setDraftMessage('');
      scrollToBottom();
    } catch (err) {
      setSendError(
        err instanceof Error ? err.message : 'Failed to send message.'
      );
    } finally {
      setSending(false);
    }
  };

  const handleDeleteMessage = async (msg: ChatMessage) => {
    if (!profile || !isAdmin) return;
    if (!window.confirm(`Delete this message from "${msg.display_name}"?`)) {
      return;
    }
    setDeletingId(msg.id);
    try {
      await studyShareService.deleteChatMessage(msg.id, profile);
      setMessages((prev) => prev.filter((m) => m.id !== msg.id));
      onNotify('Chat message deleted.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete message.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile || !reportTarget) return;
    setReporting(true);
    try {
      await studyShareService.reportChatMessage({
        messageId: reportTarget.id,
        reason: reportReason,
        reporter: profile,
      });
      setReportTarget(null);
      onNotify('Message reported for admin review.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to report message.');
    } finally {
      setReporting(false);
    }
  };

  if (!profile) {
    return (
      <div className="ss-panel mx-auto max-w-lg rounded-2xl p-8 text-center">
        <div
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border"
          style={{
            backgroundColor: 'var(--ss-accent-soft)',
            borderColor: 'var(--ss-border)',
            color: 'var(--ss-accent)',
          }}
        >
          <MessageSquare className="h-6 w-6" />
        </div>
        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
          Community Chat Space
        </h1>
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
          Sign in with your student account or continue as a Guest to join the shared discussion room.
        </p>
        <button
          type="button"
          onClick={onRequireAuth}
          className="ss-btn-primary mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
        >
          Sign In / Continue as Guest
        </button>
      </div>
    );
  }

  return (
    <div className="animate-fade-in mx-auto flex h-[calc(100vh-11rem)] min-h-[520px] max-w-5xl flex-col gap-4">
      {/* Header */}
      <div className="ss-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
            style={{
              backgroundColor: 'var(--ss-accent-soft)',
              borderColor: 'var(--ss-border)',
              color: 'var(--ss-accent)',
            }}
          >
            <MessageSquare className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">
              Community Chat Space
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              #general · Plain-text academic discussion · No file uploads or attachments
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--ss-accent-soft)',
              borderColor: 'var(--ss-border)',
              color: 'var(--ss-accent)',
            }}
          >
            {isAdmin ? (
              <Shield className="h-3.5 w-3.5" />
            ) : isAnonymous ? (
              <UserRound className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
            {needsGuestName ? 'Guest (enter name)' : activeDisplayName}
          </span>
          <button
            type="button"
            onClick={loadMessages}
            className="ss-subcard rounded-lg p-2 text-slate-500 transition hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            title="Refresh messages"
            aria-label="Refresh messages"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Chat Container */}
      <div className="ss-panel relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl">
        {/* Guest Display Name Gate */}
        {needsGuestName ? (
          <div className="flex flex-1 items-center justify-center p-6">
            <form
              onSubmit={handleGuestNameSubmit}
              className="ss-subcard w-full max-w-sm space-y-4 rounded-2xl p-6"
            >
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-xl border"
                  style={{
                    backgroundColor: 'var(--ss-accent-soft)',
                    borderColor: 'var(--ss-border)',
                    color: 'var(--ss-accent)',
                  }}
                >
                  <UserRound className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Choose a Display Name
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Required for guests before joining #general
                  </p>
                </div>
              </div>

              {guestNameError && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{guestNameError}</span>
                </div>
              )}

              <div>
                <input
                  type="text"
                  maxLength={MAX_NAME_LENGTH}
                  value={guestNameDraft}
                  onChange={(e) => {
                    setGuestNameDraft(e.target.value);
                    setGuestNameError(null);
                  }}
                  placeholder="e.g. Alex (CS 1st Year)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  autoFocus
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Display name only — not a verified identity</span>
                  <span>{guestNameDraft.trim().length}/{MAX_NAME_LENGTH}</span>
                </div>
              </div>

              <button
                type="submit"
                className="ss-btn-primary w-full rounded-xl py-2.5 text-sm font-semibold"
              >
                Join Chat Space
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Message List */}
            <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
              {loading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="ss-subcard animate-pulse rounded-xl p-3.5">
                      <div className="mb-2 h-3 w-32 rounded bg-slate-200 dark:bg-white/10" />
                      <div className="h-3 w-3/4 rounded bg-slate-100 dark:bg-white/5" />
                    </div>
                  ))}
                </div>
              ) : loadError ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <AlertCircle className="mb-2 h-8 w-8 text-rose-500" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Could not load chat messages
                  </p>
                  <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                    {loadError}
                  </p>
                  <button
                    type="button"
                    onClick={loadMessages}
                    className="ss-subcard mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Retry
                  </button>
                </div>
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center p-6 text-center">
                  <MessageSquare className="mb-2 h-8 w-8 text-slate-400" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    No messages yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Start the conversation by asking a study question or sharing exam tips!
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isOwn = Boolean(profile.id && msg.user_id === profile.id);
                  return (
                    <div
                      key={msg.id}
                      className={`group flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl border px-4 py-2.5 sm:max-w-[75%] ${
                          isOwn
                            ? 'border-indigo-200 bg-indigo-50/80 dark:border-sky-500/30 dark:bg-sky-500/10'
                            : 'ss-subcard'
                        }`}
                      >
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-slate-900 dark:text-white">
                            {msg.display_name}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
                              msg.sender_type === 'admin'
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300'
                                : msg.sender_type === 'guest'
                                  ? 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                  : 'bg-indigo-100 text-indigo-700 dark:bg-sky-500/20 dark:text-sky-300'
                            }`}
                          >
                            {msg.sender_type}
                          </span>
                          <span className="font-mono-tech text-[10px] text-slate-400">
                            {formatRelativeDate(msg.created_at)}
                          </span>

                          <div className="ml-auto flex items-center gap-1 opacity-70 transition group-hover:opacity-100">
                            {!isOwn && (
                              <button
                                type="button"
                                onClick={() => {
                                  setReportTarget(msg);
                                  setReportReason(CHAT_REPORT_REASONS[0]);
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-amber-500/15 hover:text-amber-600 dark:hover:text-amber-400"
                                title="Report message"
                                aria-label="Report message"
                              >
                                <Flag className="h-3 w-3" />
                              </button>
                            )}
                            {isAdmin && (
                              <button
                                type="button"
                                disabled={deletingId === msg.id}
                                onClick={() => handleDeleteMessage(msg)}
                                className="rounded p-1 text-slate-400 hover:bg-rose-500/15 hover:text-rose-600 disabled:opacity-50 dark:hover:text-rose-400"
                                title="Delete message (Admin)"
                                aria-label="Delete message"
                              >
                                {deletingId === msg.id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Trash2 className="h-3 w-3" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                          {msg.content}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Plain-text Message Composer (strictly NO file uploads or attachments) */}
            <form
              onSubmit={handleSendMessage}
              className="border-t p-3 sm:p-4"
              style={{ borderColor: 'var(--ss-border)' }}
            >
              {sendError && (
                <div className="mb-2 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{sendError}</span>
                </div>
              )}

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <textarea
                    rows={1}
                    maxLength={MAX_MESSAGE_LENGTH}
                    value={draftMessage}
                    onChange={(e) => {
                      setDraftMessage(e.target.value);
                      if (sendError) setSendError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    disabled={sending || Boolean(loadError)}
                    placeholder="Write a plain-text message... (Enter to send)"
                    className="max-h-28 w-full resize-none rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                  <div className="mt-1 flex items-center justify-between px-1 text-[10px] text-slate-400">
                    <span>Text only — file uploads and attachments are disabled in Chat Space.</span>
                    <span className="font-mono-tech">
                      {draftMessage.length}/{MAX_MESSAGE_LENGTH}
                    </span>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={sending || Boolean(loadError) || !draftMessage.trim()}
                  className="ss-btn-primary mb-5 inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 text-sm font-semibold disabled:opacity-50"
                  aria-label="Send message"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </div>
            </form>
          </>
        )}
      </div>

      {/* Report Message Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSubmitReport}
            className="ss-panel animate-fade-in w-full max-w-sm space-y-4 rounded-2xl p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Report Message
              </h2>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="ss-subcard line-clamp-2 rounded-xl px-3 py-2 text-xs text-slate-600 dark:text-slate-300">
              &ldquo;{reportTarget.content}&rdquo;
            </p>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              {CHAT_REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={reporting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
              >
                {reporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Submit Report
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
