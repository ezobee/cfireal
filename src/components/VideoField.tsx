import { useState } from 'react';
import { Film, RotateCcw, Upload } from 'lucide-react';
import { requestAdminUploadUrl, uploadFileDirectToR2 } from '../lib/api';
import { formatFileSize } from '../lib/format';

const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB

interface VideoFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  fallbackPreviewSrc?: string;
  uploadFolder?: string;
  placeholder?: string;
}

/**
 * Reusable /admin video editor supporting direct MP4/WebM uploads to Cloudflare R2
 * via presigned SigV4 PUT URLs (bypassing Netlify's 6 MB payload cap), plus direct URL input.
 */
export function VideoField({
  label,
  value,
  onChange,
  fallbackPreviewSrc,
  uploadFolder = 'videos',
  placeholder = 'https://pub-xxx.r2.dev/videos/jamsummit-hero.mp4',
}: VideoFieldProps) {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [note, setNote] = useState('');
  const [isError, setIsError] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      setIsError(true);
      setNote('Only MP4 and WebM video files are supported.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setIsError(true);
      setNote('Video file must be 100 MB or smaller.');
      return;
    }

    const token = sessionStorage.getItem('cfi_admin_token')?.trim() || '';
    if (!token) {
      setIsError(true);
      setNote('Sign in with ADMIN_API_TOKEN before uploading videos.');
      return;
    }

    setBusy(true);
    setProgress(0);
    setIsError(false);
    setNote(`Preparing upload (${formatFileSize(file.size)})...`);

    try {
      const presigned = await requestAdminUploadUrl(token, {
        filename: file.name,
        contentType: file.type,
        folder: uploadFolder,
        fileSizeBytes: file.size,
      });
      setNote(`Uploading ${formatFileSize(file.size)} to Cloudflare R2...`);
      await uploadFileDirectToR2(presigned.uploadUrl, file, (pct) => setProgress(pct));
      onChange(presigned.publicUrl);
      setProgress(100);
      setNote(
        `Uploaded to R2 (${formatFileSize(file.size)}). Click Save JAMSUMMIT Hero to persist in Turso.`,
      );
    } catch (err) {
      setIsError(true);
      setNote(err instanceof Error ? err.message : 'Video upload failed.');
    } finally {
      setBusy(false);
    }
  };

  const previewSrc = value || fallbackPreviewSrc || '';

  return (
    <div className="rounded-2xl border border-slate-200 bg-cfi-mist/60 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div className="relative flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-cfi-navy sm:w-36">
          {previewSrc ? (
            <video
              key={previewSrc}
              src={previewSrc}
              autoPlay
              muted
              loop
              playsInline
              className="h-full w-full object-cover"
            />
          ) : (
            <span className="flex flex-col items-center gap-1 text-[10px] font-semibold text-blue-200">
              <Film className="h-4 w-4" />
              No video
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{label}</label>
            {!value && fallbackPreviewSrc && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                Using bundled MP4
              </span>
            )}
          </div>

          <input
            type="url"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs text-slate-900 focus:border-cfi-blue focus:outline-none"
          />

          <div className="flex flex-wrap items-center gap-2">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-cfi-navy hover:border-cfi-blue">
              <Upload className="h-3.5 w-3.5 text-cfi-blue" />
              {busy ? `Uploading ${progress}%...` : 'Upload Video (MP4/WebM → R2)'}
              <input
                type="file"
                accept="video/mp4,video/webm"
                className="sr-only"
                disabled={busy}
                onChange={handleFile}
              />
            </label>

            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setProgress(0);
                  setIsError(false);
                  setNote('Reset to bundled official hero video.');
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

          {busy && (
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-cfi-royal transition-all duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}

          {note && (
            <p className={`text-[11px] font-medium ${isError ? 'text-red-600' : 'text-cfi-blue'}`}>
              {note}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
