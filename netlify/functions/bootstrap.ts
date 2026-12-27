import type { Handler } from '@netlify/functions';
import { ensureSchemaUpToDate, getDb, isDatabaseConfigured } from './lib/db';
import { handleOptions, json } from './lib/http';

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();
  if (event.httpMethod !== 'GET') return json(405, { error: 'Method not allowed' });

  if (!isDatabaseConfigured()) {
    return json(503, {
      error: 'Database not configured. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN to your environment.',
    });
  }

  try {
    const db = getDb();
    await ensureSchemaUpToDate(db);

    const [settingsRes, copyRes, merchRes, execsRes, albumsRes, itemsRes] = await Promise.all([
      db.execute('SELECT * FROM site_settings WHERE id = 1'),
      db.execute('SELECT copy_key, content FROM page_copy'),
      db.execute('SELECT * FROM merch_items WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
      db.execute('SELECT * FROM executives WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
      db.execute('SELECT * FROM media_albums WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC'),
      db.execute('SELECT * FROM media_items ORDER BY sort_order ASC, id ASC'),
    ]);

    const settings = settingsRes.rows[0] ?? null;
    const copy: Record<string, string> = {};
    for (const row of copyRes.rows) {
      copy[String(row.copy_key)] = String(row.content);
    }

    const merch = merchRes.rows.map((row) => ({
      ...row,
      sizes: safeParseArray(row.sizes_json),
      colors: safeParseArray(row.colors_json),
      is_preorder: Boolean(row.is_preorder),
      is_visible: Boolean(row.is_visible),
    }));

    const mediaItemsByAlbum = new Map<number, unknown[]>();
    for (const item of itemsRes.rows) {
      const albumId = Number(item.album_id);
      const list = mediaItemsByAlbum.get(albumId) ?? [];
      list.push(item);
      mediaItemsByAlbum.set(albumId, list);
    }

    const albums = albumsRes.rows.map((album) => ({
      ...album,
      is_visible: Boolean(album.is_visible),
      items: mediaItemsByAlbum.get(Number(album.id)) ?? [],
    }));

    const response = json(200, {
      configVersion: settings ? Number(settings.config_version) : 1,
      settings,
      copy,
      merch,
      executives: execsRes.rows,
      albums,
    });
    return {
      ...response,
      headers: {
        ...response.headers,
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    };
  } catch (error) {
    console.error('bootstrap error:', error);
    return json(500, { error: 'Failed to load site data.' });
  }
};

function safeParseArray(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}
