import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RotateCcw, Trash2, Upload } from 'lucide-react';
import { compressImageToWebp } from '../lib/image';
import { uploadAdminImage } from '../lib/api';
import {
  DEFAULT_HERO_SLIDES,
  MAX_HERO_SLIDES,
  parseEditableHeroSlides,
  type EditableHeroSlide,
} from '../lib/heroSlides';

interface AdminHeroSlidesEditorProps {
  slidesJson: string;
  onChangeSlidesJson: (nextJson: string) => void;
  onClearLegacySingleImage?: () => void;
}

export function AdminHeroSlidesEditor({
  slidesJson,
  onChangeSlidesJson,
  onClearLegacySingleImage,
}: AdminHeroSlidesEditorProps) {
  const customSlides = parseEditableHeroSlides(slidesJson);
  const usingDefaults = customSlides.length === 0;
  const [statusMap, setStatusMap] = useState<Record<number, string>>({});

  // When editing from defaults, materialize the 6 default slides so admin can swap/remove/reorder any single slide easily.
  const materializeSlides = (): EditableHeroSlide[] =>
    customSlides.length > 0
      ? [...customSlides]
      : DEFAULT_HERO_SLIDES.map((s) => ({ url: s.src, alt: s.alt }));

  const commit = (next: EditableHeroSlide[]) => {
    onClearLegacySingleImage?.();
    onChangeSlidesJson(JSON.stringify(next.slice(0, MAX_HERO_SLIDES)));
  };

  const handleUrlChange = (idx: number, url: string) => {
    const next = materializeSlides();
    next[idx] = { ...next[idx], url };
    commit(next);
  };

  const handleAltChange = (idx: number, alt: string) => {
    const next = materializeSlides();
    next[idx] = { ...next[idx], alt: alt.slice(0, 140) };
    commit(next);
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const next = materializeSlides();
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    commit(next);
  };

  const handleRemove = (idx: number) => {
    const next = materializeSlides().filter((_, i) => i !== idx);
    commit(next);
  };

  const handleAdd = () => {
    const next = materializeSlides();
    if (next.length >= MAX_HERO_SLIDES) return;
    next.push({ url: '', alt: `CFi campus fellowship highlight ${next.length + 1}` });
    onClearLegacySingleImage?.();
    onChangeSlidesJson(JSON.stringify(next));
  };

  const handleUpload = async (idx: number, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setStatusMap((prev) => ({ ...prev, [idx]: 'Select an image file (JPG, PNG, WebP).' }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatusMap((prev) => ({ ...prev, [idx]: 'Image must be 10 MB or smaller.' }));
      return;
    }
    setStatusMap((prev) => ({ ...prev, [idx]: 'Compressing to WebP...' }));
    try {
      const res = await compressImageToWebp(file, 1400, 0.8);
      const token = sessionStorage.getItem('cfi_admin_token')?.trim() || '';
      if (token) {
        setStatusMap((prev) => ({ ...prev, [idx]: `Uploading to Cloudflare R2 (${res.sizeKb} KB WebP)...` }));
        try {
          const uploaded = await uploadAdminImage(token, {
            dataUrl: res.dataUrl,
            folder: 'hero',
            filename: file.name.replace(/\.[^.]+$/, '') + '.webp',
          });
          handleUrlChange(idx, uploaded.publicUrl);
          setStatusMap((prev) => ({
            ...prev,
            [idx]: `Uploaded to R2 (${res.width}×${res.height}px, ${res.sizeKb} KB). Click Save Pages, Images & Copy.`,
          }));
          return;
        } catch (uploadErr) {
          handleUrlChange(idx, res.dataUrl);
          setStatusMap((prev) => ({
            ...prev,
            [idx]: `R2 upload failed (${uploadErr instanceof Error ? uploadErr.message : 'error'}). Kept local WebP preview.`,
          }));
          return;
        }
      }
      handleUrlChange(idx, res.dataUrl);
      setStatusMap((prev) => ({
        ...prev,
        [idx]: `WebP ready (${res.width}×${res.height}px, ${res.sizeKb} KB).`,
      }));
    } catch (err) {
      setStatusMap((prev) => ({
        ...prev,
        [idx]: err instanceof Error ? err.message : 'Compression failed.',
      }));
    }
  };

  const handleReset = () => {
    onClearLegacySingleImage?.();
    onChangeSlidesJson('');
    setStatusMap({});
  };

  // Display raw entries while adding an empty URL slot so the user sees the new blank row immediately
  let rawDraft: EditableHeroSlide[] = [];
  if (slidesJson) {
    try {
      const parsed = JSON.parse(slidesJson);
      if (Array.isArray(parsed)) {
        rawDraft = parsed.map((e) => ({
          url: typeof e?.url === 'string' ? e.url : '',
          alt: typeof e?.alt === 'string' ? e.alt : '',
        }));
      }
    } catch {
      rawDraft = [];
    }
  }
  const displayedSlides =
    rawDraft.length > 0
      ? rawDraft
      : DEFAULT_HERO_SLIDES.map((s) => ({ url: s.src, alt: s.alt }));

  return (
    <div className="rounded-2xl border border-cfi-border bg-cfi-mist/60 p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-sm font-extrabold text-cfi-navy">
            Homepage Hero Slideshow Images ({displayedSlides.length}/{MAX_HERO_SLIDES})
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            {usingDefaults && rawDraft.length === 0
              ? 'Currently using the 6 bundled default fellowship photos. Edit, upload (auto-WebP), reorder, or add slides below.'
              : 'Custom slideshow active. Blank slots are ignored on the public homepage.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleAdd}
            disabled={displayedSlides.length >= MAX_HERO_SLIDES}
            className="inline-flex items-center gap-1.5 rounded-full bg-cfi-navy px-4 text-xs font-bold text-white hover:bg-cfi-blue disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Slide
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:border-cfi-blue"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset to Defaults
          </button>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {displayedSlides.map((slide, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 sm:flex-row sm:items-center"
          >
            <div className="h-20 w-full shrink-0 overflow-hidden rounded-lg bg-cfi-navy sm:w-28">
              {slide.url ? (
                <img
                  src={slide.url}
                  alt={slide.alt || `Slide ${idx + 1}`}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-[10px] font-semibold text-blue-200">
                  No image
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={slide.url}
                  onChange={(e) => handleUrlChange(idx, e.target.value)}
                  placeholder="https://pub-xxx.r2.dev/hero/photo.webp"
                  aria-label={`Slide ${idx + 1} image URL`}
                  className="min-h-10 rounded-lg border border-slate-200 bg-cfi-mist px-3 text-xs text-slate-900 focus:border-cfi-blue focus:outline-none"
                />
                <input
                  type="text"
                  value={slide.alt}
                  onChange={(e) => handleAltChange(idx, e.target.value)}
                  placeholder="Alt description (plain text)"
                  aria-label={`Slide ${idx + 1} alt text`}
                  className="min-h-10 rounded-lg border border-slate-200 bg-cfi-mist px-3 text-xs text-slate-900 focus:border-cfi-blue focus:outline-none"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-[11px] font-bold text-cfi-blue hover:bg-cfi-ice">
                  <Upload className="h-3 w-3" />
                  Upload (Auto-WebP)
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      void handleUpload(idx, e.target.files?.[0]);
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Move slide ${idx + 1} up`}
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-cfi-blue disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === displayedSlides.length - 1}
                  aria-label={`Move slide ${idx + 1} down`}
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:border-cfi-blue disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(idx)}
                  aria-label={`Remove slide ${idx + 1}`}
                  className="inline-flex min-h-9 items-center gap-1 rounded-full border border-red-200 px-3 text-[11px] font-bold text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              </div>
              {statusMap[idx] && (
                <p className="text-[11px] font-semibold text-cfi-blue">{statusMap[idx]}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
