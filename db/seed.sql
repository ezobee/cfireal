-- Seed starter data for JAMSUMMIT (Christian Fellowship International)

INSERT OR IGNORE INTO site_settings (id) VALUES (1);

INSERT OR IGNORE INTO page_copy (copy_key, content) VALUES
  ('home_hero_eyebrow', 'CFI Campus Fellowship'),
  ('home_hero_subtitle', 'A vibrant family where students encounter God, grow in purpose, and lead with excellence.'),
  ('home_hero_cta', 'Register Now'),
  ('home_about_title', 'Nigeria''s Foremost Campus Fellowship.'),
  ('home_about_body', 'Founded by Archbishop Benson Idahosa, Christian Fellowship International (CFI) serves students and young adults across tertiary institutions, building communities where faith meets real-world excellence.'),
  ('home_highlights_title', 'The summit of our lives'),
  ('about_headline', 'Raising Leaders Sound in Spirit, Soul & Body.'),
  ('about_mission', 'To raise effective and efficient Christian leaders and Disciples of Christ who are sound in spirit, soul and body; excelling in their chosen fields (Academics, Professions, Politics, Business, Ministry, Sports, Entertainment, Tourism, Arts and Culture) by deliberate training.'),
  ('about_vision', 'To be a 21st century God-class youth and campus ministry employing cutting-edge technologies and techniques in proclaiming the gospel of our Lord Jesus Christ by the inspiration of the Holy Spirit.'),
  ('about_history', 'Christian Fellowship International is a non-denominational body of Christ rooted in Church of God Mission International. Birthed by Archbishop B.A. Idahosa to university students at Faith Arena after a Sunday service, CFi began in the 1990/91 academic session at the Sports Complex, University of Benin. Since then it has grown into chapters across tertiary institutions nationwide.'),
  ('about_jamsummit', 'JAMSUMMIT ("Jesus And Me") is our flagship annual gathering — a weekend set apart for deep teaching, worship nights, leadership labs, and lasting community.'),
  ('about_directions', 'Located at the Main Campus Auditorium beside the Student Union Arcade. Follow the blue CFI direction banners from the main gate.');

INSERT OR IGNORE INTO merch_items (slug, name, category, description, price_ngn, sizes_json, colors_json, image_url, expected_pickup_date, is_preorder, is_visible, sort_order) VALUES
  ('jamsummit-classic-tee', 'JAMSUMMIT Classic Tee', 'Shirts', 'Combed cotton heavyweight tee with chest crest and back summit typography.', 8500, '["S","M","L","XL","XXL"]', '["Navy","Royal Blue","White"]', '', 'March 18, 2027', 1, 1, 1),
  ('jamsummit-fleece-hoodie', 'Summit Fleece Hoodie', 'Hoodies', 'Mid-weight brushed fleece hoodie built for cool auditorium worship nights.', 22000, '["S","M","L","XL","XXL"]', '["Navy","Royal Blue"]', '', 'March 18, 2027', 1, 1, 2),
  ('cfi-structured-cap', 'CFI Structured Cap', 'Caps', 'Six-panel cotton twill cap with embroidered CFI monogram.', 5500, '["One Size"]', '["Navy","White"]', '', 'March 18, 2027', 1, 1, 3),
  ('jamsummit-wristband-pack', 'Summit Wristband Pack', 'Wristbands', 'Set of 2 debossed silicone wristbands in navy and electric royal blue.', 2000, '["Standard"]', '["Navy / Blue"]', '', 'March 18, 2027', 1, 1, 4);

INSERT OR IGNORE INTO executives (name, role, bio, photo_url, contact_url, sort_order, is_visible) VALUES
  ('Rev. Kelechi Jombo', 'International Executive Officer (IEO)', "It's time to PIONEER AGAIN", '', '', 1, 1),
  ('Pst. Daniel Emedem', 'Asst. International Executive Officer (AIEO)', 'Leads program scheduling, guest hospitality, and inter-campus delegations.', '', '', 2, 1),
  ('Pst. Faith Oweibe', 'International General Secretary (IGS)', 'Coordinates worship teams, photography, design direction, and digital outreach.', '', '', 3, 1),
  ("Pst. God'stime ", 'Asst. International General Secretary (AIGS)', 'Handles preorder batching, vendor quality checks, and pickup desk operations.', '', '', 4, 1);

INSERT OR IGNORE INTO media_albums (slug, title, category, description, cover_url, is_visible, sort_order) VALUES
  ('jamsummit-2027-flyers', 'JAMSUMMIT 2027 Flyers', 'Flyers', 'Shareable announcement graphics for WhatsApp statuses and campus boards.', '', 1, 1),
  ('past-editions-highlights', 'Past Editions Highlights', 'Past Editions', 'Selected moments from previous gatherings and breakout sessions.', '', 1, 2),
  ('worship-nights-archive', 'Worship Nights', 'Worship Nights', 'Evening worship sessions and campus choir moments.', '', 1, 3),
  ('event-recaps', 'Summit Recaps', 'Recaps', 'Quick visual recaps and testimonies from attendees.', '', 1, 4),
  ('summit-videos', 'Videos', 'Videos', 'Highlight reels, worship clips, and short video testimonies (MP4/WebM).', '', 1, 5);
