import type { Handler } from '@netlify/functions';
import { ensureSchemaUpToDate, getDb, isDatabaseConfigured } from './lib/db';
import { handleOptions, json, parseJsonBody } from './lib/http';
import { uploadDataUrlIfR2Configured } from './lib/r2';
import {
  cleanText,
  formatOrderCode,
  isPastWatTimestamp,
  isValidEmail,
  normalizePhone,
} from './lib/validation';

interface PreorderItemInput {
  merchItemId: number;
  size: string;
  color: string;
  quantity: number;
}

interface PreorderPayload {
  buyerName?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  paymentReference?: string;
  paymentReceiptUrl?: string;
  paymentReceiptName?: string;
  items?: PreorderItemInput[];
}

function sanitizeReceiptUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    /^data:image\/(webp|jpeg|jpg|png);base64,[A-Za-z0-9+/=]+$/.test(trimmed)
  ) {
    return trimmed.length <= 420_000 ? trimmed : '';
  }
  return '';
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const body = parseJsonBody<PreorderPayload>(event);
  if (!body) return json(400, { error: 'Invalid JSON request body.' });

  const buyerName = cleanText(body.buyerName, 120);
  const buyerPhone = cleanText(body.buyerPhone, 30);
  const buyerEmail = cleanText(body.buyerEmail, 160);
  const paymentReference = cleanText(body.paymentReference, 120);
  const paymentReceiptName = cleanText(body.paymentReceiptName, 180);
  let paymentReceiptUrl = sanitizeReceiptUrl(body.paymentReceiptUrl);
  const items = Array.isArray(body.items) ? body.items : [];

  if (!buyerName || !buyerPhone || !buyerEmail) {
    return json(400, { error: 'Name, phone number, and email are required.' });
  }
  if (!isValidEmail(buyerEmail)) {
    return json(400, { error: 'Please enter a valid email address.' });
  }
  if (items.length === 0) {
    return json(400, { error: 'Your cart is empty.' });
  }
  if (!paymentReceiptUrl && !paymentReceiptName) {
    return json(400, {
      error: 'Please upload your bank transfer receipt so the admin can verify your payment.',
    });
  }

  if (!isDatabaseConfigured()) {
    return json(503, { error: 'Database not configured.' });
  }

  try {
    const db = getDb();
    await ensureSchemaUpToDate(db);

    // Enforce global switch and WAT cutoff date server-side
    const settingsRes = await db.execute(
      'SELECT preorders_closed, preorder_cutoff_wat, pickup_location, pickup_window, merch_contact_whatsapp FROM site_settings WHERE id = 1',
    );
    const settings = settingsRes.rows[0];
    if (
      settings &&
      (Number(settings.preorders_closed) === 1 ||
        isPastWatTimestamp(String(settings.preorder_cutoff_wat)))
    ) {
      return json(403, { error: 'Preorders are now closed for this edition.' });
    }

    // Re-price strictly from the database to prevent client tampering
    const merchRes = await db.execute('SELECT id, name, price_ngn, is_visible FROM merch_items');
    const merchMap = new Map<number, { name: string; price: number }>();
    for (const row of merchRes.rows) {
      if (Number(row.is_visible) === 1) {
        merchMap.set(Number(row.id), {
          name: String(row.name),
          price: Number(row.price_ngn),
        });
      }
    }

    let totalNgn = 0;
    const normalizedItems: Array<{
      merchItemId: number;
      itemName: string;
      size: string;
      color: string;
      unitPriceNgn: number;
      quantity: number;
    }> = [];

    for (const rawItem of items) {
      const itemId = Number(rawItem.merchItemId);
      const qty = Math.max(0, Math.floor(Number(rawItem.quantity)));
      const size = cleanText(rawItem.size, 30);
      const color = cleanText(rawItem.color, 40);
      const dbItem = merchMap.get(itemId);

      if (!dbItem || qty <= 0 || !size || !color) {
        return json(400, {
          error: 'Every cart item must include a valid product, size, color, and quantity.',
        });
      }

      totalNgn += dbItem.price * qty;
      normalizedItems.push({
        merchItemId: itemId,
        itemName: dbItem.name,
        size,
        color,
        unitPriceNgn: dbItem.price,
        quantity: qty,
      });
    }

    // Orders remain PENDING until an admin verifies the uploaded bank transfer receipt
    // and marks the order PAID (only PAID, READY, and PICKED UP count in batch totals).
    const initialStatus = 'PENDING';
    const tempCode = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    const insertSql = `INSERT INTO preorder_orders
      (order_code, buyer_name, buyer_phone, buyer_phone_normalized, buyer_email, total_ngn,
       payment_method, payment_reference, payment_receipt_url, payment_receipt_name, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    if (paymentReceiptUrl.startsWith('data:image/')) {
      try {
        const uploaded = await uploadDataUrlIfR2Configured(
          paymentReceiptUrl,
          'receipts/merch',
          paymentReceiptName || 'merch-receipt.webp',
        );
        paymentReceiptUrl = uploaded.url;
      } catch (r2Error) {
        console.warn('R2 merch receipt upload failed, storing inline:', r2Error);
      }
    }

    let orderInsert;
    try {
      orderInsert = await db.execute({
        sql: insertSql,
        args: [
          tempCode,
          buyerName,
          buyerPhone,
          normalizePhone(buyerPhone),
          buyerEmail,
          totalNgn,
          'BANK_TRANSFER',
          paymentReference || 'BANK_TRANSFER',
          paymentReceiptUrl,
          paymentReceiptName,
          initialStatus,
        ],
      });
    } catch (insertError) {
      const msg = insertError instanceof Error ? insertError.message.toLowerCase() : '';
      // Fallback for older Turso tables created with CHECK (payment_method IN ('PAYSTACK', 'WHATSAPP'))
      if (msg.includes('constraint') && msg.includes('payment_method')) {
        orderInsert = await db.execute({
          sql: insertSql,
          args: [
            tempCode,
            buyerName,
            buyerPhone,
            normalizePhone(buyerPhone),
            buyerEmail,
            totalNgn,
            'WHATSAPP',
            paymentReference || 'BANK_TRANSFER',
            paymentReceiptUrl,
            paymentReceiptName,
            initialStatus,
          ],
        });
      } else {
        throw insertError;
      }
    }

    const orderId = Number(orderInsert.lastInsertRowid);
    const orderCode = formatOrderCode(orderId);

    await db.execute({
      sql: 'UPDATE preorder_orders SET order_code = ? WHERE id = ?',
      args: [orderCode, orderId],
    });

    for (const line of normalizedItems) {
      await db.execute({
        sql: `INSERT INTO preorder_order_items
              (order_id, merch_item_id, item_name, size, color, unit_price_ngn, quantity)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          orderId,
          line.merchItemId,
          line.itemName,
          line.size,
          line.color,
          line.unitPriceNgn,
          line.quantity,
        ],
      });
    }

    return json(201, {
      orderCode,
      totalNgn,
      status: initialStatus,
      pickupLocation: settings ? String(settings.pickup_location) : '',
      pickupWindow: settings ? String(settings.pickup_window) : '',
      merchContactWhatsapp: settings ? String(settings.merch_contact_whatsapp) : '',
      sizeChangeNote:
        'Your transfer receipt is pending admin verification. Once approved, your order moves to PAID and enters the print batch. For size changes, contact the merch lead before the cutoff date.',
    });
  } catch (error) {
    console.error('preorders error:', error);
    return json(500, { error: 'Unable to save preorder. Please try again.' });
  }
};
