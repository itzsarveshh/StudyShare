export const MAX_AUTH_FILE_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_ANON_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
export const ANON_UPLOADS_PER_HOUR_LIMIT = 3;
export const STORAGE_QUOTA_BYTES = 1024 * 1024 * 1024; // 1 GB Free Tier Supabase limit

export const ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'ppt',
  'pptx',
  'jpg',
  'jpeg',
  'png',
  'txt',
  'zip',
] as const;

export const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
]);

export const REPORT_REASONS = [
  'Copyrighted or pirated material',
  'Spam or irrelevant content',
  'Inappropriate or offensive content',
  'Corrupted or unreadable file',
  'Wrong subject or folder',
  'Other',
] as const;

export function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const value = bytes / Math.pow(k, i);
  return `${value >= 10 || i === 0 ? value.toFixed(0) : value.toFixed(1)} ${sizes[i]}`;
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
  });
}

export function getFileExtension(filename: string): string {
  const parts = filename.split('.');
  return parts.length > 1 ? parts.pop()!.toLowerCase() : '';
}

export function validateUploadFile(
  file: File,
  isAnonymous: boolean
): { valid: boolean; error?: string; extension: string } {
  const ext = getFileExtension(file.name);
  if (!ALLOWED_EXTENSIONS.includes(ext as (typeof ALLOWED_EXTENSIONS)[number])) {
    return {
      valid: false,
      extension: ext,
      error: `Unsupported file type ".${ext}". Allowed: PDF, DOC/DOCX, PPT/PPTX, JPG/PNG, TXT, ZIP.`,
    };
  }

  // Some browsers leave mime type empty for certain files; allow if extension matches
  if (file.type && !ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      valid: false,
      extension: ext,
      error: `Invalid MIME type (${file.type}) for "${file.name}".`,
    };
  }

  const maxSize = isAnonymous ? MAX_ANON_FILE_SIZE_BYTES : MAX_AUTH_FILE_SIZE_BYTES;
  if (file.size > maxSize) {
    return {
      valid: false,
      extension: ext,
      error: `File exceeds the ${formatBytes(maxSize)} limit${isAnonymous ? ' for guest uploads' : ''}.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      extension: ext,
      error: 'Cannot upload an empty file.',
    };
  }

  return { valid: true, extension: ext };
}

export function isPreviewableExtension(ext: string): boolean {
  return ['pdf', 'jpg', 'jpeg', 'png', 'txt'].includes(ext.toLowerCase());
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
