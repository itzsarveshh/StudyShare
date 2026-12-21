import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  FolderOpen,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { ChatSpace } from './components/ChatSpace';
import { ConfirmDeleteModal } from './components/ConfirmDeleteModal';
import { CreatorSection } from './components/CreatorSection';
import { DemoBanner } from './components/DemoBanner';
import { FilePreviewModal } from './components/FilePreviewModal';
import { FileTable } from './components/FileTable';
import { FolderGrid } from './components/FolderGrid';
import { Header } from './components/Header';
import { ReportModal } from './components/ReportModal';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { UploadModal } from './components/UploadModal';
import { useAuth } from './context/AuthContext';
import { isSupabaseConfigured } from './lib/supabase';
import { studyShareService } from './services/studyShareService';
import type { FileSortBy, Folder, NavSection, StudyFile } from './types';

export function App() {
  const { profile, loading: authLoading, isAnonymous, isAdmin, isDevPreview } = useAuth();

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [files, setFiles] = useState<StudyFile[]>([]);
  const [pendingReportsCount, setPendingReportsCount] = useState(0);
  const [dataLoading, setDataLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<FileSortBy>('newest');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<StudyFile | null>(null);
  const [reportFile, setReportFile] = useState<StudyFile | null>(null);
  const [deleteFileTarget, setDeleteFileTarget] = useState<StudyFile | null>(null);
  const [deletingFile, setDeletingFile] = useState(false);
  const [deleteFileError, setDeleteFileError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    const inDevPreview = import.meta.env.DEV && isDevPreview;
    if (isSupabaseConfigured && !inDevPreview && !profile) {
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    try {
      const [fetchedFolders, fetchedFiles] = await Promise.all([
        studyShareService.getFolders(),
        studyShareService.getFiles(),
      ]);
      setFolders(fetchedFolders);
      setFiles(fetchedFiles);

      if (profile?.role === 'admin') {
        const reports = await studyShareService.getReports();
        setPendingReportsCount(reports.filter((r) => r.status === 'pending').length);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load study materials.');
    } finally {
      setDataLoading(false);
    }
  }, [profile, isDevPreview, notify]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeNav]);

  const rootFolders = useMemo(
    () => folders.filter((f) => !f.parent_id),
    [folders]
  );

  const currentFolder = useMemo(
    () => folders.find((f) => f.id === selectedFolderId) || null,
    [folders, selectedFolderId]
  );

  const parentFolder = useMemo(
    () =>
      currentFolder?.parent_id
        ? folders.find((f) => f.id === currentFolder.parent_id) || null
        : null,
    [folders, currentFolder]
  );

  const childFolders = useMemo(
    () =>
      selectedFolderId
        ? folders.filter((f) => f.parent_id === selectedFolderId)
        : rootFolders,
    [folders, selectedFolderId, rootFolders]
  );

  const totalStorageBytes = useMemo(
    () => files.reduce((sum, f) => sum + f.file_size, 0),
    [files]
  );

  const totalDownloads = useMemo(
    () => files.reduce((sum, f) => sum + f.download_count, 0),
    [files]
  );

  const filteredFiles = useMemo(() => {
    let list = [...files];

    if (activeNav === 'browse' && selectedFolderId) {
      const subIds = new Set(
        folders.filter((f) => f.parent_id === selectedFolderId).map((f) => f.id)
      );
      list = list.filter(
        (f) => f.folder_id === selectedFolderId || subIds.has(f.folder_id)
      );
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.description && f.description.toLowerCase().includes(q)) ||
          f.uploader_name.toLowerCase().includes(q)
      );
    }

    if (typeFilter !== 'all') {
      list = list.filter((f) => {
        const ext = f.extension.toLowerCase();
        if (typeFilter === 'doc') return ext === 'doc' || ext === 'docx';
        if (typeFilter === 'ppt') return ext === 'ppt' || ext === 'pptx';
        if (typeFilter === 'img') return ext === 'jpg' || ext === 'jpeg' || ext === 'png';
        return ext === typeFilter;
      });
    }

    if (activeNav === 'popular' || sortBy === 'popular') {
      list.sort((a, b) => b.download_count - a.download_count);
    } else if (sortBy === 'oldest') {
      list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
    } else if (sortBy === 'largest') {
      list.sort((a, b) => b.file_size - a.file_size);
    } else if (sortBy === 'name') {
      list.sort((a, b) => a.name.localeCompare(b.name));
    } else {
      list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    }

    return list;
  }, [files, folders, activeNav, selectedFolderId, searchQuery, typeFilter, sortBy]);

  const recentFiles = useMemo(
    () =>
      [...files]
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .slice(0, 5),
    [files]
  );

  const popularFiles = useMemo(
    () => [...files].sort((a, b) => b.download_count - a.download_count).slice(0, 5),
    [files]
  );

  const handleOpenFolder = (folderId: string) => {
    setActiveNav('browse');
    setSelectedFolderId(folderId);
  };

  const handleDownload = async (file: StudyFile) => {
    try {
      const url = await studyShareService.getSignedFileUrl(file, true);
      await studyShareService.incrementDownload(file.id);
      setFiles((prev) =>
        prev.map((f) =>
          f.id === file.id ? { ...f, download_count: f.download_count + 1 } : f
        )
      );
      const a = document.createElement('a');
      a.href = url;
      a.download = file.name;
      a.target = '_blank';
      document.body.appendChild(a);
      a.click();
      a.remove();
      notify(`Downloading ${file.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const handleDeleteFile = (file: StudyFile) => {
    if (!profile) {
      setAuthModalOpen(true);
      return;
    }
    setDeleteFileError(null);
    setDeleteFileTarget(file);
  };

  const handleConfirmDeleteFile = async (file: StudyFile) => {
    if (!profile) return;
    setDeletingFile(true);
    setDeleteFileError(null);
    try {
      await studyShareService.deleteFile(file, profile);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      setDeleteFileTarget(null);
      notify(`Deleted "${file.name}"`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Delete failed.';
      setDeleteFileError(msg);
      notify(msg);
    } finally {
      setDeletingFile(false);
    }
  };

  const handleCreateFolderInline = async () => {
    if (!profile || !isAdmin) return;
    const name = window.prompt(
      currentFolder ? `New subfolder inside "${currentFolder.name}":` : 'New subject folder name:'
    );
    if (!name?.trim()) return;
    try {
      await studyShareService.createFolder(name, selectedFolderId, profile);
      await loadData();
      notify(`Created folder "${name.trim()}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to create folder.');
    }
  };

  const handleRenameFolderInline = async (folder: Folder) => {
    if (!profile || !isAdmin) return;
    const next = window.prompt('Rename folder:', folder.name);
    if (!next?.trim() || next.trim() === folder.name) return;
    try {
      await studyShareService.renameFolder(folder.id, next, profile);
      await loadData();
      notify(`Renamed to "${next.trim()}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to rename folder.');
    }
  };

  const handleDeleteFolderInline = async (folder: Folder) => {
    if (!profile || !isAdmin) return;
    if (!window.confirm(`Delete "${folder.name}" and all its contents?`)) return;
    try {
      await studyShareService.deleteFolder(folder.id, profile);
      if (selectedFolderId === folder.id) setSelectedFolderId(null);
      await loadData();
      notify(`Deleted folder "${folder.name}"`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete folder.');
    }
  };

  const showSearchResults = searchQuery.trim().length > 0 && activeNav === 'dashboard';
  const mustAuthenticate =
    isSupabaseConfigured && !authLoading && !profile && !(import.meta.env.DEV && isDevPreview);

  return (
    <div className="relative flex min-h-screen" style={{ color: 'var(--ss-text)' }}>
      {/* Layered Futuristic Ambient Backdrop */}
      <div className="ss-backdrop" aria-hidden="true" />
      <div className="ss-grid-overlay" aria-hidden="true" />
      <div className="ss-top-beam" aria-hidden="true" />

      <div className="relative z-10 flex min-h-screen w-full">
        <Sidebar
          activeNav={activeNav}
          onSelectNav={setActiveNav}
          rootFolders={rootFolders}
          selectedFolderId={selectedFolderId}
          onSelectFolder={setSelectedFolderId}
          totalStorageBytes={totalStorageBytes}
          pendingReportsCount={pendingReportsCount}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <DemoBanner />
          <Header
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenUpload={() => {
              if (!profile) setAuthModalOpen(true);
              else setUploadModalOpen(true);
            }}
            onOpenAuth={() => setAuthModalOpen(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
            {activeNav === 'chat' ? (
              <ChatSpace
                onRequireAuth={() => setAuthModalOpen(true)}
                onNotify={notify}
              />
            ) : activeNav === 'creator' ? (
              <CreatorSection onNotify={notify} />
            ) : activeNav === 'settings' ? (
              <SettingsView />
            ) : activeNav === 'admin' && isAdmin ? (
              <AdminDashboard
                folders={folders}
                files={files}
                onRefreshData={loadData}
                onNotify={notify}
              />
            ) : showSearchResults ? (
              <div className="animate-fade-in space-y-4">
                <h1 className="text-lg font-bold text-white">
                  Search results for &ldquo;{searchQuery}&rdquo; ({filteredFiles.length})
                </h1>
                <FileTable
                  files={filteredFiles}
                  folders={folders}
                  loading={dataLoading}
                  onPreview={setPreviewFile}
                  onDownload={handleDownload}
                  onDelete={handleDeleteFile}
                  onReport={setReportFile}
                  onSelectFolder={handleOpenFolder}
                />
              </div>
            ) : activeNav === 'dashboard' ? (
              <div className="animate-fade-in space-y-8">
                {/* Redesigned Hero Panel */}
                <section className="ss-panel ss-panel-corners overflow-hidden rounded-2xl p-6 sm:p-7">
                  <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                    <div className="space-y-2.5">
                      <div
                        className="font-mono-tech inline-flex items-center gap-2 rounded-full border px-3 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em]"
                        style={{
                          backgroundColor: 'var(--ss-accent-soft)',
                          borderColor: 'var(--ss-border-strong)',
                          color: 'var(--ss-accent)',
                        }}
                      >
                        <Sparkles className="h-3 w-3" />
                        StudyShare · Class Repository
                      </div>
                      <h1 className="bg-gradient-to-r from-white via-sky-100 to-cyan-300 bg-clip-text text-2xl font-bold tracking-tight text-transparent sm:text-3xl">
                        {profile
                          ? isAnonymous
                            ? 'Welcome, Guest'
                            : `Welcome back, ${profile.full_name.split(' ')[0]}`
                          : 'Welcome to StudyShare'}
                      </h1>
                      <p
                        className="max-w-2xl text-sm"
                        style={{ color: 'var(--ss-text-secondary)' }}
                      >
                        Browse organized subject folders, preview lecture notes, and share academic resources securely with your classmates.
                      </p>

                      {/* Live Telemetry Pills */}
                      <div className="font-mono-tech flex flex-wrap items-center gap-2.5 pt-2 text-[11px]">
                        <span className="ss-subcard inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-slate-200">
                          <FolderOpen className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent)' }} />
                          {rootFolders.length} Subjects
                        </span>
                        <span className="ss-subcard inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-slate-200">
                          <FileText className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent-2)' }} />
                          {files.length} Files
                        </span>
                        <span className="ss-subcard inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-slate-200">
                          <Download className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent)' }} />
                          {totalDownloads} Downloads
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveNav('browse');
                          setSelectedFolderId(null);
                        }}
                        className="ss-subcard inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium text-white transition hover:border-sky-400/50"
                      >
                        <FolderOpen className="h-4 w-4" style={{ color: 'var(--ss-accent)' }} />
                        Browse All
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!profile) setAuthModalOpen(true);
                          else setUploadModalOpen(true);
                        }}
                        className="ss-btn-primary ss-btn-shine inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
                      >
                        <Upload className="h-4 w-4" />
                        Upload Material
                      </button>
                    </div>
                  </div>
                </section>

                {/* Subject Folders */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-base font-bold text-white">Subject Folders</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveNav('browse');
                        setSelectedFolderId(null);
                      }}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--ss-accent)' }}
                    >
                      View all
                    </button>
                  </div>
                  <FolderGrid
                    folders={rootFolders}
                    allFolders={folders}
                    files={files}
                    loading={dataLoading}
                    onOpenFolder={handleOpenFolder}
                    onCreateFolder={handleCreateFolderInline}
                    onRenameFolder={handleRenameFolderInline}
                    onDeleteFolder={handleDeleteFolderInline}
                  />
                </section>

                {/* Recently Uploaded */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4" style={{ color: 'var(--ss-accent)' }} />
                      <h2 className="text-base font-bold text-white">Recently Uploaded</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveNav('recent')}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--ss-accent)' }}
                    >
                      See all recent
                    </button>
                  </div>
                  <FileTable
                    files={recentFiles}
                    folders={folders}
                    loading={dataLoading}
                    onPreview={setPreviewFile}
                    onDownload={handleDownload}
                    onDelete={handleDeleteFile}
                    onReport={setReportFile}
                    onSelectFolder={handleOpenFolder}
                  />
                </section>

                {/* Popular Downloads */}
                <section className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-emerald-400" />
                      <h2 className="text-base font-bold text-white">Popular Downloads</h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveNav('popular')}
                      className="text-xs font-semibold hover:underline"
                      style={{ color: 'var(--ss-accent)' }}
                    >
                      See leaderboard
                    </button>
                  </div>
                  <FileTable
                    files={popularFiles}
                    folders={folders}
                    loading={dataLoading}
                    onPreview={setPreviewFile}
                    onDownload={handleDownload}
                    onDelete={handleDeleteFile}
                    onReport={setReportFile}
                    onSelectFolder={handleOpenFolder}
                  />
                </section>

                {/* Creator Spotlight Card */}
                <CreatorSection
                  compact
                  onOpenFull={() => setActiveNav('creator')}
                  onNotify={notify}
                />
              </div>
            ) : (
              /* Browse / Recent / Popular View */
              <div className="animate-fade-in space-y-5">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="space-y-1">
                    {activeNav === 'browse' && (
                      <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                        <button
                          type="button"
                          onClick={() => setSelectedFolderId(null)}
                          className="font-medium transition hover:text-white"
                        >
                          All Folders
                        </button>
                        {parentFolder && (
                          <>
                            <ChevronRight className="h-3.5 w-3.5" />
                            <button
                              type="button"
                              onClick={() => setSelectedFolderId(parentFolder.id)}
                              className="font-medium transition hover:text-white"
                            >
                              {parentFolder.name}
                            </button>
                          </>
                        )}
                        {currentFolder && (
                          <>
                            <ChevronRight className="h-3.5 w-3.5" />
                            <span className="font-semibold text-white">
                              {currentFolder.name}
                            </span>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      {activeNav === 'browse' && currentFolder && (
                        <button
                          type="button"
                          onClick={() => setSelectedFolderId(currentFolder.parent_id)}
                          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                          title="Back"
                        >
                          <ArrowLeft className="h-4 w-4" />
                        </button>
                      )}
                      <h1 className="text-xl font-bold text-white">
                        {activeNav === 'recent'
                          ? 'Recent Uploads'
                          : activeNav === 'popular'
                            ? 'Popular Downloads'
                            : currentFolder
                              ? currentFolder.name
                              : 'All Subject Folders'}
                      </h1>
                    </div>
                  </div>

                  {/* Filters */}
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="ss-subcard inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs">
                      <Filter className="h-3.5 w-3.5" style={{ color: 'var(--ss-accent)' }} />
                      <select
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                        className="bg-transparent font-medium text-slate-200 outline-none"
                      >
                        <option value="all" className="bg-slate-900">All Types</option>
                        <option value="pdf" className="bg-slate-900">PDF</option>
                        <option value="doc" className="bg-slate-900">DOC / DOCX</option>
                        <option value="ppt" className="bg-slate-900">PPT / PPTX</option>
                        <option value="img" className="bg-slate-900">JPG / PNG</option>
                        <option value="txt" className="bg-slate-900">TXT</option>
                        <option value="zip" className="bg-slate-900">ZIP</option>
                      </select>
                    </div>

                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as FileSortBy)}
                      className="ss-subcard rounded-xl px-3 py-1.5 text-xs font-medium text-slate-200 outline-none"
                    >
                      <option value="newest" className="bg-slate-900">Newest First</option>
                      <option value="popular" className="bg-slate-900">Most Downloaded</option>
                      <option value="largest" className="bg-slate-900">Largest Size</option>
                      <option value="name" className="bg-slate-900">Name (A-Z)</option>
                    </select>
                  </div>
                </div>

                {activeNav === 'browse' && childFolders.length > 0 && (
                  <FolderGrid
                    folders={childFolders}
                    allFolders={folders}
                    files={files}
                    loading={dataLoading}
                    onOpenFolder={handleOpenFolder}
                    onCreateFolder={handleCreateFolderInline}
                    onRenameFolder={handleRenameFolderInline}
                    onDeleteFolder={handleDeleteFolderInline}
                  />
                )}

                <FileTable
                  files={filteredFiles}
                  folders={folders}
                  loading={dataLoading}
                  onPreview={setPreviewFile}
                  onDownload={handleDownload}
                  onDelete={handleDeleteFile}
                  onReport={setReportFile}
                  onSelectFolder={handleOpenFolder}
                />
              </div>
            )}
          </main>

          <footer
            className="font-mono-tech border-t px-6 py-4 text-center text-[10.5px] tracking-[0.08em] text-slate-400"
            style={{ borderColor: 'var(--ss-border)' }}
          >
            StudyShare · Built with care by Sarvesh Pandey
          </footer>
        </div>
      </div>

      {/* Modals */}
      <AuthModal
        isOpen={authModalOpen || mustAuthenticate}
        allowClose={!mustAuthenticate}
        onClose={() => setAuthModalOpen(false)}
      />

      <UploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        folders={folders}
        defaultFolderId={selectedFolderId}
        onUploaded={(newFile) => {
          setFiles((prev) => [newFile, ...prev]);
          notify(`Uploaded "${newFile.name}"`);
        }}
        onRequireAuth={() => {
          setUploadModalOpen(false);
          setAuthModalOpen(true);
        }}
      />

      <FilePreviewModal
        file={previewFile}
        onClose={() => setPreviewFile(null)}
        onDownload={handleDownload}
        onReport={(f) => {
          setPreviewFile(null);
          setReportFile(f);
        }}
      />

      <ReportModal
        file={reportFile}
        onClose={() => setReportFile(null)}
        onReported={() => notify('Report submitted for admin review.')}
      />

      <ConfirmDeleteModal
        file={deleteFileTarget}
        deleting={deletingFile}
        error={deleteFileError}
        onCancel={() => {
          if (!deletingFile) {
            setDeleteFileTarget(null);
            setDeleteFileError(null);
          }
        }}
        onConfirm={handleConfirmDeleteFile}
      />

      {/* Toast notification */}
      {toast && (
        <div
          className="ss-panel animate-fade-in fixed bottom-5 right-5 z-50 rounded-xl px-4 py-2.5 text-xs font-medium text-white shadow-xl"
          style={{ borderColor: 'var(--ss-border-strong)' }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
