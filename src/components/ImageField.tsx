import { useState } from 'react';
import { ImagePlus, RotateCcw } from 'lucide-react';
import { compressImageToWebp } from '../lib/image';
import { uploadAdminImage } from '../lib/api';

interface ImageFieldProps {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  fallbackPreviewSrc?: string;
  fallbackLabel?: string;
  darkPreviewBackdrop?: boolean;
  placeholder?: string;
  maxDimension?: number;
  uploadFolder?: string;
}

/**
 * Reusable /admin image editor supporting client-side WebP compression,
 * automatic upload to Cloudflare R2 (via POST /api/admin/upload), direct URL input,
 * live thumbnail preview, and safe fallback.
 */
export function ImageField({
  label,
  value,
  onChange,
  fallbackPreviewSrc,
  fallbackLabel = 'Default asset',
  darkPreviewBackdrop = false,
  placeholder = 'https://pub-xxx.r2.dev/uploads/image.webp',
  maxDimension = 1400,
  uploadFolder = 'site',
}: ImageFieldProps) {
  const [note, setNote] = useState('');
  const [isError, setIsError] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setIsError(false);
    setNote('Compressing image to WebP...');
    try {
      const result = await compressImageToWebp(file, maxDimension, 0.82);
      const token = sessionStorage.getItem('cfi_admin_token')?.trim() || '';

      if (token) {
        setNote(`Uploading to Cloudflare R2 (${result.sizeKb} KB WebP)...`);
        try {
          const uploaded = await uploadAdminImage(token, {
            dataUrl: result.dataUrl,
            folder: uploadFolder,
            filename: file.name.replace(/\.[^.]+$/, '') + '.webp',
          });
          onChange(uploaded.publicUrl);
          setNote(`Uploaded to R2 (${result.width}×${result.height}px, ${result.sizeKb} KB). Click Save to persist.`);
          return;
        } catch (uploadErr) {
          onChange(result.dataUrl);
          setIsError(true);
          setNote(
            `R2 upload failed (${uploadErr instanceof Error ? uploadErr.message : 'error'}). Kept local WebP preview.`,
          );
          return;
        }
      }

      onChange(result.dataUrl);
      setNote(`WebP ready (${result.width}×${result.height}px, ${result.sizeKb} KB).`);
    } catch (err) {
      setIsError(true);
      setNote(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const previewSrc = value || fallbackPreviewSrc || '';

  return (
    <div className="rounded-2xl border border-slate-200 bg-cfi-mist/60 p-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <div
          className={`flex h-24 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 sm:h-24 sm:w-28 ${
            darkPreviewBackdrop ? 'bg-cfi-navy p-2' : 'bg-white'
          }`}
        >
          {previewSrc ? (
            <img
              src={previewSrc}
              alt={label}
              onError={(e) => {
                const img = e.currentTarget;
                if (fallbackPreviewSrc && img.src !== fallbackPreviewSrc) {
                  img.src = fallbackPreviewSrc;
                }
              }}
              className={`h-full w-full ${value ? 'object-cover' : 'object-contain p-1'}`}
            />
          ) : (
            <span className="px-2 text-center text-[10px] font-semibold text-slate-400">
              No image
            </span>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-bold text-slate-800">{label}</label>
            {!value && fallbackPreviewSrc && (
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                Using {fallbackLabel}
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
              <ImagePlus className="h-3.5 w-3.5 text-cfi-blue" />
              {busy ? 'Compressing...' : 'Upload (Auto-WebP)'}
              <input
                type="file"
                accept="image/*"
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
                  setNote('Reset to default fallback asset.');
                }}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:border-slate-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            )}
          </div>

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
