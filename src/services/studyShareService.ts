import {
  DEMO_ACTIVITY_LOGS,
  DEMO_FILES,
  DEMO_FOLDERS,
  DEMO_PROFILES,
  DEMO_REPORTS,
} from '../data/demoData';
import {
  STORAGE_QUOTA_BYTES,
  slugify,
  validateUploadFile,
} from '../lib/constants';
import { isSupabaseConfigured, STORAGE_BUCKET, supabase } from '../lib/supabase';
import type {
  ActivityLog,
  AdminStats,
  ChatMessage,
  FileReport,
  Folder,
  Profile,
  ReportStatus,
  StudyFile,
  UserRole,
} from '../types';

// In-memory store for Demo Mode (when Supabase credentials are not yet configured, or dev-only preview)
let devPreviewDataMode = false;
export function setDevPreviewDataMode(enabled: boolean) {
  if (import.meta.env.DEV) {
    devPreviewDataMode = enabled;
  }
}

function shouldUseDemoData(): boolean {
  return !isSupabaseConfigured || !supabase || (import.meta.env.DEV && devPreviewDataMode);
}

let demoFolders: Folder[] = [...DEMO_FOLDERS];
let demoFiles: StudyFile[] = [...DEMO_FILES];
let demoProfiles: Profile[] = [...DEMO_PROFILES];
let demoReports: FileReport[] = [...DEMO_REPORTS];
let demoLogs: ActivityLog[] = [...DEMO_ACTIVITY_LOGS];
const demoBlobUrls = new Map<string, string>();

