import {
  FileArchive,
  FileImage,
  FileSpreadsheet,
  FileText,
  Presentation,
} from 'lucide-react';

interface FileTypeBadgeProps {
  extension: string;
  showLabel?: boolean;
}

export function FileTypeBadge({ extension, showLabel = false }: FileTypeBadgeProps) {
  const ext = extension.toLowerCase();

  let bg = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
  let Icon = FileText;

  if (ext === 'pdf') {
    bg = 'bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400';
    Icon = FileText;
  } else if (ext === 'doc' || ext === 'docx') {
    bg = 'bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400';
    Icon = FileSpreadsheet;
  } else if (ext === 'ppt' || ext === 'pptx') {
    bg = 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400';
    Icon = Presentation;
  } else if (ext === 'jpg' || ext === 'jpeg' || ext === 'png') {
    bg = 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400';
    Icon = FileImage;
  } else if (ext === 'zip') {
    bg = 'bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400';
    Icon = FileArchive;
  }

  return (
    <div className="inline-flex items-center gap-2">
      <span
        className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${bg}`}
      >
        <Icon className="h-4 w-4" />
      </span>
      {showLabel && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {ext}
        </span>
      )}
    </div>
  );
}
