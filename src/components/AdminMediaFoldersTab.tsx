import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { ImageField } from './ImageField';
import { compressImageToWebp } from '../lib/image';
import { saveAdminAlbum, saveAdminMediaItem, uploadAdminImage } from '../lib/api';
import { formatDuration, formatFileSize } from '../lib/format';
import type { MediaAlbum, MediaCategory, MediaItem } from '../types/site';
import jamsummitLogo from '../assets/jamsummit.png';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB before WebP compression
const MAX_VIDEO_BYTES = 100 * 1024 * 1024; // 100 MB MP4/WebM

interface AdminMediaFoldersTabProps {
  albums: MediaAlbum[];
  onChangeAlbums: (next: MediaAlbum[]) => void;
  onRefresh?: () => Promise<void>;
  token: string;
  connected: boolean;
  onStatus: (message: string) => void;
}

export function AdminMediaFoldersTab({
  albums,
  onChangeAlbums,
  onRefresh,
  token,
  connected,
  onStatus,
}: AdminMediaFoldersTabProps) {
  const [selectedAlbumId, setSelectedAlbumId] = useState<number | null>(albums[0]?.id ?? null);
  const [editingAlbumId, setEditingAlbumId] = useState<number | null>(null);
  const [albumTitle, setAlbumTitle] = useState('');
  const [albumCategory, setAlbumCategory] = useState<MediaCategory>('Flyers');
  const [albumDesc, setAlbumDesc] = useState('');
  const [albumCover, setAlbumCover] = useState('');

  // New item state inside the selected folder
  const [itemType, setItemType] = useState<'image' | 'video'>('image');
  const [itemTitle, setItemTitle] = useState('');
  const [itemFullUrl, setItemFullUrl] = useState('');
  const [itemThumbUrl, setItemThumbUrl] = useState('');
  const [itemPosterUrl, setItemPosterUrl] = useState('');
  const [itemDuration, setItemDuration] = useState(0);
  const [itemSizeBytes, setItemSizeBytes] = useState(0);
  const [itemMime, setItemMime] = useState('');
  const [uploadNote, setUploadNote] = useState('');

  const selectedAlbum = albums.find((a) => a.id === selectedAlbumId) ?? albums[0] ?? null;

  const resetAlbumForm = () => {
    setEditingAlbumId(null);
    setAlbumTitle('');
    setAlbumCategory('Flyers');
    setAlbumDesc('');
    setAlbumCover('');
  };

  const handleSaveAlbum = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!albumTitle.trim()) return;

    const payload = {
      id: editingAlbumId ?? undefined,
      title: albumTitle.trim(),
      category: albumCategory,
      description: albumDesc.trim(),
      cover_url: albumCover.trim(),
      is_visible: true,
    };

    if (editingAlbumId) {
      onChangeAlbums(
        albums.map((a) =>
          a.id === editingAlbumId
            ? {
                ...a,
                title: payload.title,
                category: payload.category,
                description: payload.description,
                cover_url: payload.cover_url,
              }
            : a,
        ),
      );
      if (connected && token.trim()) {
        try {
          await saveAdminAlbum(token.trim(), 'PUT', payload);
        } catch (err) {
          onStatus(err instanceof Error ? err.message : 'Folder update failed.');
          return;
        }
      }
      onStatus(`Updated folder "${payload.title}" (config_version bumped).`);
    } else {
      const created: MediaAlbum = {
        id: Date.now(),
        slug: payload.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        title: payload.title,
        category: payload.category,
        description: payload.description,
        cover_url: payload.cover_url,
        is_visible: true,
        sort_order: albums.length + 1,
        items: [],
      };
      if (connected && token.trim()) {
        try {
          const res = await saveAdminAlbum(token.trim(), 'POST', payload);
          if (res.id) setSelectedAlbumId(res.id);
          await onRefresh?.();
        } catch (err) {
          onStatus(err instanceof Error ? err.message : 'Folder creation failed.');
          return;
        }
      } else {
        onChangeAlbums([...albums, created]);
        setSelectedAlbumId(created.id);
      }
      onStatus(`Created folder "${created.title}" in Turso (config_version bumped).`);
    }

    resetAlbumForm();
  };

  const handleDeleteAlbum = async (album: MediaAlbum) => {
    if (!window.confirm(`Delete folder "${album.title}" and all its items?`)) return;
    onChangeAlbums(albums.filter((a) => a.id !== album.id));
    if (selectedAlbumId === album.id) setSelectedAlbumId(null);
    if (connected && token.trim()) {
      try {
        await saveAdminAlbum(token.trim(), 'DELETE', { id: album.id });
      } catch (err) {
        onStatus(err instanceof Error ? err.message : 'Folder delete failed.');
        return;
      }
    }
    onStatus(`Deleted folder "${album.title}".`);
  };

  const toggleAlbumVisibility = async (album: MediaAlbum) => {
    const nextVisible = !album.is_visible;
    onChangeAlbums(
      albums.map((a) => (a.id === album.id ? { ...a, is_visible: nextVisible } : a)),
    );
    if (connected && token.trim()) {
      try {
        await saveAdminAlbum(token.trim(), 'PUT', {
          id: album.id,
          title: album.title,
          category: album.category,
          description: album.description,
          cover_url: album.cover_url,
          is_visible: nextVisible,
        });
      } catch {
        // Keep UI feedback clear
      }
    }
    onStatus(`Folder "${album.title}" is now ${nextVisible ? 'Visible' : 'Hidden'}.`);
  };

  const handleImageFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!file.type.startsWith('image/')) {
      setUploadNote('Please choose a valid image file (PNG, JPG, WebP).');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadNote('Image must be 10 MB or smaller before compression.');
      return;
    }

    setUploadNote('Generating WebP thumbnail and compressed image...');
    try {
      const thumb = await compressImageToWebp(file, 640, 0.78);
      const full = await compressImageToWebp(file, 1600, 0.85);
      const baseName = file.name.replace(/\.[^.]+$/, '');
      if (!itemTitle) setItemTitle(baseName);
      setItemSizeBytes(full.blob.size);
      setItemMime('image/webp');

      if (connected && token.trim()) {
        setUploadNote('Uploading thumbnail and image to Cloudflare R2...');
        try {
          const [thumbUp, fullUp] = await Promise.all([
            uploadAdminImage(token.trim(), {
              dataUrl: thumb.dataUrl,
              folder: 'media',
              filename: `${baseName}-thumb.webp`,
            }),
            uploadAdminImage(token.trim(), {
              dataUrl: full.dataUrl,
              folder: 'media',
              filename: `${baseName}.webp`,
            }),
          ]);
          setItemThumbUrl(thumbUp.publicUrl);
          setItemFullUrl(fullUp.publicUrl);
          setUploadNote(
            `Uploaded to R2: ${thumb.sizeKb} KB thumb / ${full.sizeKb} KB full. Click Save to Folder.`,
          );
          return;
        } catch (uploadErr) {
          setItemThumbUrl(thumb.dataUrl);
          setItemFullUrl(full.dataUrl);
          setUploadNote(
            `R2 upload failed (${uploadErr instanceof Error ? uploadErr.message : 'error'}). Kept local WebP preview.`,
          );
          return;
        }
      }

      setItemThumbUrl(thumb.dataUrl);
      setItemFullUrl(full.dataUrl);
      setUploadNote(`Ready: WebP thumbnail ${thumb.sizeKb} KB / full ${full.sizeKb} KB.`);
    } catch (err) {
      setUploadNote(err instanceof Error ? err.message : 'Image compression failed.');
    }
  };

  const handleVideoFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    if (!['video/mp4', 'video/webm'].includes(file.type)) {
      setUploadNote('Only MP4 and WebM videos are supported.');
      return;
    }
    if (file.size > MAX_VIDEO_BYTES) {
      setUploadNote('Video must be 100 MB or smaller.');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    setItemFullUrl(objectUrl);
    setItemSizeBytes(file.size);
    setItemMime(file.type);
    if (!itemTitle) setItemTitle(file.name.replace(/\.[^.]+$/, ''));

    // Read duration metadata from browser <video> element
    const videoEl = document.createElement('video');
    videoEl.preload = 'metadata';
    videoEl.onloadedmetadata = () => {
      const dur = Math.round(videoEl.duration || 0);
      setItemDuration(dur);
      setUploadNote(
        `Video validated (${file.type}, ${formatFileSize(file.size)}, ${formatDuration(dur) || 'length ready'}). Paste the R2 MP4/WebM URL for permanent production streaming.`,
      );
    };
    videoEl.onerror = () => {
      setUploadNote('Video selected, but browser could not read duration metadata.');
    };
    videoEl.src = objectUrl;
  };

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAlbum || !itemFullUrl.trim()) return;

    const newItem: MediaItem = {
      id: Date.now(),
      album_id: selectedAlbum.id,
      title: itemTitle.trim() || `${selectedAlbum.title} ${itemType}`,
      media_type: itemType,
      thumbnail_url: itemThumbUrl.trim() || itemPosterUrl.trim() || itemFullUrl.trim(),
      full_url: itemFullUrl.trim(),
      poster_url: itemType === 'video' ? itemPosterUrl.trim() : '',
      mime_type: itemMime || (itemType === 'video' ? 'video/mp4' : 'image/webp'),
      duration_seconds: itemType === 'video' ? itemDuration : 0,
      file_size_bytes: itemSizeBytes,
      sort_order: selectedAlbum.items.length + 1,
    };

    if (connected && token.trim() && !newItem.full_url.startsWith('blob:')) {
      try {
        await saveAdminMediaItem(token.trim(), 'POST', { ...newItem });
        await onRefresh?.();
      } catch (err) {
        onStatus(err instanceof Error ? err.message : 'Failed to save media item.');
        return;
      }
    } else {
      onChangeAlbums(
        albums.map((a) =>
          a.id === selectedAlbum.id ? { ...a, items: [...a.items, newItem] } : a,
        ),
      );
    }

    setItemTitle('');
    setItemFullUrl('');
    setItemThumbUrl('');
    setItemPosterUrl('');
    setItemDuration(0);
    setItemSizeBytes(0);
    setItemMime('');
    setUploadNote('');
    onStatus(`Added ${itemType} "${newItem.title}" to folder "${selectedAlbum.title}".`);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    if (!selectedAlbum) return;
    const target = index + direction;
    if (target < 0 || target >= selectedAlbum.items.length) return;
    const nextItems = [...selectedAlbum.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    onChangeAlbums(
      albums.map((a) =>
        a.id === selectedAlbum.id
          ? { ...a, items: nextItems.map((it, idx) => ({ ...it, sort_order: idx + 1 })) }
          : a,
      ),
    );
  };

  const deleteItem = async (item: MediaItem) => {
    if (!selectedAlbum) return;
    onChangeAlbums(
      albums.map((a) =>
        a.id === selectedAlbum.id
          ? { ...a, items: a.items.filter((it) => it.id !== item.id) }
          : a,
      ),
    );
    if (connected && token.trim()) {
      try {
        await saveAdminMediaItem(token.trim(), 'DELETE', { id: item.id });
      } catch {
        // Ignore in preview
      }
    }
    onStatus(`Removed "${item.title}" from "${selectedAlbum.title}".`);
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-extrabold text-cfi-navy">Media Folders (Images &amp; Videos)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Organize real photos (auto-compressed WebP thumbnails) and videos (MP4/WebM up to 100 MB
          with custom posters) into folders backed by Turso metadata and Cloudflare R2.
        </p>
      </div>

      {/* Create / Rename Folder Form */}
      <form
        onSubmit={handleSaveAlbum}
        className="space-y-4 rounded-2xl border border-slate-200 bg-cfi-mist/50 p-4 sm:p-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-extrabold text-cfi-navy">
            {editingAlbumId ? 'Edit Folder' : 'Create Media Folder'}
          </h3>
          {editingAlbumId && (
            <button
              type="button"
              onClick={resetAlbumForm}
              className="text-xs font-semibold text-slate-500 underline"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <ImageField
          label="Folder Cover Image"
          value={albumCover}
          onChange={setAlbumCover}
          fallbackPreviewSrc={jamsummitLogo}
          fallbackLabel="jamsummit.png"
          darkPreviewBackdrop
          maxDimension={1200}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            required
            placeholder="Folder name (e.g. Worship Nights)"
            value={albumTitle}
            onChange={(e) => setAlbumTitle(e.target.value)}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
          />
          <select
            value={albumCategory}
            onChange={(e) => setAlbumCategory(e.target.value as MediaCategory)}
            className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
          >
            <option value="Flyers">Flyers</option>
            <option value="Past Editions">Past Editions</option>
            <option value="Worship Nights">Worship Nights</option>
            <option value="Recaps">Recaps</option>
            <option value="Videos">Videos</option>
          </select>
        </div>

        <input
          type="text"
          placeholder="Short folder description"
          value={albumDesc}
          onChange={(e) => setAlbumDesc(e.target.value)}
          className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
        />

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-cfi-navy px-6 text-xs font-bold text-white hover:bg-cfi-blue"
        >
          <Plus className="h-4 w-4" />
          {editingAlbumId ? 'Save Folder' : 'Create Folder'}
        </button>
      </form>

      {/* Folder List */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {albums.map((album) => {
          const isSelected = selectedAlbum?.id === album.id;
          return (
            <div
              key={album.id}
              className={`rounded-2xl border p-4 transition ${
                isSelected
                  ? 'border-cfi-blue bg-blue-50/70 ring-1 ring-cfi-blue/30'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedAlbumId(album.id)}
                className="flex w-full items-start gap-3 text-left"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cfi-navy text-white">
                  <FolderOpen className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold text-cfi-navy">{album.title}</p>
                  <p className="text-[11px] font-medium text-slate-500">
                    {album.category} • {album.items.length} items
                  </p>
                </div>
              </button>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                <button
                  type="button"
                  onClick={() => toggleAlbumVisibility(album)}
                  className={`rounded-full px-3 text-[11px] font-bold ${
                    album.is_visible
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {album.is_visible ? 'Visible' : 'Hidden'}
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAlbumId(album.id);
                      setAlbumTitle(album.title);
                      setAlbumCategory(album.category);
                      setAlbumDesc(album.description);
                      setAlbumCover(album.cover_url);
                    }}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-blue-100 hover:text-cfi-blue"
                    aria-label={`Edit ${album.title}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteAlbum(album)}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Delete ${album.title}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Folder Upload & Items Manager */}
      {selectedAlbum && (
        <div className="space-y-5 rounded-2xl border border-cfi-border bg-white p-4 sm:p-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
              Active Folder
            </p>
            <h3 className="text-lg font-extrabold text-cfi-navy">{selectedAlbum.title}</h3>
          </div>

          <form onSubmit={handleAddItem} className="space-y-4 rounded-2xl bg-cfi-mist p-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setItemType('image');
                  setUploadNote('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 text-xs font-bold ${
                  itemType === 'image'
                    ? 'bg-cfi-navy text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Add Image (WebP)
              </button>
              <button
                type="button"
                onClick={() => {
                  setItemType('video');
                  setUploadNote('');
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 text-xs font-bold ${
                  itemType === 'video'
                    ? 'bg-cfi-navy text-white'
                    : 'border border-slate-200 bg-white text-slate-600'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Add Video (MP4 / WebM)
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Caption / title"
                value={itemTitle}
                onChange={(e) => setItemTitle(e.target.value)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
              />
              <input
                type="url"
                placeholder={
                  itemType === 'video'
                    ? 'R2 MP4/WebM URL (https://media.../clip.mp4)'
                    : 'R2 image URL (optional if uploading below)'
                }
                value={itemFullUrl}
                onChange={(e) => setItemFullUrl(e.target.value)}
                className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-slate-300 bg-white px-4 text-xs font-bold text-cfi-navy hover:border-cfi-blue">
                <Upload className="h-3.5 w-3.5 text-cfi-blue" />
                {itemType === 'video'
                  ? 'Select Video (MP4/WebM ≤ 100 MB)'
                  : 'Upload Photo (Auto-WebP ≤ 10 MB)'}
                <input
                  type="file"
                  accept={itemType === 'video' ? 'video/mp4,video/webm' : 'image/*'}
                  className="sr-only"
                  onChange={itemType === 'video' ? handleVideoFileSelect : handleImageFileSelect}
                />
              </label>
            </div>

            {itemType === 'video' && (
              <ImageField
                label="Video Poster Thumbnail"
                value={itemPosterUrl}
                onChange={setItemPosterUrl}
                fallbackPreviewSrc={jamsummitLogo}
                fallbackLabel="jamsummit.png"
                darkPreviewBackdrop
                maxDimension={960}
              />
            )}

            {uploadNote && <p className="text-xs font-medium text-cfi-blue">{uploadNote}</p>}

            <button
              type="submit"
              disabled={!itemFullUrl.trim()}
              className="inline-flex items-center gap-1.5 rounded-full bg-cfi-royal px-6 text-xs font-bold text-white disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Save to {selectedAlbum.title}
            </button>
          </form>

          {selectedAlbum.items.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No items in this folder yet. Add an image or MP4/WebM video above.
            </p>
          ) : (
            <div className="space-y-2.5">
              {selectedAlbum.items.map((item, idx) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cfi-navy">
                      {item.thumbnail_url || item.poster_url ? (
                        <img
                          src={item.poster_url || item.thumbnail_url}
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                      ) : item.media_type === 'video' ? (
                        <Film className="h-5 w-5 text-blue-200" />
                      ) : (
                        <ImageIcon className="h-5 w-5 text-blue-200" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-cfi-navy">{item.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {[
                          item.media_type.toUpperCase(),
                          formatDuration(item.duration_seconds),
                          formatFileSize(item.file_size_bytes),
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move up"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === selectedAlbum.items.length - 1}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                      aria-label="Move down"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteItem(item)}
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                      aria-label={`Delete ${item.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