export const studyShareService = {
  // ---------------- FOLDERS ----------------
  async getFolders(): Promise<Folder[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoFolders].sort((a, b) => a.sort_order - b.sort_order);
    }

    const { data, error } = await supabase
      .from('folders')
      .select('*')
      .order('sort_order', { ascending: true })
      .order('name', { ascending: true });

    if (error) throw new Error(error.message);
    return (data || []) as Folder[];
  },

  async createFolder(
    name: string,
    parentId: string | null,
    actor: Profile
  ): Promise<Folder> {
    const cleanName = name.trim();
    if (!cleanName) throw new Error('Folder name is required.');

    if (shouldUseDemoData() || !supabase) {
      const newFolder: Folder = {
        id: `folder-${Date.now()}`,
        name: cleanName,
        parent_id: parentId,
        slug: slugify(cleanName),
        is_default: false,
        sort_order: demoFolders.length + 1,
        created_by: actor.id,
        created_at: new Date().toISOString(),
      };
      demoFolders = [...demoFolders, newFolder];
      demoLogs = [
        {
          id: `log-${Date.now()}`,
          user_id: actor.id,
          actor_name: actor.full_name,
          action: 'created_folder',
          target_type: 'folder',
          target_id: newFolder.id,
          metadata: { name: cleanName },
          created_at: new Date().toISOString(),
        },
        ...demoLogs,
      ];
      return newFolder;
    }

    const { data, error } = await supabase
      .from('folders')
      .insert({
        name: cleanName,
        parent_id: parentId,
        slug: slugify(cleanName),
        is_default: false,
        sort_order: 99,
        created_by: actor.id,
      })
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase.from('activity_logs').insert({
      user_id: actor.id,
      actor_name: actor.full_name,
      action: 'created_folder',
      target_type: 'folder',
      target_id: data.id,
      metadata: { name: cleanName },
    });

    return data as Folder;
  },

  async renameFolder(folderId: string, newName: string, actor: Profile): Promise<Folder> {
    const cleanName = newName.trim();
    if (!cleanName) throw new Error('Folder name cannot be empty.');

    if (shouldUseDemoData() || !supabase) {
      const idx = demoFolders.findIndex((f) => f.id === folderId);
      if (idx === -1) throw new Error('Folder not found.');
      const updated = { ...demoFolders[idx], name: cleanName, slug: slugify(cleanName) };
      demoFolders[idx] = updated;
      return updated;
    }

    const { data, error } = await supabase
      .from('folders')
      .update({ name: cleanName, slug: slugify(cleanName) })
      .eq('id', folderId)
      .select()
      .single();

    if (error) throw new Error(error.message);

    await supabase.from('activity_logs').insert({
      user_id: actor.id,
      actor_name: actor.full_name,
      action: 'renamed_folder',
      target_type: 'folder',
      target_id: folderId,
      metadata: { name: cleanName },
    });

    return data as Folder;
  },

  async deleteFolder(folderId: string, actor: Profile): Promise<void> {
    if (shouldUseDemoData() || !supabase) {
      const toRemove = new Set<string>([folderId]);
      demoFolders
        .filter((f) => f.parent_id === folderId)
        .forEach((f) => toRemove.add(f.id));
      demoFolders = demoFolders.filter((f) => !toRemove.has(f.id));
      demoFiles = demoFiles.filter((file) => !toRemove.has(file.folder_id));
      return;
    }

    const { error } = await supabase.from('folders').delete().eq('id', folderId);
    if (error) throw new Error(error.message);

    await supabase.from('activity_logs').insert({
      user_id: actor.id,
      actor_name: actor.full_name,
      action: 'deleted_folder',
      target_type: 'folder',
      target_id: folderId,
    });
  },

  // ---------------- FILES ----------------
  async getFiles(): Promise<StudyFile[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoFiles].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    const { data, error } = await supabase
      .from('files')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as StudyFile[];
  },

  async uploadFile(params: {
    file: File;
    folderId: string;
    description: string;
    profile: Profile;
  }): Promise<StudyFile> {
    const { file, folderId, description, profile } = params;

    if (!profile || profile.is_anonymous) {
      throw new Error(
        'Registered student account required to upload files. Please sign in or register.'
      );
    }

    if (profile.is_banned) {
      throw new Error('Your account is suspended from uploading files.');
    }

    const validation = validateUploadFile(file, false);
    if (!validation.valid) {
      throw new Error(validation.error || 'Invalid file.');
    }

    if (shouldUseDemoData() || !supabase) {
      const id = `file-${Date.now()}`;
      const blobUrl = URL.createObjectURL(file);
      const storagePath = `${profile.id}/${Date.now()}_${file.name}`;
      demoBlobUrls.set(storagePath, blobUrl);

      const newFile: StudyFile = {
        id,
        name: file.name,
        description: description.trim() || null,
        storage_path: storagePath,
        file_size: file.size,
        mime_type: file.type || 'application/octet-stream',
        extension: validation.extension,
        folder_id: folderId,
        uploader_id: profile.id,
        uploader_name: profile.full_name,
        is_anonymous_upload: false,
        download_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      demoFiles = [newFile, ...demoFiles];
      demoLogs = [
        {
          id: `log-${Date.now()}`,
          user_id: profile.id,
          actor_name: profile.is_anonymous ? 'Anonymous' : profile.full_name,
          action: 'uploaded_file',
          target_type: 'file',
          target_id: id,
          metadata: { file_name: file.name },
          created_at: new Date().toISOString(),
        },
        ...demoLogs,
      ];
      return newFile;
    }

    // Real Supabase upload to private Storage bucket under <uid>/<timestamp>_<sanitized_name>
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${profile.id}/${Date.now()}_${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type || undefined,
      });

    if (uploadError) {
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    const { data, error: dbError } = await supabase
      .from('files')
      .insert({
        name: file.name,
        description: description.trim() || null,
        storage_path: storagePath,
        file_size: file.size,
        mime_type: file.type || 'application/octet-stream',
        extension: validation.extension,
        folder_id: folderId,
        uploader_id: profile.id,
        uploader_name: profile.is_anonymous ? 'Anonymous' : profile.full_name,
        is_anonymous_upload: profile.is_anonymous,
      })
      .select()
      .single();

    if (dbError) {
      // Roll back storage object if DB insert fails (e.g. rate limit trigger)
      await supabase.storage.from(STORAGE_BUCKET).remove([storagePath]);
      throw new Error(dbError.message);
    }

    await supabase.from('activity_logs').insert({
      user_id: profile.id,
      actor_name: profile.is_anonymous ? 'Anonymous' : profile.full_name,
      action: 'uploaded_file',
      target_type: 'file',
      target_id: data.id,
      metadata: { file_name: file.name },
    });

    return data as StudyFile;
  },

  async getSignedFileUrl(file: StudyFile, forDownload = false): Promise<string> {
    if (shouldUseDemoData() || !supabase) {
      const localUrl = demoBlobUrls.get(file.storage_path);
      if (localUrl) return localUrl;

      // Generate a realistic in-browser preview/download blob for demo seed files
      const content =
        file.extension === 'txt'
          ? `StudyShare Demo Preview\n\nFile: ${file.name}\nUploader: ${file.uploader_name}\n\n${file.description || ''}\n\n1. Evaluate the partial derivatives of f(x, y) = x^3 + y^3 - 3xy.\n2. Find the Taylor series expansion of sin(x) around x = pi/4.\n3. Verify Euler's theorem for homogeneous functions.`
          : `StudyShare Demo File: ${file.name}\nDescription: ${file.description || 'N/A'}\nSize: ${file.file_size} bytes\n\nConnect your Supabase project in .env to store and download real binary files from private Supabase Storage.`;

      const blob = new Blob([content], {
        type: file.extension === 'txt' ? 'text/plain' : 'text/plain',
      });
      const generatedUrl = URL.createObjectURL(blob);
      demoBlobUrls.set(file.storage_path, generatedUrl);
      return generatedUrl;
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .createSignedUrl(file.storage_path, 300, {
        download: forDownload ? file.name : undefined,
      });

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || 'Unable to generate secure file URL.');
    }
    return data.signedUrl;
  },

  async incrementDownload(fileId: string): Promise<void> {
    if (shouldUseDemoData() || !supabase) {
      demoFiles = demoFiles.map((f) =>
        f.id === fileId ? { ...f, download_count: f.download_count + 1 } : f
      );
      return;
    }

    await supabase.rpc('increment_download_count', { p_file_id: fileId });
  },

  async deleteFile(file: StudyFile, actor: Profile): Promise<void> {
    if (!actor || actor.is_banned) {
      throw new Error('Your account is not permitted to delete files.');
    }

    const isAdmin = actor.role === 'admin' && !actor.is_banned;
    const isOwner = Boolean(
      !actor.is_anonymous && file.uploader_id && file.uploader_id === actor.id
    );

    if (!isAdmin && !isOwner) {
      throw new Error(
        actor.is_anonymous
          ? 'Guests cannot delete files.'
          : 'Permission denied. You can only delete your own uploads.'
      );
    }

    if (!file.storage_path || !file.storage_path.trim()) {
      throw new Error('Cannot delete file: missing storage path.');
    }

    if (shouldUseDemoData() || !supabase) {
      const localUrl = demoBlobUrls.get(file.storage_path);
      if (localUrl) {
        URL.revokeObjectURL(localUrl);
        demoBlobUrls.delete(file.storage_path);
      }
      demoFiles = demoFiles.filter((f) => f.id !== file.id);
      demoReports = demoReports.filter((r) => r.file_id !== file.id);
      demoLogs = [
        {
          id: `log-${Date.now()}`,
          user_id: actor.id,
          actor_name: actor.is_anonymous ? 'Anonymous' : actor.full_name,
          action: 'deleted_file',
          target_type: 'file',
          target_id: file.id,
          metadata: { file_name: file.name },
          created_at: new Date().toISOString(),
        },
        ...demoLogs,
      ];
      return;
    }

    // 1. Delete database metadata first with .select() so RLS denials cannot
    //    silently return 0 deleted rows without touching Storage.
    const { data: deletedRows, error: dbError } = await supabase
      .from('files')
      .delete()
      .eq('id', file.id)
      .select('id, storage_path');

    if (dbError) {
      throw new Error(`Failed to delete file record: ${dbError.message}`);
    }

    if (!deletedRows || deletedRows.length === 0) {
      throw new Error(
        'Permission denied or file no longer exists. No changes were made.'
      );
    }

    const targetStoragePath = String(deletedRows[0].storage_path || file.storage_path);

    // 2. Delete the corresponding object from private Supabase Storage.
    //    Surface errors explicitly instead of silently swallowing orphaned blobs.
    const { error: storageError } = await supabase.storage
      .from(STORAGE_BUCKET)
      .remove([targetStoragePath]);

    if (storageError) {
      throw new Error(
        `Database record removed, but storage cleanup failed for "${targetStoragePath}": ${storageError.message}`
      );
    }

    // 3. Best-effort audit log entry (must not fail an already-completed delete)
    const { error: logError } = await supabase.from('activity_logs').insert({
      user_id: actor.id,
      actor_name: actor.is_anonymous ? 'Anonymous' : actor.full_name,
      action: 'deleted_file',
      target_type: 'file',
      target_id: file.id,
      metadata: {
        file_name: file.name,
        storage_path: targetStoragePath,
        deleted_by_admin: isAdmin,
      },
    });
    if (logError) {
      console.warn('Activity log warning after file delete:', logError.message);
    }
  },

  // ---------------- REPORTS ----------------
  async reportFile(params: {
    fileId: string;
    reason: string;
    details: string;
    reporter: Profile;
  }): Promise<void> {
    const { fileId, reason, details, reporter } = params;
    if (shouldUseDemoData() || !supabase) {
      const target = demoFiles.find((f) => f.id === fileId);
      const report: FileReport = {
        id: `report-${Date.now()}`,
        file_id: fileId,
        file_name: target?.name || 'Unknown file',
        reporter_id: reporter.id,
        reporter_name: reporter.is_anonymous ? 'Anonymous' : reporter.full_name,
        reason,
        details: details.trim() || null,
        status: 'pending',
        reviewed_by: null,
        created_at: new Date().toISOString(),
      };
      demoReports = [report, ...demoReports];
      return;
    }

    const { error } = await supabase.from('file_reports').insert({
      file_id: fileId,
      reporter_id: reporter.id,
      reason,
      details: details.trim() || null,
    });
    if (error) throw new Error(error.message);
  },

  // ---------------- ADMIN ----------------
  async getAdminStats(): Promise<AdminStats> {
    if (shouldUseDemoData() || !supabase) {
      return {
        totalFiles: demoFiles.length,
        totalDownloads: demoFiles.reduce((acc, f) => acc + f.download_count, 0),
        totalUsers: demoProfiles.filter((p) => !p.is_anonymous).length,
        anonymousUploads: demoFiles.filter((f) => f.is_anonymous_upload).length,
        pendingReports: demoReports.filter((r) => r.status === 'pending').length,
        totalStorageBytes: demoFiles.reduce((acc, f) => acc + f.file_size, 0),
        storageQuotaBytes: STORAGE_QUOTA_BYTES,
      };
    }

    const { data, error } = await supabase.rpc('get_admin_stats');
    if (error) throw new Error(error.message);
    return data as AdminStats;
  },

  async getReports(): Promise<FileReport[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoReports];
    }

    const { data, error } = await supabase
      .from('file_reports')
      .select('*, files(name), profiles!file_reports_reporter_id_fkey(full_name)')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    return (data || []).map((row: Record<string, unknown>) => ({
      ...(row as unknown as FileReport),
      file_name: (row.files as { name?: string } | null)?.name || 'Deleted file',
      reporter_name:
        (row.profiles as { full_name?: string } | null)?.full_name || 'Anonymous',
    }));
  },

  async updateReportStatus(
    reportId: string,
    status: ReportStatus,
    admin: Profile
  ): Promise<void> {
    if (shouldUseDemoData() || !supabase) {
      demoReports = demoReports.map((r) =>
        r.id === reportId ? { ...r, status, reviewed_by: admin.id } : r
      );
      return;
    }

    const { error } = await supabase
      .from('file_reports')
      .update({ status, reviewed_by: admin.id })
      .eq('id', reportId);
    if (error) throw new Error(error.message);
  },

  async getAllProfiles(): Promise<Profile[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoProfiles];
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []) as Profile[];
  },

  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    if (shouldUseDemoData() || !supabase) {
      demoProfiles = demoProfiles.map((p) => (p.id === userId ? { ...p, role } : p));
      return;
    }

    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async toggleUserBan(userId: string, isBanned: boolean): Promise<void> {
    if (shouldUseDemoData() || !supabase) {
      demoProfiles = demoProfiles.map((p) =>
        p.id === userId ? { ...p, is_banned: isBanned } : p
      );
      return;
    }

    const { error } = await supabase
      .from('profiles')
      .update({ is_banned: isBanned })
      .eq('id', userId);
    if (error) throw new Error(error.message);
  },

  async getActivityLogs(): Promise<ActivityLog[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoLogs];
    }

    const { data, error } = await supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);

    if (error) throw new Error(error.message);
    return (data || []) as ActivityLog[];
  },

  // ---------------- CREATOR STUDY STATUS ----------------
  async getCreatorStudyStatus(): Promise<{ value: string; updated_at: string | null }> {
    if (shouldUseDemoData() || !supabase) {
      return { value: demoCreatorStudyStatus, updated_at: demoCreatorStudyStatusUpdatedAt };
    }

    const { data, error } = await supabase
      .from('site_settings')
      .select('value, updated_at')
      .eq('key', 'creator_study_status')
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!data) {
      return { value: 'Status not updated yet.', updated_at: null };
    }
    return {
      value: String(data.value || '').trim() || 'Status not updated yet.',
      updated_at: data.updated_at ? String(data.updated_at) : null,
    };
  },

  async updateCreatorStudyStatus(
    newValue: string,
    actor: Profile | null
  ): Promise<{ value: string; updated_at: string | null }> {
    const cleaned = newValue.trim();
    if (!cleaned) {
      throw new Error('Study status cannot be empty.');
    }
    if (cleaned.length > 500) {
      throw new Error('Study status must be 500 characters or fewer.');
    }

    const isAuthorized = Boolean(
      actor &&
        !actor.is_anonymous &&
        !actor.is_banned &&
        actor.role === 'admin' &&
        actor.email?.toLowerCase() === 'sarvesh22pandey@gmail.com'
    );

    if (!isAuthorized) {
      throw new Error('Only the authorized creator admin can update this status.');
    }

    if (shouldUseDemoData() || !supabase) {
      demoCreatorStudyStatus = cleaned;
      demoCreatorStudyStatusUpdatedAt = new Date().toISOString();
      return { value: demoCreatorStudyStatus, updated_at: demoCreatorStudyStatusUpdatedAt };
    }

    const { data, error } = await supabase
      .from('site_settings')
      .update({ value: cleaned })
      .eq('key', 'creator_study_status')
      .select('value, updated_at')
      .single();

    if (error) {
      throw new Error(error.message || 'Unable to update study status.');
    }

    return {
      value: String(data.value || cleaned),
      updated_at: data.updated_at ? String(data.updated_at) : new Date().toISOString(),
    };
  },

  // ---------------- COMMUNITY CHAT SPACE (TEXT-ONLY) ----------------
  async getChatMessages(): Promise<ChatMessage[]> {
    if (shouldUseDemoData() || !supabase) {
      return [...demoChatMessages].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .select('id, room, user_id, display_name, sender_type, content, created_at')
      .eq('room', 'general')
      .order('created_at', { ascending: true })
      .limit(150);

    if (error) throw new Error(error.message);
    return (data || []) as ChatMessage[];
  },

  async sendChatMessage(params: {
    content: string;
    displayName: string;
    profile: Profile;
  }): Promise<ChatMessage> {
    const { content, displayName, profile } = params;

    if (!profile || profile.is_banned) {
      throw new Error('Your account is suspended from participating in chat.');
    }

    const cleanContent = content.replace(/\0/g, '').trim();
    if (!cleanContent) {
      throw new Error('Message cannot be empty.');
    }
    if (cleanContent.length > 1000) {
      throw new Error('Message must be 1000 characters or fewer.');
    }

    const cleanName = profile.is_anonymous
      ? displayName.replace(/\0/g, '').trim()
      : (profile.full_name || 'Student').trim().slice(0, 40);

    if (!cleanName) {
      throw new Error('Please enter a display name before sending a message.');
    }
    if (cleanName.length > 40) {
      throw new Error('Display name must be 40 characters or fewer.');
    }

    if (shouldUseDemoData() || !supabase) {
      const now = Date.now();
      const recent10s = demoChatTimestamps.filter((t) => t > now - 10_000);
      if (recent10s.length >= 5) {
        throw new Error('You are sending messages too quickly. Please wait a few seconds.');
      }
      demoChatTimestamps.push(now);

      const msg: ChatMessage = {
        id: `msg-${now}`,
        room: 'general',
        user_id: profile.id,
        display_name: cleanName,
        sender_type: profile.is_anonymous
          ? 'guest'
          : profile.role === 'admin'
            ? 'admin'
            : 'student',
        content: cleanContent,
        created_at: new Date(now).toISOString(),
      };
      demoChatMessages = [...demoChatMessages, msg];
      return msg;
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .insert({
        room: 'general',
        user_id: profile.id,
        display_name: cleanName,
        sender_type: profile.is_anonymous ? 'guest' : 'student', // trigger enforces real role server-side
        content: cleanContent,
      })
      .select('id, room, user_id, display_name, sender_type, content, created_at')
      .single();

    if (error) throw new Error(error.message);
    return data as ChatMessage;
  },

  async deleteChatMessage(messageId: string, actor: Profile): Promise<void> {
    if (!actor || actor.is_banned || actor.role !== 'admin') {
      throw new Error('Only authorized admins can delete chat messages.');
    }

    if (shouldUseDemoData() || !supabase) {
      demoChatMessages = demoChatMessages.filter((m) => m.id !== messageId);
      return;
    }

    const { data, error } = await supabase
      .from('chat_messages')
      .delete()
      .eq('id', messageId)
      .select('id');

    if (error) throw new Error(error.message);
    if (!data || data.length === 0) {
      throw new Error('Permission denied or message not found.');
    }
  },

  async reportChatMessage(params: {
    messageId: string;
    reason: string;
    reporter: Profile;
  }): Promise<void> {
    const cleanReason = params.reason.trim();
    if (!cleanReason) {
      throw new Error('Please provide a reason for reporting this message.');
    }

    if (shouldUseDemoData() || !supabase) {
      return;
    }

    const { error } = await supabase.from('chat_message_reports').insert({
      message_id: params.messageId,
      reporter_id: params.reporter.id,
      reason: cleanReason.slice(0, 200),
    });

    if (error) throw new Error(error.message);
  },

  subscribeToChatMessages(handlers: {
    onInsert: (msg: ChatMessage) => void;
    onDelete: (id: string) => void;
  }): () => void {
    if (shouldUseDemoData() || !supabase) {
      return () => {};
    }

    const channel = supabase
      .channel('studyshare-general-chat')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: 'room=eq.general',
        },
        (payload) => {
          handlers.onInsert(payload.new as ChatMessage);
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'chat_messages',
        },
        (payload) => {
          const id = (payload.old as { id?: string })?.id;
          if (id) handlers.onDelete(id);
        }
      )
      .subscribe();

    return () => {
      supabase?.removeChannel(channel);
    };
  },
};

