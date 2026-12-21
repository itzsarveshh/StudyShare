import {
  Activity,
  AlertTriangle,
  Ban,
  CheckCircle,
  Download,
  FileText,
  FolderPlus,
  HardDrive,
  Pencil,
  Search,
  Shield,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { formatBytes, formatRelativeDate } from '../lib/constants';
import { studyShareService } from '../services/studyShareService';
import type {
  ActivityLog,
  AdminStats,
  FileReport,
  Folder,
  Profile,
  StudyFile,
} from '../types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { FileTypeBadge } from './FileTypeBadge';

interface AdminDashboardProps {
  folders: Folder[];
  files: StudyFile[];
  onRefreshData: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type AdminTab = 'overview' | 'files' | 'reports' | 'folders' | 'users';

export function AdminDashboard({
  folders,
  files,
  onRefreshData,
  onNotify,
}: AdminDashboardProps) {
  const { profile: currentAdmin } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [reports, setReports] = useState<FileReport[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  // File management & confirmation modal state
  const [fileSearch, setFileSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{
    file: StudyFile;
    reportId?: string;
  } | null>(null);
  const [deletingFile, setDeletingFile] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Folder creation form
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderParent, setNewFolderParent] = useState<string>('');

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [s, r, u, l] = await Promise.all([
        studyShareService.getAdminStats(),
        studyShareService.getReports(),
        studyShareService.getAllProfiles(),
        studyShareService.getActivityLogs(),
      ]);
      setStats(s);
      setReports(r);
      setUsers(u);
      setLogs(l);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to load admin data.');
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  if (!currentAdmin || currentAdmin.role !== 'admin') {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center text-sm text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
        Admin privileges required. Access is enforced by backend Row Level Security.
      </div>
    );
  }

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    try {
      await studyShareService.createFolder(
        newFolderName,
        newFolderParent || null,
        currentAdmin
      );
      setNewFolderName('');
      await Promise.all([onRefreshData(), loadAdminData()]);
      onNotify('Folder created.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to create folder.');
    }
  };

  const handleRenameFolder = async (folder: Folder) => {
    const next = window.prompt('Rename folder:', folder.name);
    if (!next || next.trim() === folder.name) return;
    try {
      await studyShareService.renameFolder(folder.id, next, currentAdmin);
      await onRefreshData();
      onNotify('Folder renamed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Rename failed.');
    }
  };

  const handleDeleteFolder = async (folder: Folder) => {
    if (
      !window.confirm(
        `Delete "${folder.name}" and all its subfolders/files? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await studyShareService.deleteFolder(folder.id, currentAdmin);
      await Promise.all([onRefreshData(), loadAdminData()]);
      onNotify('Folder deleted.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const folderMap = useMemo(
    () => new Map(folders.map((f) => [f.id, f])),
    [folders]
  );

  const getFolderLabel = (folderId: string) => {
    const folder = folderMap.get(folderId);
    if (!folder) return 'General';
    if (folder.parent_id) {
      const parent = folderMap.get(folder.parent_id);
      return parent ? `${parent.name} / ${folder.name}` : folder.name;
    }
    return folder.name;
  };

  const filteredAdminFiles = useMemo(() => {
    const q = fileSearch.trim().toLowerCase();
    if (!q) return files;
    return files.filter((f) => {
      const folderLabel = getFolderLabel(f.folder_id).toLowerCase();
      return (
        f.name.toLowerCase().includes(q) ||
        f.uploader_name.toLowerCase().includes(q) ||
        (f.description && f.description.toLowerCase().includes(q)) ||
        folderLabel.includes(q)
      );
    });
  }, [files, fileSearch, folderMap]);

  const handleRequestDeleteFile = (file: StudyFile, reportId?: string) => {
    setDeleteError(null);
    setDeleteTarget({ file, reportId });
  };

  const handleConfirmDeleteFile = async (file: StudyFile) => {
    setDeletingFile(true);
    setDeleteError(null);
    try {
      await studyShareService.deleteFile(file, currentAdmin);
      if (deleteTarget?.reportId) {
        await studyShareService.updateReportStatus(
          deleteTarget.reportId,
          'resolved',
          currentAdmin
        );
      }
      setDeleteTarget(null);
      await Promise.all([onRefreshData(), loadAdminData()]);
      onNotify(
        deleteTarget?.reportId
          ? 'Reported file deleted and report resolved.'
          : `Deleted "${file.name}" from storage and database.`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete file.';
      setDeleteError(msg);
      onNotify(msg);
    } finally {
      setDeletingFile(false);
    }
  };

  const handleDeleteReportedFile = async (report: FileReport) => {
    const target = files.find((f) => f.id === report.file_id);
    if (!target) {
      try {
        await studyShareService.updateReportStatus(report.id, 'resolved', currentAdmin);
        await loadAdminData();
        onNotify('Report marked resolved (file already removed).');
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'Failed to update report.');
      }
      return;
    }
    handleRequestDeleteFile(target, report.id);
  };

  const handleDismissReport = async (reportId: string) => {
    try {
      await studyShareService.updateReportStatus(reportId, 'dismissed', currentAdmin);
      await loadAdminData();
      onNotify('Report dismissed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to update report.');
    }
  };

  const handleToggleRole = async (user: Profile) => {
    if (user.id === currentAdmin.id) {
      onNotify('You cannot demote your own active admin account.');
      return;
    }
    const nextRole = user.role === 'admin' ? 'student' : 'admin';
    try {
      await studyShareService.updateUserRole(user.id, nextRole);
      await loadAdminData();
      onNotify(`Updated ${user.full_name} to ${nextRole}.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  const handleToggleBan = async (user: Profile) => {
    if (user.id === currentAdmin.id) return;
    try {
      await studyShareService.toggleUserBan(user.id, !user.is_banned);
      await loadAdminData();
      onNotify(user.is_banned ? `${user.full_name} unbanned.` : `${user.full_name} suspended.`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const rootFolders = folders.filter((f) => !f.parent_id);
  const storagePercent = stats
    ? Math.min(100, Math.round((stats.totalStorageBytes / stats.storageQuotaBytes) * 100))
    : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Backend-enforced moderation, storage monitoring, folder &amp; user management
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'overview', label: 'Overview' },
              { id: 'files', label: `Files (${files.length})` },
              {
                id: 'reports',
                label: `Reports (${reports.filter((r) => r.status === 'pending').length})`,
              },
              { id: 'folders', label: 'Folders' },
              { id: 'users', label: 'Users' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading && !stats ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
            />
          ))}
        </div>
      ) : (
        <>
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              {/* Stat cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Files</span>
                    <FileText className="h-4 w-4 text-indigo-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.totalFiles}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {stats.anonymousUploads} anonymous uploads
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Total Downloads</span>
                    <Download className="h-4 w-4 text-emerald-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.totalDownloads}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Across all subjects</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Registered Students</span>
                    <Users className="h-4 w-4 text-blue-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.totalUsers}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Active class accounts</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Pending Reports</span>
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  </div>
                  <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                    {stats.pendingReports}
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">Awaiting review</p>
                </div>
              </div>

              {/* Storage Monitor */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      Storage Usage Monitor
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {formatBytes(stats.totalStorageBytes)} / {formatBytes(stats.storageQuotaBytes)} ({storagePercent}%)
                  </span>
                </div>
                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${Math.max(2, storagePercent)}%` }}
                  />
                </div>
              </div>

              {/* Recent Activity Logs */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-3 flex items-center gap-2">
                  <Activity className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Recent Activity Logs
                  </h3>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {logs.slice(0, 8).map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between py-2.5 text-xs"
                    >
                      <div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {log.actor_name}
                        </span>{' '}
                        <span className="text-slate-500 dark:text-slate-400">
                          {log.action.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <span className="text-slate-400">
                        {formatRelativeDate(log.created_at)}
                      </span>
                    </div>
                  ))}
                  {logs.length === 0 && (
                    <p className="py-4 text-center text-xs text-slate-400">
                      No activity recorded yet.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'files' && (
            <div className="space-y-4">
              <div className="relative max-w-md">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={fileSearch}
                  onChange={(e) => setFileSearch(e.target.value)}
                  placeholder="Filter files by name, uploader, or folder..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-3 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>

              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
                {filteredAdminFiles.length === 0 ? (
                  <div className="p-10 text-center text-xs text-slate-500 dark:text-slate-400">
                    No matching files found.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
                          <th className="py-3 pl-4 pr-3">File</th>
                          <th className="hidden px-3 py-3 md:table-cell">Folder</th>
                          <th className="hidden px-3 py-3 sm:table-cell">Uploader</th>
                          <th className="hidden px-3 py-3 lg:table-cell">Size</th>
                          <th className="hidden px-3 py-3 lg:table-cell">Uploaded</th>
                          <th className="py-3 pl-3 pr-4 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredAdminFiles.map((file) => (
                          <tr
                            key={file.id}
                            className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-3 pl-4 pr-3">
                              <div className="flex items-center gap-3">
                                <FileTypeBadge extension={file.extension} />
                                <div className="min-w-0">
                                  <p className="max-w-[200px] truncate font-medium text-slate-900 xl:max-w-[280px] dark:text-white">
                                    {file.name}
                                  </p>
                                  <p className="text-[11px] text-slate-500 sm:hidden">
                                    {file.is_anonymous_upload
                                      ? 'Anonymous'
                                      : file.uploader_name}{' '}
                                    · {formatBytes(file.file_size)}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="hidden px-3 py-3 text-xs text-slate-600 md:table-cell dark:text-slate-300">
                              <span className="block max-w-[180px] truncate">
                                {getFolderLabel(file.folder_id)}
                              </span>
                            </td>
                            <td className="hidden px-3 py-3 text-xs sm:table-cell">
                              {file.is_anonymous_upload ? (
                                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                                  Anonymous
                                </span>
                              ) : (
                                <span className="font-medium text-slate-700 dark:text-slate-200">
                                  {file.uploader_name}
                                </span>
                              )}
                            </td>
                            <td className="hidden whitespace-nowrap px-3 py-3 text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                              {formatBytes(file.file_size)}
                            </td>
                            <td className="hidden whitespace-nowrap px-3 py-3 text-xs text-slate-500 lg:table-cell dark:text-slate-400">
                              {formatRelativeDate(file.created_at)}
                            </td>
                            <td className="py-3 pl-3 pr-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleRequestDeleteFile(file)}
                                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-600 hover:text-white dark:bg-rose-950/50 dark:text-rose-400 dark:hover:bg-rose-600 dark:hover:text-white"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'reports' && (
            <div className="space-y-3">
              {reports.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                  No file reports submitted yet.
                </div>
              ) : (
                reports.map((report) => (
                  <div
                    key={report.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 dark:text-white">
                          {report.file_name || 'Unknown File'}
                        </span>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${
                            report.status === 'pending'
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : report.status === 'resolved'
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          {report.status}
                        </span>
                      </div>
                      <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
                        Reason: {report.reason}
                      </p>
                      {report.details && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {report.details}
                        </p>
                      )}
                      <p className="text-[11px] text-slate-400">
                        Reported by {report.reporter_name || 'Anonymous'} ·{' '}
                        {formatRelativeDate(report.created_at)}
                      </p>
                    </div>

                    {report.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDismissReport(report.id)}
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          Dismiss
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteReportedFile(report)}
                          className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete File
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'folders' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateFolder}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row dark:border-slate-800 dark:bg-slate-900"
              >
                <input
                  type="text"
                  required
                  value={newFolderName}
                  onChange={(e) => setNewFolderName(e.target.value)}
                  placeholder="New folder or unit name..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <select
                  value={newFolderParent}
                  onChange={(e) => setNewFolderParent(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Top-level Subject Folder</option>
                  {rootFolders.map((rf) => (
                    <option key={rf.id} value={rf.id}>
                      Inside: {rf.name}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <FolderPlus className="h-4 w-4" />
                  Create
                </button>
              </form>

              <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
                {folders.map((f) => {
                  const parent = f.parent_id
                    ? folders.find((p) => p.id === f.parent_id)
                    : null;
                  return (
                    <div
                      key={f.id}
                      className="flex items-center justify-between px-4 py-3 text-sm"
                    >
                      <div>
                        <span className="font-medium text-slate-900 dark:text-white">
                          {parent ? `${parent.name} / ${f.name}` : f.name}
                        </span>
                        {f.is_default && (
                          <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                            Default
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleRenameFolder(f)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                          title="Rename"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteFolder(f)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'users' && (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-900/60">
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {users.map((u) => (
                      <tr key={u.id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {u.full_name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.email || 'Anonymous guest'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold capitalize ${
                              u.role === 'admin'
                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {u.role}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {u.is_banned ? (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600">
                              <Ban className="h-3.5 w-3.5" />
                              Suspended
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600">
                              <CheckCircle className="h-3.5 w-3.5" />
                              Active
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {u.id !== currentAdmin.id && !u.is_anonymous && (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleRole(u)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <Shield className="h-3 w-3" />
                                {u.role === 'admin' ? 'Make Student' : 'Make Admin'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleBan(u)}
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium ${
                                  u.is_banned
                                    ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                    : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                                }`}
                              >
                                {u.is_banned ? 'Unban' : 'Suspend'}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      <ConfirmDeleteModal
        file={deleteTarget?.file || null}
        deleting={deletingFile}
        error={deleteError}
        contextLabel={
          deleteTarget?.reportId
            ? 'This reported file will be deleted and the report marked resolved.'
            : 'Admin deletion removes this file for all students.'
        }
        onCancel={() => {
          if (!deletingFile) {
            setDeleteTarget(null);
            setDeleteError(null);
          }
        }}
        onConfirm={handleConfirmDeleteFile}
      />
    </div>
  );
}
