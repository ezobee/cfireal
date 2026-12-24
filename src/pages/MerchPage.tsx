import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { submitPreorder, type PreorderResponse } from '../lib/api';
import { formatNgn, formatWatDate } from '../lib/format';
import { compressImageToWebp } from '../lib/image';
import type { MerchItem } from '../types/site';
import jamsummitLogo from '../assets/jamsummit.png';

const BANK_NAME = 'Guaranty Trust Bank (GTB)';
const ACCOUNT_NAME = 'CFI/Jam Summit';
const ACCOUNT_NUMBER = '0031945047';

export function MerchPage() {
  const { data, cart, addToCart, updateCartQty, removeFromCart, clearCart, cartCount, cartTotalNgn } =
    useSite();
  const { settings, merch } = data;

  const isCutoffPassed =
    Boolean(settings.preorders_closed) ||
    (!Number.isNaN(Date.parse(settings.preorder_cutoff_wat)) &&
      Date.now() > Date.parse(settings.preorder_cutoff_wat));

  const [selectedOptions, setSelectedOptions] = useState<
    Record<number, { size: string; color: string }>
  >({});
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptName, setReceiptName] = useState('');
  const [receiptNote, setReceiptNote] = useState('');
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<PreorderResponse | null>(null);

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_NUMBER);
      setCopiedAcct(true);
      window.setTimeout(() => setCopiedAcct(false), 2000);
    } catch {
      setCopiedAcct(false);
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setReceiptName(file.name);

    if (file.type.startsWith('image/')) {
      setReceiptNote('Compressing receipt to WebP...');
      try {
        const compressed = await compressImageToWebp(file, 960, 0.72);
        setReceiptUrl(compressed.dataUrl);
        setReceiptNote(`Attached: ${file.name} (${compressed.sizeKb} KB WebP)`);
      } catch (err) {
        setReceiptUrl('');
        setReceiptNote(err instanceof Error ? err.message : 'Could not process image.');
      }
    } else if (file.type === 'application/pdf') {
      setReceiptUrl('');
      setReceiptNote(`PDF selected: ${file.name}. Keep a copy ready if requested for verification.`);
    } else {
      setReceiptName('');
      setReceiptUrl('');
      setReceiptNote('Please upload an image (JPG, PNG, WebP) or PDF receipt.');
    }
    e.target.value = '';
  };

  const getOption = (item: MerchItem) => selectedOptions[item.id] ?? { size: '', color: '' };

  const setOption = (itemId: number, patch: Partial<{ size: string; color: string }>) => {
    setSelectedOptions((prev) => ({
      ...prev,
      [itemId]: { ...(prev[itemId] ?? { size: '', color: '' }), ...patch },
    }));
  };

  const handleAdd = (item: MerchItem) => {
    const choice = getOption(item);
    if (!choice.size || !choice.color || isCutoffPassed) return;
    addToCart({
      merchItemId: item.id,
      name: item.name,
      size: choice.size,
      color: choice.color,
      unitPriceNgn: item.price_ngn,
      quantity: 1,
    });
    setDrawerOpen(true);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || cart.length === 0 || isCutoffPassed) return;
    setError('');

    if (!receiptUrl && !receiptName) {
      setError('Please upload your bank transfer receipt before submitting.');
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await submitPreorder({
        buyerName,
        buyerPhone,
        buyerEmail,
        paymentReference,
        paymentReceiptUrl: receiptUrl,
        paymentReceiptName: receiptName,
        items: cart.map((entry) => ({
          merchItemId: entry.merchItemId,
          size: entry.size,
          color: entry.color,
          quantity: entry.quantity,
        })),
      });
      setConfirmation(response);
      setPaymentReference('');
      setReceiptUrl('');
      setReceiptName('');
      setReceiptNote('');
      clearCart();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit preorder.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const visibleMerch = merch.filter((item) => item.is_visible);

  return (
    <div className="min-h-[75vh] bg-cfi-mist pb-20">
      {/* Hard preorder cutoff banner */}
      <div className={isCutoffPassed ? 'bg-slate-900 text-white' : 'cfi-banner-gradient text-white'}>
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-4 py-3.5 text-xs sm:flex-row sm:items-center sm:px-6 sm:text-sm">
          <div className="flex items-center gap-2 font-semibold">
            <Clock className="h-4 w-4 shrink-0 text-blue-200" />
            {isCutoffPassed ? (
              <span>Preorders are closed for {settings.event_name}.</span>
            ) : (
              <span>
                Preorder cutoff: <strong>{formatWatDate(settings.preorder_cutoff_wat)}</strong>
              </span>
            )}
          </div>
          <span className="text-blue-200">Pickup: {settings.pickup_location}</span>
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center rounded-full bg-cfi-ice px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
              Preorder Only
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-cfi-navy sm:text-4xl">
              Official Summit Merch
            </h1>
            <p className="mt-2 max-w-xl text-sm text-slate-600">
              Select a mandatory size and color for each piece. You can add multiple sizes of the
              same item in one order.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="btn-touch inline-flex w-full items-center justify-center gap-2 rounded-full bg-cfi-navy px-6 text-sm font-bold text-white transition hover:bg-cfi-blue sm:w-auto"
          >
            <ShoppingBag className="h-4 w-4" />
            Cart ({cartCount}) • {formatNgn(cartTotalNgn)}
          </button>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleMerch.map((item) => {
            const choice = getOption(item);
            const canAdd = Boolean(choice.size && choice.color) && !isCutoffPassed;

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-cfi-border bg-white shadow-sm"
              >
                <div className="relative flex aspect-[4/3] items-center justify-center bg-gradient-to-br from-cfi-navy to-cfi-royal p-6 text-white">
                  {item.image_url ? (
                    <img
                      src={item.image_url}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center text-center">
                      <img
                        src={jamsummitLogo}
                        alt=""
                        className="mb-2 h-14 w-14 object-contain opacity-90"
                      />
                      <span className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                        {item.category}
                      </span>
                      <p className="mt-0.5 text-base font-extrabold">{item.name}</p>
                    </div>
                  )}
                  {item.is_preorder && (
                    <span className="absolute left-4 top-4 rounded-full bg-white px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-cfi-navy shadow-sm">
                      Preorder
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-lg font-extrabold text-cfi-navy">{item.name}</h2>
                    <span className="shrink-0 text-base font-extrabold text-cfi-blue">
                      {formatNgn(item.price_ngn)}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                    {item.description}
                  </p>
                  <p className="mt-2 text-xs font-medium text-slate-500">
                    Expected pickup: {item.expected_pickup_date}
                  </p>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <label className="block text-xs font-semibold text-slate-700">
                      Size *
                      <select
                        value={choice.size}
                        disabled={isCutoffPassed}
                        onChange={(e) => setOption(item.id, { size: e.target.value })}
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3 text-xs font-medium text-slate-900 focus:border-cfi-blue focus:outline-none"
                      >
                        <option value="">Choose size</option>
                        {item.sizes.map((size) => (
                          <option key={size} value={size}>
                            {size}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block text-xs font-semibold text-slate-700">
                      Color *
                      <select
                        value={choice.color}
                        disabled={isCutoffPassed}
                        onChange={(e) => setOption(item.id, { color: e.target.value })}
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3 text-xs font-medium text-slate-900 focus:border-cfi-blue focus:outline-none"
                      >
                        <option value="">Choose color</option>
                        {item.colors.map((color) => (
                          <option key={color} value={color}>
                            {color}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <button
                    type="button"
                    disabled={!canAdd}
                    onClick={() => handleAdd(item)}
                    className={`mt-5 w-full rounded-full text-sm font-bold transition ${
                      isCutoffPassed
                        ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                        : canAdd
                          ? 'bg-cfi-navy text-white hover:bg-cfi-blue'
                          : 'cursor-not-allowed bg-slate-100 text-slate-400'
                    }`}
                  >
                    {isCutoffPassed ? 'Preorders Closed' : 'Add to Cart'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Mobile-first Cart Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Preorder cart drawer"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-lg font-extrabold text-cfi-navy">Your Preorder Cart</h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                aria-label="Close cart"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-5">
              {confirmation ? (
                <div className="rounded-2xl border border-blue-200 bg-blue-50 p-6 text-center">
                  <CheckCircle2 className="mx-auto h-10 w-10 text-cfi-blue" />
                  <p className="mt-3 text-xs font-bold uppercase tracking-widest text-cfi-blue">
                    Order Received
                  </p>
                  <p className="mt-1 text-3xl font-extrabold text-cfi-navy">
                    {confirmation.orderCode}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    Total: <strong>{formatNgn(confirmation.totalNgn)}</strong> ({confirmation.status})
                  </p>
                  <p className="mt-4 text-xs leading-relaxed text-slate-600">
                    Pickup at <strong>{confirmation.pickupLocation}</strong>
                    <br />
                    {confirmation.pickupWindow}
                  </p>
                  <p className="mt-3 rounded-xl bg-white px-3 py-2 text-xs text-slate-600">
                    {confirmation.sizeChangeNote}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setDrawerOpen(false);
                    }}
                    className="mt-5 w-full rounded-full bg-cfi-navy text-sm font-bold text-white"
                  >
                    Done
                  </button>
                </div>
              ) : cart.length === 0 ? (
                <p className="py-16 text-center text-sm text-slate-500">
                  Your cart is empty. Pick a size and color on any merch card to add it.
                </p>
              ) : (
                <div className="space-y-4">
                  {cart.map((entry) => (
                    <div key={entry.key} className="rounded-2xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-cfi-navy">{entry.name}</p>
                          <p className="text-xs text-slate-500">
                            Size {entry.size} • {entry.color}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(entry.key)}
                          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="mt-3 flex items-center justify-between">
                        <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 p-1">
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, entry.quantity - 1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                            aria-label="Decrease quantity"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-6 text-center text-xs font-bold">
                            {entry.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(entry.key, entry.quantity + 1)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100"
                            aria-label="Increase quantity"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <span className="text-sm font-extrabold text-cfi-navy">
                          {formatNgn(entry.unitPriceNgn * entry.quantity)}
                        </span>
                      </div>
                    </div>
                  ))}

                  <form id="preorder-form" onSubmit={handleCheckout} className="space-y-3 pt-4">
                    <h3 className="text-sm font-bold text-cfi-navy">Buyer Details</h3>
                    <input
                      type="text"
                      required
                      placeholder="Full name"
                      value={buyerName}
                      onChange={(e) => setBuyerName(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm focus:border-cfi-blue focus:outline-none"
                    />
                    <input
                      type="tel"
                      required
                      placeholder="WhatsApp phone number"
                      value={buyerPhone}
                      onChange={(e) => setBuyerPhone(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm focus:border-cfi-blue focus:outline-none"
                    />
                    <input
                      type="email"
                      required
                      placeholder="Email address"
                      value={buyerEmail}
                      onChange={(e) => setBuyerEmail(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm focus:border-cfi-blue focus:outline-none"
                    />
                    <input
                      type="text"
                      placeholder="Transfer sender name / ref (optional)"
                      value={paymentReference}
                      onChange={(e) => setPaymentReference(e.target.value)}
                      className="min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm focus:border-cfi-blue focus:outline-none"
                    />

                    {/* Bank Transfer Payment Details */}
                    <div className="rounded-2xl bg-cfi-navy p-4 text-white">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-blue-200">
                        Bank Transfer Payment
                      </p>
                      <p className="mt-1 text-sm font-extrabold">{BANK_NAME}</p>
                      <p className="text-xs text-blue-100">{ACCOUNT_NAME}</p>
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2">
                        <span className="text-lg font-extrabold tracking-wider">
                          {ACCOUNT_NUMBER}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyAccount}
                          className="inline-link inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full bg-white px-3 text-[11px] font-bold text-cfi-navy hover:bg-blue-50"
                        >
                          {copiedAcct ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                          {copiedAcct ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] text-blue-100">
                        Transfer <strong>{formatNgn(cartTotalNgn)}</strong>, then upload your
                        receipt below. Your order stays <strong>PENDING</strong> until verified by
                        admin.
                      </p>
                    </div>

                    {/* Receipt Upload */}
                    <div className="rounded-2xl border border-dashed border-cfi-blue/40 bg-cfi-mist p-3.5">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs font-bold text-cfi-navy">Payment Receipt *</p>
                        <label className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[11px] font-bold text-cfi-blue shadow-sm ring-1 ring-slate-200 hover:bg-cfi-ice">
                          <Upload className="h-3.5 w-3.5" />
                          {receiptName ? 'Replace' : 'Upload Receipt'}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={handleReceiptUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {receiptNote && (
                        <p className="mt-2 text-[11px] font-semibold text-cfi-blue">
                          {receiptNote}
                        </p>
                      )}
                      {receiptUrl && (
                        <img
                          src={receiptUrl}
                          alt="Payment receipt preview"
                          className="mt-2.5 max-h-32 rounded-xl border border-slate-200 object-contain"
                        />
                      )}
                    </div>
                    {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
                  </form>
                </div>
              )}
            </div>

            {!confirmation && cart.length > 0 && (
              <div className="border-t border-slate-200 px-5 py-4">
                <div className="mb-3 flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-600">Total</span>
                  <span className="text-lg font-extrabold text-cfi-navy">
                    {formatNgn(cartTotalNgn)}
                  </span>
                </div>
                <button
                  type="submit"
                  form="preorder-form"
                  disabled={isSubmitting || isCutoffPassed}
                  className="w-full rounded-full bg-cfi-navy text-sm font-bold text-white transition hover:bg-cfi-blue disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isCutoffPassed
                    ? 'Preorders Closed'
                    : isSubmitting
                      ? 'Submitting...'
                      : 'Submit Order & Receipt'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