// In-memory demo fallback for Dev Preview mode only (no localStorage)
let demoCreatorStudyStatus = 'Status not updated yet.';
let demoCreatorStudyStatusUpdatedAt: string | null = null;
const demoChatTimestamps: number[] = [];
let demoChatMessages: ChatMessage[] = [
  {
    id: 'msg-demo-1',
    room: 'general',
    user_id: 'demo-admin-1',
    display_name: 'Aarav Sharma (CR)',
    sender_type: 'admin',
    content:
      'Welcome to StudyShare Chat Space! Use this room for quick study doubts, exam tips, and syllabus updates. Plain text only — no file attachments.',
    created_at: new Date(Date.now() - 3600_000 * 3).toISOString(),
  },
  {
    id: 'msg-demo-2',
    room: 'general',
    user_id: 'demo-student-1',
    display_name: 'Priya Patel',
    sender_type: 'student',
    content: 'Has anyone started revising Unit 2 Matrices for Mathematics-I yet?',
    created_at: new Date(Date.now() - 3600_000 * 1.5).toISOString(),
  },
  {
    id: 'msg-demo-3',
    room: 'general',
    user_id: 'demo-guest-1',
    display_name: 'CuriousVisitor',
    sender_type: 'guest',
    content: 'Just checked the solved examples PDF in Mathematics-I — super helpful!',
    created_at: new Date(Date.now() - 600_000 * 4).toISOString(),
  },
];
