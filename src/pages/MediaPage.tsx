import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Download,
  Film,
  FolderOpen,
  Image as ImageIcon,
  Play,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { formatDuration, formatFileSize } from '../lib/format';
import type { MediaAlbum, MediaItem } from '../types/site';
import jamsummitLogo from '../assets/jamsummit.png';

const FOLDER_CATEGORIES = [
  'All Folders',
  'Flyers',
  'Past Editions',
  'Worship Nights',
  'Recaps',
  'Videos',
] as const;

const MEDIA_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'image', label: 'Images' },
  { id: 'video', label: 'Videos' },
] as const;

type MediaFilter = (typeof MEDIA_FILTERS)[number]['id'];

export function MediaPage() {
  const { data } = useSite();
  const [folderCategory, setFolderCategory] =
    useState<(typeof FOLDER_CATEGORIES)[number]>('All Folders');
  const [mediaFilter, setMediaFilter] = useState<MediaFilter>('all');
  const [openAlbumId, setOpenAlbumId] = useState<number | null>(null);
  const [activeItem, setActiveItem] = useState<MediaItem | null>(null);

  const visibleAlbums = useMemo(
    () => data.albums.filter((album) => album.is_visible),
    [data.albums],
  );

  const filteredAlbums = useMemo(
    () =>
      folderCategory === 'All Folders'
        ? visibleAlbums
        : visibleAlbums.filter((album) => album.category === folderCategory),
    [visibleAlbums, folderCategory],
  );

  const openAlbum: MediaAlbum | null = useMemo(
    () => visibleAlbums.find((album) => album.id === openAlbumId) ?? null,
    [visibleAlbums, openAlbumId],
  );

  const allItems = useMemo(
    () =>
      visibleAlbums.flatMap((album) =>
        album.items.map((item) => ({ ...item, albumTitle: album.title })),
      ),
    [visibleAlbums],
  );

  const displayedItems = useMemo(() => {
    const source = openAlbum
      ? openAlbum.items.map((item) => ({ ...item, albumTitle: openAlbum.title }))
      : allItems;
    if (mediaFilter === 'all') return source;
    return source.filter((item) => item.media_type === mediaFilter);
  }, [openAlbum, allItems, mediaFilter]);

  const countByType = (album: MediaAlbum) => {
    const images = album.items.filter((i) => i.media_type === 'image').length;
    const videos = album.items.filter((i) => i.media_type === 'video').length;
    return { images, videos };
  };

  return (
    <div className="min-h-[75vh] bg-white pb-20">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <span className="inline-flex items-center rounded-full bg-cfi-ice px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
          Media Folders
        </span>

        {openAlbum ? (
          <div className="mt-4">
            <button
              type="button"
              onClick={() => {
                setOpenAlbumId(null);
                setMediaFilter('all');
              }}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-cfi-navy hover:border-cfi-blue hover:text-cfi-blue"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to All Folders
            </button>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-cfi-navy sm:text-4xl">
              {openAlbum.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">{openAlbum.description}</p>
          </div>
        ) : (
          <>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-cfi-navy sm:text-4xl">
              Flyers, Worship Nights &amp;{' '}
              <span className="font-serif-italic font-semibold text-cfi-blue">Videos</span>
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">
              Browse real folders backed by Cloudflare R2. Images load as lightweight WebP
              thumbnails; videos play directly inside the viewer.
            </p>
          </>
        )}

        {/* Filter bar: Media type (All / Images / Videos) + folder category pills */}
        <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="inline-flex w-fit rounded-full border border-slate-200 bg-cfi-mist p-1">
            {MEDIA_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                onClick={() => setMediaFilter(filter.id)}
                className={`rounded-full px-4 text-xs font-bold transition ${
                  mediaFilter === filter.id
                    ? 'bg-cfi-navy text-white shadow-sm'
                    : 'text-slate-600 hover:text-cfi-navy'
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {!openAlbum && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {FOLDER_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setFolderCategory(category)}
                  className={`shrink-0 rounded-full px-4 text-xs font-bold transition ${
                    folderCategory === category
                      ? 'bg-cfi-royal text-white'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-cfi-blue'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Folder Grid (when at root level) */}
        {!openAlbum && mediaFilter === 'all' && (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAlbums.map((album) => {
              const counts = countByType(album);
              return (
                <button
                  key={album.id}
                  type="button"
                  onClick={() => setOpenAlbumId(album.id)}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-cfi-border bg-cfi-mist text-left transition hover:-translate-y-0.5 hover:border-cfi-blue/40 hover:shadow-md"
                >
                  <div className="cfi-blue-card-gradient relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden text-white">
                    {album.cover_url ? (
                      <img
                        src={album.cover_url}
                        alt={album.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex flex-col items-center p-6 text-center">
                        <img
                          src={jamsummitLogo}
                          alt=""
                          className="mb-2 h-12 w-12 object-contain opacity-90"
                        />
                        <FolderOpen className="h-5 w-5 text-blue-100" />
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-cfi-navy">
                      {album.category}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h2 className="text-lg font-extrabold text-cfi-navy">{album.title}</h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {album.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-200/80 pt-3 text-[11px] font-bold text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <ImageIcon className="h-3.5 w-3.5 text-cfi-blue" />
                        {counts.images} {counts.images === 1 ? 'photo' : 'photos'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Film className="h-3.5 w-3.5 text-cfi-blue" />
                        {counts.videos} {counts.videos === 1 ? 'video' : 'videos'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Items Grid (inside a folder OR when filtering Images / Videos across folders) */}
        {(openAlbum || mediaFilter !== 'all') && (
          <div className="mt-8">
            {displayedItems.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-cfi-mist px-6 py-14 text-center">
                <FolderOpen className="mx-auto h-9 w-9 text-slate-400" />
                <p className="mt-3 text-sm font-bold text-cfi-navy">No media items here yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload compressed WebP images or MP4/WebM videos inside the admin Media Folders
                  tab.
                </p>
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {displayedItems.map((item) => {
                  const isVideo = item.media_type === 'video';
                  const preview = isVideo
                    ? item.poster_url || item.thumbnail_url
                    : item.thumbnail_url || item.full_url;
                  const metaParts = [
                    formatDuration(item.duration_seconds),
                    formatFileSize(item.file_size_bytes),
                  ].filter(Boolean);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveItem(item)}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-cfi-border bg-white text-left shadow-sm transition hover:border-cfi-blue/40 hover:shadow-md"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden bg-cfi-navy">
                        {preview ? (
                          <img
                            src={preview}
                            alt={item.title || 'Media item'}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            {isVideo ? (
                              <Film className="h-10 w-10 text-blue-200" />
                            ) : (
                              <ImageIcon className="h-10 w-10 text-blue-200" />
                            )}
                          </div>
                        )}
                        {isVideo && (
                          <span className="absolute inset-0 flex items-center justify-center bg-slate-950/30">
                            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-cfi-navy shadow-lg transition group-hover:scale-110">
                              <Play className="ml-0.5 h-5 w-5 fill-current" />
                            </span>
                          </span>
                        )}
                        <span className="absolute left-3 top-3 rounded-full bg-cfi-navy/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          {isVideo ? 'Video' : 'Image'}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4">
                        <p className="truncate text-sm font-bold text-cfi-navy">
                          {item.title || item.albumTitle}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span className="truncate">{item.albumTitle}</span>
                          {metaParts.length > 0 && (
                            <span className="shrink-0 font-semibold">{metaParts.join(' • ')}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Lightbox / Video Player Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/92 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title || 'Media viewer'}
        >
          <div className="mb-4 flex w-full max-w-4xl items-center justify-between gap-3 text-white">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">
                {activeItem.title || (activeItem.media_type === 'video' ? 'Video' : 'Image')}
              </p>
              <p className="text-[11px] text-slate-300">
                {[
                  activeItem.media_type.toUpperCase(),
                  formatDuration(activeItem.duration_seconds),
                  formatFileSize(activeItem.file_size_bytes),
                ]
                  .filter(Boolean)
                  .join(' • ')}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <a
                href={activeItem.full_url}
                download
                target="_blank"
                rel="noreferrer"
                className="btn-touch inline-flex items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-cfi-navy"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 hover:bg-white/10"
                aria-label="Close viewer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {activeItem.media_type === 'video' ? (
            <video
              controls
              playsInline
              preload="metadata"
              poster={activeItem.poster_url || activeItem.thumbnail_url || undefined}
              src={activeItem.full_url}
              className="max-h-[76vh] w-full max-w-4xl rounded-2xl bg-black shadow-2xl"
            >
              Your browser does not support HTML5 video playback.
            </video>
          ) : (
            <img
              src={activeItem.full_url}
              alt={activeItem.title || 'Media item'}
              className="max-h-[78vh] max-w-full rounded-2xl object-contain"
            />
          )}
        </div>
      )}
    </div>
  );
}
