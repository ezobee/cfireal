import type { Handler } from '@netlify/functions';
import { getDb, isDatabaseConfigured } from './lib/db';
import { handleOptions, json, parseJsonBody } from './lib/http';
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
  paymentMethod?: 'PAYSTACK' | 'WHATSAPP';
  paymentReference?: string;
  items?: PreorderItemInput[];
}

export const handler: Handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return handleOptions();
  if (event.httpMethod !== 'POST') return json(405, { error: 'Method not allowed' });

  const body = parseJsonBody<PreorderPayload>(event);
  if (!body) return json(400, { error: 'Invalid JSON request body.' });

  const buyerName = cleanText(body.buyerName, 120);
  const buyerPhone = cleanText(body.buyerPhone, 30);
  const buyerEmail = cleanText(body.buyerEmail, 160);
  const paymentMethod = body.paymentMethod === 'WHATSAPP' ? 'WHATSAPP' : 'PAYSTACK';
  const paymentReference = cleanText(body.paymentReference, 120);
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

  if (!isDatabaseConfigured()) {
    return json(503, { error: 'Database not configured.' });
  }

  try {
    const db = getDb();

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
        return json(400, { error: 'Every cart item must include a valid product, size, color, and quantity.' });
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

    // Pay-to-confirm: only mark PAID once verified via Paystack secret key.
    // Starter leaves status as PENDING until Paystack verification endpoint is wired.
    const initialStatus = 'PENDING';
    const tempCode = `TMP-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const orderInsert = await db.execute({
      sql: `INSERT INTO preorder_orders
            (order_code, buyer_name, buyer_phone, buyer_phone_normalized, buyer_email, total_ngn, payment_method, payment_reference, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        tempCode,
        buyerName,
        buyerPhone,
        normalizePhone(buyerPhone),
        buyerEmail,
        totalNgn,
        paymentMethod,
        paymentReference || null,
        initialStatus,
      ],
    });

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
        'To request a size change, message the merch lead before the preorder cutoff date.',
    });
  } catch (error) {
    console.error('preorders error:', error);
    return json(500, { error: 'Unable to save preorder. Please try again.' });
  }
};
