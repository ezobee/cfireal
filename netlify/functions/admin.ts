import type { Handler } from '@netlify/functions';
import { ensureSchemaUpToDate, getDb, isDatabaseConfigured } from './lib/db';
import { handleOptions, isAdminAuthorized, json, parseJsonBody } from './lib/http';
import { createPresignedPutUrl, isR2Configured, uploadBufferToR2 } from './lib/r2';
import { cleanText } from './lib/validation';

const IMAGE_DATA_URL_RE = /^data:image\/(webp|jpeg|jpg|png|gif);base64,[A-Za-z0-9+/=]+$/;

/**
 * Safely accepts either a regular URL/text (up to `maxTextLen`) or a compressed
 * base64 image data URL (up to `maxDataUrlLen`) without silently truncating images.
 */
function cleanImageOrText(
  value: unknown,
  maxTextLen = 1000,
  maxDataUrlLen = 600_000,
): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (IMAGE_DATA_URL_RE.test(trimmed)) {
    if (trimmed.length > maxDataUrlLen) {
      throw new Error(
        'Image is too large to save inline in the database. Upload it to Cloudflare R2 and paste the public URL instead.',
      );
    }
    return trimmed;
  }
  return trimmed.slice(0, maxTextLen);
}

/**
 * Protected router for all /api/admin/* endpoints.
 * Requires `Authorization: Bearer <ADMIN_API_TOKEN>` or `X-Admin-Token: <ADMIN_API_TOKEN>`.
 * Every content/settings write bumps `config_version` so clients refresh stale data.
 */
