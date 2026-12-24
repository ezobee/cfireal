import { createClient, type Client } from '@libsql/client';

let cachedClient: Client | null = null;
let schemaMigrated = false;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.TURSO_DATABASE_URL);
}

export function getDb(): Client {
  if (!process.env.TURSO_DATABASE_URL) {
    throw new Error('TURSO_DATABASE_URL is not configured.');
  }

  if (!cachedClient) {
    cachedClient = createClient({
      url: process.env.TURSO_DATABASE_URL,
      authToken: process.env.TURSO_AUTH_TOKEN,
    });
  }

  return cachedClient;
}

const MIGRATION_STATEMENTS = [
  // site_settings additions
  "ALTER TABLE site_settings ADD COLUMN jamsummit_hero_video_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE site_settings ADD COLUMN telegram_url TEXT NOT NULL DEFAULT 'https://t.me/cfireal'",
  // registrations additions (JAM Summit 2027 categories & proof of payment)
  "ALTER TABLE registrations ADD COLUMN category TEXT NOT NULL DEFAULT 'UNDERGRADUATE'",
  "ALTER TABLE registrations ADD COLUMN sector TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN chapter TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN gender TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN level TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN medical_issues TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN delegate_count TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN proof_of_payment_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE registrations ADD COLUMN proof_of_payment_name TEXT NOT NULL DEFAULT ''",
  // preorder_orders additions (bank transfer receipt upload)
  "ALTER TABLE preorder_orders ADD COLUMN payment_receipt_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE preorder_orders ADD COLUMN payment_receipt_name TEXT NOT NULL DEFAULT ''",
  // media & CMS R2 key additions
  "ALTER TABLE merch_items ADD COLUMN image_r2_key TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE executives ADD COLUMN photo_r2_key TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE media_albums ADD COLUMN cover_r2_key TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE media_items ADD COLUMN poster_url TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE media_items ADD COLUMN r2_key TEXT NOT NULL DEFAULT ''",
  "ALTER TABLE media_items ADD COLUMN mime_type TEXT NOT NULL DEFAULT ''",
  'ALTER TABLE media_items ADD COLUMN duration_seconds INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE media_items ADD COLUMN file_size_bytes INTEGER NOT NULL DEFAULT 0',
];

/**
 * Safely applies additive column migrations once per cold start so older Turso
 * databases stay compatible with newer queries without crashing /api/admin/overview.
 */
export async function ensureSchemaUpToDate(db: Client): Promise<void> {
  if (schemaMigrated) return;

  for (const sql of MIGRATION_STATEMENTS) {
    try {
      await db.execute(sql);
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : '';
      // Ignore expected "already exists" or missing optional table errors
      if (msg.includes('duplicate column') || msg.includes('already exists') || msg.includes('no such table')) {
        continue;
      }
      console.warn('schema migration warning:', sql, msg);
    }
  }

  schemaMigrated = true;
}
