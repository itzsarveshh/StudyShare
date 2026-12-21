import {
  ArrowLeft,
  ChevronRight,
  Clock,
  Filter,
  FolderOpen,
  Sparkles,
  TrendingUp,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { AuthModal } from './components/AuthModal';
import { DemoBanner } from './components/DemoBanner';
import { FilePreviewModal } from './components/FilePreviewModal';
import { FileTable } from './components/FileTable';
import { FolderGrid } from './components/FolderGrid';
import { Header } from './components/Header';
import { ReportModal } from './components/ReportModal';
import { Sidebar } from './components/Sidebar';
import { UploadModal } from './components/UploadModal';
import { useAuth } from './context/AuthContext';
import { isSupabaseConfigured } from './lib/supabase';
import { studyShareService } from './services/studyShareService';
import type { FileSortBy, Folder, NavSection, StudyFile } from './types';

export function App() {
  const { profile, loading: authLoading, isAnonymous, isAdmin } = useAuth();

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
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3500);
  }, []);

  const loadData = useCallback(async () => {
    if (isSupabaseConfigured && !profile) {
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
  }, [profile, notify]);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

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

  const filteredFiles = useMemo(() => {
    let list = [...files];

    // Folder scope
    if (activeNav === 'browse' && selectedFolderId) {
      const subIds = new Set(
        folders.filter((f) => f.parent_id === selectedFolderId).map((f) => f.id)
      );
      list = list.filter(
        (f) => f.folder_id === selectedFolderId || subIds.has(f.folder_id)
      );
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.description && f.description.toLowerCase().includes(q)) ||
          f.uploader_name.toLowerCase().includes(q)
      );
    }

    // Type filter
    if (typeFilter !== 'all') {
      list = list.filter((f) => {
        const ext = f.extension.toLowerCase();
        if (typeFilter === 'doc') return ext === 'doc' || ext === 'docx';
        if (typeFilter === 'ppt') return ext === 'ppt' || ext === 'pptx';
        if (typeFilter === 'img') return ext === 'jpg' || ext === 'jpeg' || ext === 'png';
        return ext === typeFilter;
      });
    }

    // Sort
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

  const handleDeleteFile = async (file: StudyFile) => {
    if (!profile) return;
    if (!window.confirm(`Delete "${file.name}" permanently?`)) return;
    try {
      await studyShareService.deleteFile(file, profile);
      setFiles((prev) => prev.filter((f) => f.id !== file.id));
      notify(`Deleted ${file.name}`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Delete failed.');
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

  // Require login or guest session in live Supabase mode
  const mustAuthenticate = isSupabaseConfigured && !authLoading && !profile;

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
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
          {activeNav === 'admin' && isAdmin ? (
            <AdminDashboard
              folders={folders}
              files={files}
              onRefreshData={loadData}
              onNotify={notify}
            />
          ) : showSearchResults ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  Search results for &ldquo;{searchQuery}&rdquo; ({filteredFiles.length})
                </h1>
              </div>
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
            <div className="space-y-8">
              {/* Welcome Header */}
              <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    Class Repository
                  </div>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {profile
                      ? isAnonymous
                        ? 'Welcome, Guest'
                        : `Welcome back, ${profile.full_name.split(' ')[0]}`
                      : 'Welcome to StudyShare'}
                  </h1>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Browse subject folders, download lecture notes, and share resources with your classmates.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav('browse');
                      setSelectedFolderId(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <FolderOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    Browse All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!profile) setAuthModalOpen(true);
                      else setUploadModalOpen(true);
                    }}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
                  >
                    <Upload className="h-4 w-4" />
                    Upload Material
                  </button>
                </div>
              </div>

              {/* Subject Folders */}
              <section className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Subject Folders
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveNav('browse');
                      setSelectedFolderId(null);
                    }}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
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
                    <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Recently Uploaded
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav('recent')}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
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
                    <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    <h2 className="text-base font-bold text-slate-900 dark:text-white">
                      Popular Downloads
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav('popular')}
                    className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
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
            </div>
          ) : (
            /* Browse / Recent / Popular View */
            <div className="space-y-5">
              {/* Breadcrumb + Title */}
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  {activeNav === 'browse' && (
                    <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => setSelectedFolderId(null)}
                        className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                      >
                        All Folders
                      </button>
                      {parentFolder && (
                        <>
                          <ChevronRight className="h-3.5 w-3.5" />
                          <button
                            type="button"
                            onClick={() => setSelectedFolderId(parentFolder.id)}
                            className="font-medium hover:text-indigo-600 dark:hover:text-indigo-400"
                          >
                            {parentFolder.name}
                          </button>
                        </>
                      )}
                      {currentFolder && (
                        <>
                          <ChevronRight className="h-3.5 w-3.5" />
                          <span className="font-semibold text-slate-900 dark:text-white">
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
                        className="rounded-lg p-1 text-slate-500 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                        title="Back"
                      >
                        <ArrowLeft className="h-4 w-4" />
                      </button>
                    )}
                    <h1 className="text-xl font-bold text-slate-900 dark:text-white">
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
                  <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                    <Filter className="h-3.5 w-3.5 text-slate-400" />
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="bg-transparent font-medium text-slate-700 outline-none dark:text-slate-200"
                    >
                      <option value="all">All Types</option>
                      <option value="pdf">PDF</option>
                      <option value="doc">DOC / DOCX</option>
                      <option value="ppt">PPT / PPTX</option>
                      <option value="img">JPG / PNG</option>
                      <option value="txt">TXT</option>
                      <option value="zip">ZIP</option>
                    </select>
                  </div>

                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as FileSortBy)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <option value="newest">Newest First</option>
                    <option value="popular">Most Downloaded</option>
                    <option value="largest">Largest Size</option>
                    <option value="name">Name (A-Z)</option>
                  </select>
                </div>
              </div>

              {/* Subfolders / Root folders when browsing */}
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

              {/* Files Table */}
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

      {/* Toast notification */}
      {toast && (
        <div className="animate-fade-in fixed bottom-5 right-5 z-50 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg dark:bg-slate-100 dark:text-slate-900">
          {toast}
        </div>
      )}
    </div>
  );
}

export default App;