export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();

  if (!isAdminAuthorized(event)) {
    return json(401, { error: 'Unauthorized. Provide a valid admin token.' });
  }

  if (!isDatabaseConfigured()) {
    return json(503, { error: 'Database not configured.' });
  }

  const subPath = event.path
    .replace(/^\/\.netlify\/functions\/admin/, '')
    .replace(/^\/api\/admin/, '')
    .replace(/\/+$/, '');

  try {
    const db = getDb();
    await ensureSchemaUpToDate(db);

    if (event.httpMethod === 'POST' && subPath === '/upload-url') {
      const b = parseJsonBody<{
        filename?: string;
        contentType?: string;
        folder?: string;
        fileSizeBytes?: number;
      }>(event);
      const contentType = cleanText(b?.contentType || '', 60).toLowerCase();
      const fileSize = Math.max(0, Math.round(Number(b?.fileSizeBytes ?? 0)));
      const allowedVideos = new Set(['video/mp4', 'video/webm']);
      const allowedImages = new Set(['image/webp', 'image/jpeg', 'image/jpg', 'image/png', 'image/gif']);

      if (!allowedVideos.has(contentType) && !allowedImages.has(contentType)) {
        return json(400, { error: 'Only MP4/WebM videos or WebP/JPEG/PNG/GIF images are allowed.' });
      }
      if (allowedVideos.has(contentType) && fileSize > 100 * 1024 * 1024) {
        return json(413, { error: 'Video files must be 100 MB or smaller.' });
      }
      if (allowedImages.has(contentType) && fileSize > 10 * 1024 * 1024) {
        return json(413, { error: 'Image files must be 10 MB or smaller.' });
      }
      if (!isR2Configured()) {
        return json(503, {
          error:
            'Cloudflare R2 is not configured on the server. Add all 5 R2_* env vars in Netlify and redeploy.',
        });
      }

      const presigned = createPresignedPutUrl({
        contentType: contentType === 'image/jpg' ? 'image/jpeg' : contentType,
        folder: cleanText(b?.folder || 'videos', 40),
        filename: cleanText(b?.filename || 'hero-video.mp4', 120),
      });
      return json(200, { ok: true, ...presigned });
    }

    if (event.httpMethod === 'POST' && subPath === '/upload') {
      const b = parseJsonBody<{
        dataUrl?: string;
        folder?: string;
        filename?: string;
      }>(event);
      if (!b?.dataUrl || typeof b.dataUrl !== 'string') {
        return json(400, { error: 'dataUrl is required for upload.' });
      }
      if (!isR2Configured()) {
        return json(503, {
          error:
            'Cloudflare R2 is not configured on the server. Add R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_PUBLIC_BASE_URL in Netlify env vars and redeploy.',
        });
      }
      const match = /^data:(image\/(?:webp|jpeg|jpg|png|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
        b.dataUrl.trim(),
      );
      if (!match) {
        return json(400, { error: 'Only WebP, JPEG, PNG, or GIF image data URLs are supported.' });
      }
      const contentType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 4 * 1024 * 1024) {
        return json(413, { error: 'Image must be 4 MB or smaller after compression.' });
      }
      const uploaded = await uploadBufferToR2({
        buffer,
        contentType,
        folder: cleanText(b.folder || 'uploads', 40),
        filename: cleanText(b.filename || 'image.webp', 120),
      });
      return json(201, { ok: true, ...uploaded });
    }

    if (event.httpMethod === 'GET' && (subPath === '' || subPath === '/overview')) {
      const [settingsRes, copyRes, merchRes, execRes, albumsRes, itemsRes, regRes, orderRes, batchRes] =
        await Promise.all([
          db.execute('SELECT * FROM site_settings WHERE id = 1'),
          db.execute('SELECT copy_key, content FROM page_copy'),
          db.execute('SELECT * FROM merch_items ORDER BY sort_order ASC, id ASC'),
          db.execute('SELECT * FROM executives ORDER BY sort_order ASC, id ASC'),
          db.execute('SELECT * FROM media_albums ORDER BY sort_order ASC, id ASC'),
          db.execute('SELECT * FROM media_items ORDER BY sort_order ASC, id ASC'),
          db.execute(
            `SELECT id, full_name, whatsapp_number, email, category, sector, chapter, gender, level,
                    medical_issues, delegate_count, proof_of_payment_url, proof_of_payment_name,
                    status_or_level, session_preference, created_at
             FROM registrations ORDER BY id DESC`,
          ),
          db.execute(
            `SELECT id, order_code, buyer_name, buyer_phone, buyer_email, total_ngn,
                    payment_method, payment_reference, payment_receipt_url, payment_receipt_name,
                    status, created_at
             FROM preorder_orders ORDER BY id DESC LIMIT 250`,
          ),
          // Only PAID, READY, and PICKED UP orders count in the printer batch summary
          db.execute(`
            SELECT poi.item_name, poi.size, poi.color, SUM(poi.quantity) AS total_quantity
            FROM preorder_order_items poi
            INNER JOIN preorder_orders po ON po.id = poi.order_id
            WHERE po.status IN ('PAID', 'READY', 'PICKED UP')
            GROUP BY poi.item_name, poi.size, poi.color
            ORDER BY poi.item_name ASC, poi.size ASC
          `),
        ]);

      const safeParseArr = (raw: unknown): string[] => {
        if (typeof raw !== 'string') return [];
        try {
          const parsed = JSON.parse(raw);
          return Array.isArray(parsed) ? parsed.map(String) : [];
        } catch {
          return [];
        }
      };

      const parsedMerch = merchRes.rows.map((row) => ({
        ...row,
        id: Number(row.id),
        price_ngn: Number(row.price_ngn),
        sizes: safeParseArr(row.sizes_json),
        colors: safeParseArr(row.colors_json),
        is_preorder: Boolean(row.is_preorder),
        is_visible: Boolean(row.is_visible),
        sort_order: Number(row.sort_order ?? 0),
      }));

      const parsedExecs = execRes.rows.map((row) => ({
        ...row,
        id: Number(row.id),
        sort_order: Number(row.sort_order ?? 0),
        is_visible: Boolean(row.is_visible),
      }));

      const itemsByAlbum = new Map<number, unknown[]>();
      for (const item of itemsRes.rows) {
        const albumId = Number(item.album_id);
        const list = itemsByAlbum.get(albumId) ?? [];
        list.push({
          ...item,
          id: Number(item.id),
          album_id: albumId,
          duration_seconds: Number(item.duration_seconds ?? 0),
          file_size_bytes: Number(item.file_size_bytes ?? 0),
          sort_order: Number(item.sort_order ?? 0),
        });
        itemsByAlbum.set(albumId, list);
      }

      const parsedAlbums = albumsRes.rows.map((album) => ({
        ...album,
        id: Number(album.id),
        is_visible: Boolean(album.is_visible),
        sort_order: Number(album.sort_order ?? 0),
        items: itemsByAlbum.get(Number(album.id)) ?? [],
      }));

      return json(200, {
        settings: settingsRes.rows[0] ?? null,
        copy: Object.fromEntries(copyRes.rows.map((r) => [String(r.copy_key), String(r.content)])),
        merch: parsedMerch,
        executives: parsedExecs,
        albums: parsedAlbums,
        registrations: regRes.rows,
        orders: orderRes.rows,
        batchSummary: batchRes.rows,
      });
    }

    if (event.httpMethod === 'PATCH' && subPath === '/settings') {
      const body = parseJsonBody<Record<string, unknown>>(event);
      if (!body) return json(400, { error: 'Invalid JSON body.' });

      const allowedStringFields = [
        'event_name',
        'event_theme',
        'event_subtitle',
        'jamsummit_eyebrow',
        'jamsummit_hero_title',
        'jamsummit_hero_subtitle',
        'jamsummit_hero_cta',
        'jamsummit_hero_image_url',
        'jamsummit_hero_video_url',
        'event_date_wat',
        'venue',
        'service_times',
        'preorder_cutoff_wat',
        'pickup_location',
        'pickup_window',
        'whatsapp_group_url',
        'merch_contact_whatsapp',
        'contact_email',
        'instagram_url',
        'youtube_url',
        'telegram_url',
        'mixlr_url',
      ];
      const allowedBoolFields = ['registration_open', 'preorders_closed'];

      const setClauses: string[] = [];
      const args: Array<string | number> = [];

      for (const field of allowedStringFields) {
        if (field in body) {
          setClauses.push(`${field} = ?`);
          if (field === 'jamsummit_hero_image_url') {
            args.push(cleanImageOrText(body[field], 1000, 600_000));
          } else {
            args.push(cleanText(body[field], 500));
          }
        }
      }
      for (const field of allowedBoolFields) {
        if (field in body) {
          setClauses.push(`${field} = ?`);
          args.push(body[field] ? 1 : 0);
        }
      }

      if (setClauses.length === 0) {
        return json(400, { error: 'No valid settings fields provided.' });
      }

      setClauses.push('config_version = config_version + 1');
      setClauses.push("updated_at = datetime('now')");

      const updateRes = await db.execute({
        sql: `UPDATE site_settings SET ${setClauses.join(', ')} WHERE id = 1`,
        args,
      });

      // Ensure row id=1 exists even if seed.sql wasn't executed yet
      if (updateRes.rowsAffected === 0) {
        await db.execute('INSERT OR IGNORE INTO site_settings (id) VALUES (1)');
        await db.execute({
          sql: `UPDATE site_settings SET ${setClauses.join(', ')} WHERE id = 1`,
          args,
        });
      }

      const updated = await db.execute('SELECT * FROM site_settings WHERE id = 1');
      return json(200, { settings: updated.rows[0] ?? null });
    }

    if (event.httpMethod === 'PUT' && subPath === '/copy') {
      const body = parseJsonBody<{ entries?: Record<string, string> }>(event);
      const entries = body?.entries;
      if (!entries || typeof entries !== 'object') {
        return json(400, { error: 'Provide an entries object of plain text copy keys.' });
      }

      for (const [key, value] of Object.entries(entries)) {
        const cleanKey = cleanText(key, 80);
        if (!cleanKey) continue;

        let cleanVal = '';
        if (cleanKey === 'home_hero_slides_json') {
          const raw = typeof value === 'string' ? value.trim() : '';
          if (raw.length > 2_500_000) {
            return json(413, {
              error:
                'Homepage hero slideshow payload is too large for inline database storage. Upload the slide photos to Cloudflare R2 and paste their public URLs.',
            });
          }
          cleanVal = raw;
        } else if (cleanKey.endsWith('_image_url')) {
          cleanVal = cleanImageOrText(value, 1000, 600_000);
        } else {
          cleanVal = cleanText(value, 4000);
        }

        await db.execute({
          sql: `INSERT INTO page_copy (copy_key, content, updated_at)
                VALUES (?, ?, datetime('now'))
                ON CONFLICT(copy_key) DO UPDATE SET content = excluded.content, updated_at = datetime('now')`,
          args: [cleanKey, cleanVal],
        });
      }

      await db.execute('INSERT OR IGNORE INTO site_settings (id) VALUES (1)');
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'PATCH' && subPath === '/orders/status') {
      const body = parseJsonBody<{ orderCode?: string; status?: string }>(event);
      const allowed = new Set(['PENDING', 'PAID', 'READY', 'PICKED UP']);
      if (!body?.orderCode || !body?.status || !allowed.has(body.status)) {
        return json(400, { error: 'Provide a valid orderCode and status.' });
      }
      await db.execute({
        sql: "UPDATE preorder_orders SET status = ?, updated_at = datetime('now') WHERE order_code = ?",
        args: [body.status, body.orderCode.trim().toUpperCase()],
      });
      return json(200, { ok: true, orderCode: body.orderCode, status: body.status });
    }

    if (event.httpMethod === 'GET' && subPath === '/registrations') {
      const res = await db.execute(
        `SELECT id, full_name, whatsapp_number, email, category, sector, chapter, gender, level,
                medical_issues, delegate_count, proof_of_payment_url, proof_of_payment_name,
                status_or_level, session_preference, created_at
         FROM registrations ORDER BY id DESC`,
      );
      return json(200, { registrations: res.rows });
    }

    if (event.httpMethod === 'POST' && subPath === '/merch') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.name || !b?.price_ngn) return json(400, { error: 'Name and price are required.' });
      const name = cleanText(b.name, 120);
      const slug = cleanText(b.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 100);
      const insertRes = await db.execute({
        sql: `INSERT INTO merch_items (slug, name, category, description, price_ngn, sizes_json, colors_json, image_url, expected_pickup_date, is_preorder, is_visible)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          slug,
          name,
          cleanText(b.category || 'Shirts', 60),
          cleanText(b.description || '', 500),
          Math.max(0, Math.round(Number(b.price_ngn))),
          JSON.stringify(Array.isArray(b.sizes) ? b.sizes : ['S', 'M', 'L', 'XL']),
          JSON.stringify(Array.isArray(b.colors) ? b.colors : ['Navy', 'Royal Blue', 'White']),
          cleanImageOrText(b.image_url || '', 1000, 600_000),
          cleanText(b.expected_pickup_date || 'March 18, 2027', 80),
          b.is_preorder === false ? 0 : 1,
          b.is_visible === false ? 0 : 1,
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(201, { ok: true, id: Number(insertRes.lastInsertRowid) });
    }

    if (event.httpMethod === 'PUT' && subPath === '/merch') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.id || !b?.name || b?.price_ngn === undefined) {
        return json(400, { error: 'id, name, and price_ngn are required.' });
      }
      const name = cleanText(b.name, 120);
      const slugBase = cleanText(b.slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 90);
      const imageUrl = cleanImageOrText(b.image_url || '', 1000, 600_000);
      const updateRes = await db.execute({
        sql: `UPDATE merch_items
              SET name = ?, category = ?, description = ?, price_ngn = ?, sizes_json = ?, colors_json = ?,
                  image_url = ?, expected_pickup_date = ?, is_preorder = ?, is_visible = ?, updated_at = datetime('now')
              WHERE id = ?`,
        args: [
          name,
          cleanText(b.category || 'Shirts', 60),
          cleanText(b.description || '', 500),
          Math.max(0, Math.round(Number(b.price_ngn))),
          JSON.stringify(Array.isArray(b.sizes) ? b.sizes : ['S', 'M', 'L', 'XL']),
          JSON.stringify(Array.isArray(b.colors) ? b.colors : ['Navy', 'Royal Blue', 'White']),
          imageUrl,
          cleanText(b.expected_pickup_date || 'March 18, 2027', 80),
          b.is_preorder === false ? 0 : 1,
          b.is_visible === false ? 0 : 1,
          Number(b.id),
        ],
      });
      let savedId = Number(b.id);
      if (updateRes.rowsAffected === 0) {
        const insertRes = await db.execute({
          sql: `INSERT INTO merch_items (slug, name, category, description, price_ngn, sizes_json, colors_json, image_url, expected_pickup_date, is_preorder, is_visible)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            `${slugBase}-${Date.now().toString(36)}`,
            name,
            cleanText(b.category || 'Shirts', 60),
            cleanText(b.description || '', 500),
            Math.max(0, Math.round(Number(b.price_ngn))),
            JSON.stringify(Array.isArray(b.sizes) ? b.sizes : ['S', 'M', 'L', 'XL']),
            JSON.stringify(Array.isArray(b.colors) ? b.colors : ['Navy', 'Royal Blue', 'White']),
            imageUrl,
            cleanText(b.expected_pickup_date || 'March 18, 2027', 80),
            b.is_preorder === false ? 0 : 1,
            b.is_visible === false ? 0 : 1,
          ],
        });
        savedId = Number(insertRes.lastInsertRowid);
      }
      await db.execute('INSERT OR IGNORE INTO site_settings (id) VALUES (1)');
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true, id: savedId });
    }

    if (event.httpMethod === 'DELETE' && subPath === '/merch') {
      const b = parseJsonBody<{ id?: number }>(event);
      if (!b?.id) return json(400, { error: 'id is required.' });
      await db.execute({ sql: 'DELETE FROM merch_items WHERE id = ?', args: [Number(b.id)] });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'POST' && subPath === '/executives') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.name || !b?.role) return json(400, { error: 'Name and role are required.' });
      const insertRes = await db.execute({
        sql: 'INSERT INTO executives (name, role, bio, photo_url, contact_url, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [
          cleanText(b.name, 120),
          cleanText(b.role, 120),
          cleanText(b.bio || '', 400),
          cleanImageOrText(b.photo_url || '', 1000, 600_000),
          cleanText(b.contact_url || '', 300),
          Number(b.sort_order ?? 0),
          b.is_visible === false ? 0 : 1,
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(201, { ok: true, id: Number(insertRes.lastInsertRowid) });
    }

    if (event.httpMethod === 'PUT' && subPath === '/executives') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.id || !b?.name || !b?.role) {
        return json(400, { error: 'id, name, and role are required.' });
      }
      const photoUrl = cleanImageOrText(b.photo_url || '', 1000, 600_000);
      const updateRes = await db.execute({
        sql: `UPDATE executives
              SET name = ?, role = ?, bio = ?, photo_url = ?, contact_url = ?, sort_order = ?, is_visible = ?, updated_at = datetime('now')
              WHERE id = ?`,
        args: [
          cleanText(b.name, 120),
          cleanText(b.role, 120),
          cleanText(b.bio || '', 400),
          photoUrl,
          cleanText(b.contact_url || '', 300),
          Number(b.sort_order ?? 0),
          b.is_visible === false ? 0 : 1,
          Number(b.id),
        ],
      });
      let savedId = Number(b.id);
      if (updateRes.rowsAffected === 0) {
        const insertRes = await db.execute({
          sql: 'INSERT INTO executives (name, role, bio, photo_url, contact_url, sort_order, is_visible) VALUES (?, ?, ?, ?, ?, ?, ?)',
          args: [
            cleanText(b.name, 120),
            cleanText(b.role, 120),
            cleanText(b.bio || '', 400),
            photoUrl,
            cleanText(b.contact_url || '', 300),
            Number(b.sort_order ?? 0),
            b.is_visible === false ? 0 : 1,
          ],
        });
        savedId = Number(insertRes.lastInsertRowid);
      }
      await db.execute('INSERT OR IGNORE INTO site_settings (id) VALUES (1)');
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true, id: savedId });
    }

    if (event.httpMethod === 'DELETE' && subPath === '/executives') {
      const b = parseJsonBody<{ id?: number }>(event);
      if (!b?.id) return json(400, { error: 'id is required.' });
      await db.execute({ sql: 'DELETE FROM executives WHERE id = ?', args: [Number(b.id)] });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'POST' && subPath === '/albums') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.title || !b?.category) return json(400, { error: 'Title and category are required.' });
      const title = cleanText(b.title, 120);
      const slug = cleanText(b.slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-'), 100);
      const insertRes = await db.execute({
        sql: 'INSERT INTO media_albums (slug, title, category, description, cover_url, is_visible, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [
          slug,
          title,
          cleanText(b.category, 60),
          cleanText(b.description || '', 400),
          cleanImageOrText(b.cover_url || '', 1000, 600_000),
          b.is_visible === false ? 0 : 1,
          Number(b.sort_order ?? 0),
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(201, { ok: true, id: Number(insertRes.lastInsertRowid) });
    }

    if (event.httpMethod === 'PUT' && subPath === '/albums') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.id || !b?.title || !b?.category) {
        return json(400, { error: 'id, title, and category are required.' });
      }
      await db.execute({
        sql: 'UPDATE media_albums SET title = ?, category = ?, description = ?, cover_url = ?, is_visible = ?, sort_order = ? WHERE id = ?',
        args: [
          cleanText(b.title, 120),
          cleanText(b.category, 60),
          cleanText(b.description || '', 400),
          cleanImageOrText(b.cover_url || '', 1000, 600_000),
          b.is_visible === false ? 0 : 1,
          Number(b.sort_order ?? 0),
          Number(b.id),
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'DELETE' && subPath === '/albums') {
      const b = parseJsonBody<{ id?: number }>(event);
      if (!b?.id) return json(400, { error: 'id is required.' });
      await db.execute({ sql: 'DELETE FROM media_albums WHERE id = ?', args: [Number(b.id)] });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'POST' && subPath === '/media-items') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.album_id || !b?.full_url) {
        return json(400, { error: 'album_id and full_url are required.' });
      }
      const mediaType = b.media_type === 'video' ? 'video' : 'image';
      const mimeType = cleanText(b.mime_type || '', 80).toLowerCase();
      const fileSize = Math.max(0, Math.round(Number(b.file_size_bytes ?? 0)));

      // Enforce upload type and size limits server-side
      if (mediaType === 'video') {
        if (mimeType && !['video/mp4', 'video/webm'].includes(mimeType)) {
          return json(400, { error: 'Only MP4 and WebM video formats are supported.' });
        }
        if (fileSize > 100 * 1024 * 1024) {
          return json(400, { error: 'Video files must be 100 MB or smaller.' });
        }
      } else {
        if (mimeType && !mimeType.startsWith('image/')) {
          return json(400, { error: 'Only image MIME types are allowed for photos.' });
        }
        if (fileSize > 10 * 1024 * 1024) {
          return json(400, { error: 'Images must be 10 MB or smaller before compression.' });
        }
      }

      const fullUrl = cleanImageOrText(b.full_url, 1000, 600_000);
      const thumbnailUrl = cleanImageOrText(b.thumbnail_url || b.poster_url || fullUrl, 1000, 600_000);
      const posterUrl = cleanImageOrText(b.poster_url || '', 1000, 600_000);

      const insertRes = await db.execute({
        sql: `INSERT INTO media_items
              (album_id, title, media_type, thumbnail_url, full_url, poster_url, r2_key, mime_type, duration_seconds, file_size_bytes, sort_order)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          Number(b.album_id),
          cleanText(b.title || '', 140),
          mediaType,
          thumbnailUrl,
          fullUrl,
          posterUrl,
          cleanText(b.r2_key || '', 260),
          mimeType,
          Math.max(0, Math.round(Number(b.duration_seconds ?? 0))),
          fileSize,
          Number(b.sort_order ?? 0),
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(201, { ok: true, id: Number(insertRes.lastInsertRowid) });
    }

    if (event.httpMethod === 'PUT' && subPath === '/media-items') {
      const b = parseJsonBody<Record<string, unknown>>(event);
      if (!b?.id) return json(400, { error: 'id is required.' });
      await db.execute({
        sql: `UPDATE media_items
              SET title = ?, poster_url = ?, thumbnail_url = ?, sort_order = ?
              WHERE id = ?`,
        args: [
          cleanText(b.title || '', 140),
          cleanImageOrText(b.poster_url || '', 1000, 600_000),
          cleanImageOrText(b.thumbnail_url || '', 1000, 600_000),
          Number(b.sort_order ?? 0),
          Number(b.id),
        ],
      });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    if (event.httpMethod === 'DELETE' && subPath === '/media-items') {
      const b = parseJsonBody<{ id?: number }>(event);
      if (!b?.id) return json(400, { error: 'id is required.' });
      await db.execute({ sql: 'DELETE FROM media_items WHERE id = ?', args: [Number(b.id)] });
      await db.execute(
        "UPDATE site_settings SET config_version = config_version + 1, updated_at = datetime('now') WHERE id = 1",
      );
      return json(200, { ok: true });
    }

    return json(404, { error: `Unknown admin route: ${event.httpMethod} ${subPath || '/'}` });
  } catch (error) {
    console.error('admin error:', error);
    const detail =
      error instanceof Error ? error.message.replace(/\s+/g, ' ').slice(0, 140) : '';
    return json(500, {
      error: detail ? `Admin request failed: ${detail}` : 'Admin request failed.',
    });
  }
};
