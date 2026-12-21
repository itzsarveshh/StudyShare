export type UserRole = 'student' | 'admin';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  role: UserRole;
  is_anonymous: boolean;
  is_banned: boolean;
  created_at: string;
}

export interface Folder {
  id: string;
  name: string;
  parent_id: string | null;
  slug: string;
  is_default: boolean;
  sort_order: number;
  created_by: string | null;
  created_at: string;
  file_count?: number;
}

export type FileExtension =
  | 'pdf'
  | 'doc'
  | 'docx'
  | 'ppt'
  | 'pptx'
  | 'jpg'
  | 'jpeg'
  | 'png'
  | 'txt'
  | 'zip';

export interface StudyFile {
  id: string;
  name: string;
  description: string | null;
  storage_path: string;
  file_size: number;
  mime_type: string;
  extension: string;
  folder_id: string;
  folder_name?: string;
  uploader_id: string | null;
  uploader_name: string;
  is_anonymous_upload: boolean;
  download_count: number;
  created_at: string;
  updated_at: string;
}

export type ReportStatus = 'pending' | 'resolved' | 'dismissed';

export interface FileReport {
  id: string;
  file_id: string;
  file_name?: string;
  reporter_id: string | null;
  reporter_name?: string;
  reason: string;
  details: string | null;
  status: ReportStatus;
  reviewed_by: string | null;
  created_at: string;
}

export interface ActivityLog {
  id: string;
  user_id: string | null;
  actor_name: string;
  action: string;
  target_type: 'file' | 'folder' | 'user' | 'report';
  target_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: string;
}

export type NavSection =
  | 'dashboard'
  | 'browse'
  | 'recent'
  | 'popular'
  | 'admin'
  | 'creator'
  | 'settings';

export type FileSortBy = 'newest' | 'oldest' | 'popular' | 'largest' | 'name';

export interface AdminStats {
  totalFiles: number;
  totalDownloads: number;
  totalUsers: number;
  anonymousUploads: number;
  pendingReports: number;
  totalStorageBytes: number;
  storageQuotaBytes: number;
}
