import type { Handler } from '@netlify/functions';
import { ensureSchemaUpToDate, getDb, isDatabaseConfigured } from './lib/db';
import { handleOptions, json, parseJsonBody } from './lib/http';
import { uploadDataUrlIfR2Configured } from './lib/r2';
import { cleanText, isValidEmail, normalizeEmail, normalizePhone } from './lib/validation';

const ALLOWED_CATEGORIES = new Set(['UNDERGRADUATE', 'ALUMNI', 'NON-CFITE', 'BULK']);
const ALLOWED_GENDERS = new Set(['Female', 'Male']);
const ALLOWED_LEVELS = new Set(['100', '200', '300', '400', '500', '600']);

interface RegisterPayload {
  category?: string;
  fullName?: string;
  whatsappNumber?: string;
  email?: string;
  sector?: string;
  chapter?: string;
  gender?: string;
  level?: string;
  medicalIssues?: string;
  delegateCount?: string;
  proofOfPaymentUrl?: string;
  proofOfPaymentName?: string;
  statusOrLevel?: string;
  sessionPreference?: string;
}

function sanitizeProofUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    // Keep inline receipt previews capped around ~400 KB of base64 text
    return trimmed.length <= 420_000 ? trimmed : '';
  }
  return '';
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const body = parseJsonBody<RegisterPayload>(event);
  if (!body) return json(400, { error: 'Invalid JSON request body.' });

  const rawCategory = cleanText(body.category || 'UNDERGRADUATE', 30).toUpperCase();
  const category = ALLOWED_CATEGORIES.has(rawCategory) ? rawCategory : 'UNDERGRADUATE';

  const fullName = cleanText(body.fullName, 120);
  const whatsappNumber = cleanText(body.whatsappNumber, 30);
  const email = cleanText(body.email, 160);
  const sector = cleanText(body.sector, 120);
  const chapter = cleanText(body.chapter, 120);
  const rawGender = cleanText(body.gender, 20);
  const gender = ALLOWED_GENDERS.has(rawGender) ? rawGender : '';
  const rawLevel = cleanText(body.level, 10);
  const level = ALLOWED_LEVELS.has(rawLevel) ? rawLevel : '';
  const medicalIssues = cleanText(body.medicalIssues, 500);
  const delegateCount = cleanText(body.delegateCount, 120);
  const proofOfPaymentName = cleanText(body.proofOfPaymentName, 180);
  let proofOfPaymentUrl = sanitizeProofUrl(body.proofOfPaymentUrl);

  const statusOrLevel =
    cleanText(body.statusOrLevel, 100) ||
    (category === 'UNDERGRADUATE'
      ? `${level ? `${level}L` : 'Undergraduate'}${chapter ? ` — ${chapter}` : ''}`
      : category === 'BULK'
        ? `Bulk Rep — ${chapter || 'Chapter'}${delegateCount ? ` (${delegateCount})` : ''}`
        : category === 'ALUMNI'
          ? 'Alumni'
          : 'Non-CFite');

  const sessionPreference = cleanText(body.sessionPreference, 100) || `JAM Summit 2027 — ${category}`;

  if (!fullName || !whatsappNumber || !email) {
    return json(400, { error: 'Full name, email address, and WhatsApp number are required.' });
  }

  if (!isValidEmail(email)) {
    return json(400, { error: 'Please enter a valid email address.' });
  }

  const whatsappNormalized = normalizePhone(whatsappNumber);
  const emailNormalized = normalizeEmail(email);

  if (whatsappNormalized.length < 10) {
    return json(400, { error: 'Please enter a valid WhatsApp phone number.' });
  }

  if (category === 'UNDERGRADUATE') {
    if (!sector || !chapter || !gender || !level) {
      return json(400, {
        error: 'Undergraduate registration requires Sector, Chapter, Gender, and Level.',
      });
    }
  } else if (category === 'ALUMNI' || category === 'NON-CFITE') {
    if (!gender) {
      return json(400, { error: 'Please select your gender.' });
    }
  } else if (category === 'BULK') {
    if (!chapter) {
      return json(400, { error: 'Bulk registration requires your Chapter name.' });
    }
  }

  if (!proofOfPaymentUrl && !proofOfPaymentName) {
    return json(400, {
      error: 'Please upload or provide your Proof of Payment for GTB 0031945047 (CFI/Jam Summit).',
    });
  }

  if (!isDatabaseConfigured()) {
    return json(503, { error: 'Database not configured.' });
  }

  try {
    const db = getDb();
    await ensureSchemaUpToDate(db);

    const settingsRes = await db.execute(
      'SELECT registration_open, whatsapp_group_url, event_name, event_date_wat, venue FROM site_settings WHERE id = 1',
    );
    const settings = settingsRes.rows[0];
    if (settings && !Number(settings.registration_open)) {
      return json(403, { error: 'Registration is currently closed.' });
    }

    // Deduplicate registrations by phone number or email
    const existing = await db.execute({
      sql: 'SELECT id, full_name FROM registrations WHERE whatsapp_normalized = ? OR email_normalized = ? LIMIT 1',
      args: [whatsappNormalized, emailNormalized],
    });

    if (existing.rows.length > 0) {
      return json(409, {
        error: 'A registration with this WhatsApp number or email already exists.',
      });
    }

    if (proofOfPaymentUrl.startsWith('data:image/')) {
      try {
        const uploaded = await uploadDataUrlIfR2Configured(
          proofOfPaymentUrl,
          'receipts/registrations',
          proofOfPaymentName || 'registration-receipt.webp',
        );
        proofOfPaymentUrl = uploaded.url;
      } catch (r2Error) {
        console.warn('R2 registration receipt upload failed, storing inline:', r2Error);
      }
    }

    const insertRes = await db.execute({
      sql: `INSERT INTO registrations
            (full_name, whatsapp_number, whatsapp_normalized, email, email_normalized,
             category, sector, chapter, gender, level, medical_issues, delegate_count,
             proof_of_payment_url, proof_of_payment_name, status_or_level, session_preference)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        fullName,
        whatsappNumber,
        whatsappNormalized,
        email,
        emailNormalized,
        category,
        sector,
        chapter,
        gender,
        level,
        medicalIssues,
        delegateCount,
        proofOfPaymentUrl,
        proofOfPaymentName,
        statusOrLevel,
        sessionPreference,
      ],
    });

    return json(201, {
      id: Number(insertRes.lastInsertRowid),
      fullName,
      category,
      eventName: settings ? String(settings.event_name) : 'JAM Summit 2027',
      eventDateWat: settings ? String(settings.event_date_wat) : null,
      venue: settings ? String(settings.venue) : null,
      whatsappGroupUrl: settings ? String(settings.whatsapp_group_url) : '',
    });
  } catch (error) {
    console.error('register error:', error);
    return json(500, { error: 'Unable to complete registration. Please try again.' });
  }
};
