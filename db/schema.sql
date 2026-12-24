-- JAMSUMMIT (Christian Fellowship International) — Turso / SQLite schema
-- Timestamps and countdown targets are stored explicitly in WAT (UTC+1) ISO 8601 format,
-- e.g. '2027-03-19T16:00:00+01:00'.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS site_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  event_name TEXT NOT NULL DEFAULT 'JAM Summit 2027',
  event_theme TEXT NOT NULL DEFAULT 'Using God''s Love to Groom the Future Today.',
  event_subtitle TEXT NOT NULL DEFAULT 'An electrifying convergence of students, alumni, and young leaders for worship, word, direction, and lasting fellowship.',
  jamsummit_eyebrow TEXT NOT NULL DEFAULT 'Theme: Call of Duty • Luke 19:13',
  jamsummit_hero_title TEXT NOT NULL DEFAULT 'JAM Summit 2027',
  jamsummit_hero_subtitle TEXT NOT NULL DEFAULT 'Occupy till I come (Luke 19:13). March 23–28, 2027 — a gathering of students, alumni, and young leaders for unlimited worship, life-transforming truth, fresh vision, and lasting fellowship.',
  jamsummit_hero_cta TEXT NOT NULL DEFAULT 'Register as Delegate',
  jamsummit_hero_image_url TEXT NOT NULL DEFAULT '',
  jamsummit_hero_video_url TEXT NOT NULL DEFAULT '',
  event_date_wat TEXT NOT NULL DEFAULT '2027-03-23T16:00:00+01:00',
  venue TEXT NOT NULL DEFAULT 'Balm of Gilead City (BGC), Benin City, Edo State.',
  service_times TEXT NOT NULL DEFAULT 'Sundays 8:00 AM • Wednesdays 5:30 PM (WAT)',
  registration_open INTEGER NOT NULL DEFAULT 1,
  preorder_cutoff_wat TEXT NOT NULL DEFAULT '2027-03-09T23:59:59+01:00',
  preorders_closed INTEGER NOT NULL DEFAULT 0,
  pickup_location TEXT NOT NULL DEFAULT 'CFI Merch Desk, Balm of Gilead City (BGC)',
  pickup_window TEXT NOT NULL DEFAULT 'March 22–24, 2027 • 10:00 AM – 6:00 PM (WAT)',
  whatsapp_group_url TEXT NOT NULL DEFAULT 'https://chat.whatsapp.com/replace-with-invite',
  merch_contact_whatsapp TEXT NOT NULL DEFAULT '+2348000000000',
  contact_email TEXT NOT NULL DEFAULT 'info@cfireal.org',
  instagram_url TEXT NOT NULL DEFAULT 'https://instagram.com/cfireal',
  youtube_url TEXT NOT NULL DEFAULT 'https://youtube.com/@cfireal',
  config_version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS page_copy (
  copy_key TEXT PRIMARY KEY,
  content TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS registrations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  whatsapp_number TEXT NOT NULL,
  whatsapp_normalized TEXT NOT NULL,
  email TEXT NOT NULL,
  email_normalized TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'UNDERGRADUATE'
    CHECK (category IN ('UNDERGRADUATE', 'ALUMNI', 'NON-CFITE', 'BULK')),
  sector TEXT NOT NULL DEFAULT '',
  chapter TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL DEFAULT '',
  level TEXT NOT NULL DEFAULT '',
  medical_issues TEXT NOT NULL DEFAULT '',
  delegate_count TEXT NOT NULL DEFAULT '',
  proof_of_payment_url TEXT NOT NULL DEFAULT '',
  proof_of_payment_name TEXT NOT NULL DEFAULT '',
  status_or_level TEXT NOT NULL,
  session_preference TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_registrations_whatsapp_unique
  ON registrations (whatsapp_normalized);

CREATE UNIQUE INDEX IF NOT EXISTS idx_registrations_email_unique
  ON registrations (email_normalized);

CREATE TABLE IF NOT EXISTS merch_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_ngn INTEGER NOT NULL,
  sizes_json TEXT NOT NULL DEFAULT '["S","M","L","XL","XXL"]',
  colors_json TEXT NOT NULL DEFAULT '["Navy","Royal Blue","White"]',
  image_url TEXT NOT NULL DEFAULT '',
  image_r2_key TEXT NOT NULL DEFAULT '',
  expected_pickup_date TEXT NOT NULL DEFAULT 'March 18, 2027',
  is_preorder INTEGER NOT NULL DEFAULT 1,
  is_visible INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS preorder_orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_code TEXT NOT NULL UNIQUE,
  buyer_name TEXT NOT NULL,
  buyer_phone TEXT NOT NULL,
  buyer_phone_normalized TEXT NOT NULL,
  buyer_email TEXT NOT NULL,
  total_ngn INTEGER NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('PAYSTACK', 'WHATSAPP')),
  payment_reference TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'READY', 'PICKED UP')),
  notes TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS preorder_order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL,
  merch_item_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  size TEXT NOT NULL,
  color TEXT NOT NULL,
  unit_price_ngn INTEGER NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  FOREIGN KEY (order_id) REFERENCES preorder_orders (id) ON DELETE CASCADE,
  FOREIGN KEY (merch_item_id) REFERENCES merch_items (id)
);

CREATE TABLE IF NOT EXISTS executives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  bio TEXT NOT NULL DEFAULT '',
  photo_url TEXT NOT NULL DEFAULT '',
  photo_r2_key TEXT NOT NULL DEFAULT '',
  contact_url TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS media_albums (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Flyers', 'Past Editions', 'Worship Nights', 'Recaps', 'Videos')),
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  cover_r2_key TEXT NOT NULL DEFAULT '',
  is_visible INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS media_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  album_id INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  media_type TEXT NOT NULL DEFAULT 'image' CHECK (media_type IN ('image', 'video')),
  thumbnail_url TEXT NOT NULL,
  full_url TEXT NOT NULL,
  poster_url TEXT NOT NULL DEFAULT '',
  r2_key TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  file_size_bytes INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (album_id) REFERENCES media_albums (id) ON DELETE CASCADE
);

-- Tracks replaced or deleted Cloudflare R2 assets for deferred cleanup
CREATE TABLE IF NOT EXISTS r2_cleanup_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  r2_key TEXT NOT NULL,
  url TEXT NOT NULL DEFAULT '',
  reason TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_preorder_orders_phone
  ON preorder_orders (buyer_phone_normalized);

CREATE INDEX IF NOT EXISTS idx_preorder_orders_status
  ON preorder_orders (status);

CREATE INDEX IF NOT EXISTS idx_preorder_order_items_order_id
  ON preorder_order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_media_items_album_id
  ON media_items (album_id);

CREATE INDEX IF NOT EXISTS idx_media_albums_category
  ON media_albums (category);
