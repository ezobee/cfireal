import { useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { submitRegistration, type RegisterResponse, type RegistrationCategory } from '../lib/api';
import { compressImageToWebp } from '../lib/image';
import { formatWatDate } from '../lib/format';

const OFFICIAL_FORM_URL = 'https://forms.gle/SuuSmS3HFbaPuQak7';
const VOLUNTEER_FORM_URL = 'https://forms.gle/ESeK8DMHhtu5QiVj6';
const REG_EMAIL = 'cfijamsummitreg@gmail.com';
const REG_PHONES = ['09133829550', '08162237913'];
const BANK_NAME = 'Guaranty Trust Bank (GTB)';
const ACCOUNT_NAME = 'CFI/Jam Summit';
const ACCOUNT_NUMBER = '0031945047';

const CATEGORIES: Array<{
  id: RegistrationCategory;
  label: string;
  shortLabel: string;
  fee: string;
  note: string;
}> = [
  {
    id: 'UNDERGRADUATE',
    label: 'Undergraduate (Single Reg.)',
    shortLabel: 'Undergraduate',
    fee: '₦3,000',
    note: 'Single registration for current students in tertiary institutions.',
  },
  {
    id: 'ALUMNI',
    label: 'Alumni',
    shortLabel: 'Alumni',
    fee: '₦7,000',
    note: 'For CFi graduates, mentors, and senior friends returning for the summit.',
  },
  {
    id: 'NON-CFITE',
    label: 'Non-CFite',
    shortLabel: 'Non-CFite',
    fee: '₦3,000',
    note: 'Open to friends, guests, and young believers outside CFi chapters.',
  },
  {
    id: 'BULK',
    label: 'Bulk Registration (Undergraduate)',
    shortLabel: 'Bulk (Reps)',
    fee: '₦3,000 / delegate',
    note: 'Strictly for official chapter registration representatives (e.g. 200 delegates – ₦600,000).',
  },
];

const LEVELS = ['100', '200', '300', '400', '500', '600'] as const;

const COVERAGE_ITEMS = [
  'Access to all JAM Summit sessions',
  'Accommodation',
  'Summit Materials',
  'Worship experiences',
  'Teaching sessions',
  'Activities and other experiences',
];

const FAQ_ITEMS = [
  {
    q: 'Who can attend JAM Summit 2027?',
    a: 'Students & youths, CFi alumni, and friends of CFi are all welcome to register and attend.',
  },
  {
    q: 'Do I have to be a CFi member?',
    a: 'No. Non-CFites and guests from other fellowships or denominations can register under the Non-CFite category.',
  },
  {
    q: 'Where is JAM Summit 2027 holding?',
    a: 'Our campus and summit venue details are shared with registered delegates. Check the venue card on this page for the latest confirmed location and directions.',
  },
  {
    q: 'When is JAM Summit 2027?',
    a: 'March 23 – March 28, 2027 (all session times listed in WAT / UTC+1).',
  },
  {
    q: 'How much is registration?',
    a: 'Per the official registration form: Undergraduate (Single Reg.) ₦3,000, Non-CFite ₦3,000, Bulk Undergraduate ₦3,000 per delegate, and Alumni ₦7,000. Pay via bank transfer to GTB 0031945047 (CFI/Jam Summit) and attach your proof of payment.',
  },
  {
    q: 'What does registration cover?',
    a: 'Access to all JAM Summit sessions, accommodation, summit materials, worship experiences, teaching sessions, activities, and other experiences.',
  },
  {
    q: 'Can I attend with friends?',
    a: 'Yes. Bring your friends along — they can register individually under Undergraduate, Non-CFite, or Alumni, or your chapter rep can submit a Bulk Registration.',
  },
];

export function RegisterPage() {
  const { data } = useSite();
  const { settings } = data;
  const isClosed = !settings.registration_open;

  const [category, setCategory] = useState<RegistrationCategory>('UNDERGRADUATE');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [sector, setSector] = useState('');
  const [chapter, setChapter] = useState('');
  const [gender, setGender] = useState<'Female' | 'Male' | ''>('');
  const [level, setLevel] = useState('');
  const [medicalIssues, setMedicalIssues] = useState('');
  const [delegateCount, setDelegateCount] = useState('');
  const [bulkQuantity, setBulkQuantity] = useState('');
  const [copiedBulkTotal, setCopiedBulkTotal] = useState(false);
  const [proofUrl, setProofUrl] = useState('');
  const [proofName, setProofName] = useState('');
  const [proofNote, setProofNote] = useState('');
  const [copiedAcct, setCopiedAcct] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmation, setConfirmation] = useState<RegisterResponse | null>(null);

  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? CATEGORIES[0];

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(ACCOUNT_NUMBER);
      setCopiedAcct(true);
      window.setTimeout(() => setCopiedAcct(false), 2000);
    } catch {
      setCopiedAcct(false);
    }
  };

  const handleProofUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setProofName(file.name);

    if (file.type.startsWith('image/')) {
      setProofNote('Compressing receipt to WebP...');
      try {
        const compressed = await compressImageToWebp(file, 960, 0.72);
        setProofUrl(compressed.dataUrl);
        setProofNote(`Attached: ${file.name} (${compressed.sizeKb} KB WebP)`);
      } catch (err) {
        setProofUrl('');
        setProofNote(err instanceof Error ? err.message : 'Could not process image.');
      }
    } else if (file.type === 'application/pdf') {
      setProofUrl('');
      setProofNote(
        `PDF selected: ${file.name}. Keep a copy ready to upload on the official Google Form if requested by the registration desk.`,
      );
    } else {
      setProofName('');
      setProofUrl('');
      setProofNote('Please upload an image (JPG, PNG, WebP) or PDF receipt.');
    }
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || isClosed) return;
    setError('');

    if (!proofUrl && !proofName) {
      setError('Please upload your Proof of Payment receipt before submitting.');
      return;
    }

    setIsSubmitting(true);

    const statusOrLevel =
      category === 'UNDERGRADUATE'
        ? `${level}L — ${chapter}`
        : category === 'BULK'
          ? `Bulk Rep — ${chapter}${delegateCount ? ` (${delegateCount})` : ''}`
          : category === 'ALUMNI'
            ? 'Alumni'
            : 'Non-CFite';

    try {
      const response = await submitRegistration({
        category,
        fullName,
        whatsappNumber,
        email,
        sector: category === 'UNDERGRADUATE' || category === 'BULK' ? sector : '',
        chapter: category === 'UNDERGRADUATE' || category === 'BULK' ? chapter : '',
        gender: category === 'BULK' ? '' : gender,
        level: category === 'UNDERGRADUATE' ? level : '',
        medicalIssues: category === 'BULK' ? '' : medicalIssues,
        delegateCount: category === 'BULK' ? delegateCount : '',
        proofOfPaymentUrl: proofUrl,
        proofOfPaymentName: proofName,
        statusOrLevel,
        sessionPreference: `JAM Summit 2027 — ${activeCategory.label}`,
      });
      setConfirmation(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const downloadIcs = () => {
    const startDate = new Date(settings.event_date_wat);
    if (Number.isNaN(startDate.getTime())) return;
    const endDate = new Date('2027-03-28T14:00:00+01:00');
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//CFI//JAMSUMMIT//EN',
      'BEGIN:VEVENT',
      `DTSTART:${fmt(startDate)}`,
      `DTEND:${fmt(endDate)}`,
      `SUMMARY:${settings.event_name}`,
      `LOCATION:${settings.venue}`,
      `DESCRIPTION:${settings.jamsummit_eyebrow} — ${settings.event_theme}`,
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jamsummit-2027.ics';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-cfi-mist py-12 sm:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mb-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <span className="inline-flex items-center rounded-full bg-cfi-ice px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
              JAM Summit 2027 • Call of Duty
            </span>
            <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-cfi-navy sm:text-5xl">
              Summit <span className="font-serif-italic font-semibold text-cfi-blue">Registration.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
              March 23 – March 28, 2027. Complete your registration below or submit directly on the
              official Google Form. Your confirmation email validates your registration.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={OFFICIAL_FORM_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-touch inline-flex items-center gap-2 rounded-full bg-cfi-navy px-5 text-xs font-bold text-white transition hover:bg-cfi-blue"
            >
              Official Google Form
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <a
              href={VOLUNTEER_FORM_URL}
              target="_blank"
              rel="noreferrer"
              className="btn-touch inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-xs font-bold text-cfi-navy transition hover:border-cfi-blue"
            >
              Volunteer Form
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Registration Form */}
          <div className="rounded-3xl border border-cfi-border bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
            {confirmation ? (
              <div className="py-6 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-cfi-blue" />
                <h2 className="mt-4 text-2xl font-extrabold text-cfi-navy">
                  Congratulations, {confirmation.fullName}!
                </h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-600">
                  You just got registered for the summit of your life. You will be receiving a mail
                  from us when the summit is close. Please note, your confirmation email validates
                  your registration. See you at Jam Summit 2027.
                </p>
                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={downloadIcs}
                    className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-200 bg-white px-6 text-sm font-bold text-cfi-navy hover:border-cfi-blue"
                  >
                    <Calendar className="h-4 w-4 text-cfi-blue" />
                    Add to Calendar
                  </button>
                  <a
                    href={confirmation.whatsappGroupUrl || settings.whatsapp_group_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-touch inline-flex items-center justify-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white hover:bg-cfi-navy"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Join WhatsApp Group
                  </a>
                </div>
              </div>
            ) : (
              <>
                <h2 className="text-xl font-extrabold text-cfi-navy">
                  Select Registration Category
                </h2>
                <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {CATEGORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={`rounded-2xl border px-3 py-2.5 text-left transition ${
                        category === item.id
                          ? 'border-cfi-royal bg-cfi-royal text-white shadow-sm'
                          : 'border-slate-200 bg-cfi-mist text-cfi-navy hover:border-cfi-blue'
                      }`}
                    >
                      <span className="block text-xs font-extrabold leading-tight">
                        {item.shortLabel}
                      </span>
                      <span
                        className={`mt-1 block text-[11px] font-semibold ${
                          category === item.id ? 'text-blue-100' : 'text-cfi-blue'
                        }`}
                      >
                        {item.fee}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 rounded-2xl border border-cfi-ice bg-cfi-mist p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-cfi-navy">
                      {activeCategory.label}
                    </p>
                    <span className="rounded-full bg-cfi-ice px-3 py-0.5 text-xs font-extrabold text-cfi-blue">
                      {activeCategory.fee}
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {activeCategory.note}
                  </p>
                </div>

                {isClosed ? (
                  <p className="mt-8 rounded-2xl bg-slate-100 p-5 text-sm font-semibold text-slate-700">
                    Registration is currently closed. Check back soon or follow @cfi_jamsummit for
                    updates.
                  </p>
                ) : (
                  <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <label className="block text-xs font-semibold text-slate-700">
                        {category === 'BULK' ? 'Name of Registration Rep *' : 'Full Name *'}
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder={
                            category === 'BULK'
                              ? 'Official chapter rep full name'
                              : 'Enter your full name'
                          }
                          className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-4 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                        />
                      </label>
                      <label className="block text-xs font-semibold text-slate-700">
                        {category === 'BULK' ? 'Rep Email (for confirmation) *' : 'Email Address *'}
                        <input
                          type="email"
                          required
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-4 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                        />
                      </label>
                    </div>

                    <label className="block text-xs font-semibold text-slate-700">
                      {category === 'BULK' ? 'Rep Phone / WhatsApp Number *' : 'Phone / WhatsApp Number *'}
                      <input
                        type="tel"
                        required
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="0800 000 0000"
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-4 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                      />
                    </label>

                    {(category === 'UNDERGRADUATE' || category === 'BULK') && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        <label className="block text-xs font-semibold text-slate-700">
                          {category === 'UNDERGRADUATE' ? 'Sector *' : 'Sector (optional)'}
                          <input
                            type="text"
                            required={category === 'UNDERGRADUATE'}
                            value={sector}
                            onChange={(e) => setSector(e.target.value)}
                            placeholder="e.g. Benin Sector"
                            className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-4 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                          />
                        </label>
                        <label className="block text-xs font-semibold text-slate-700">
                          Chapter *
                          <input
                            type="text"
                            required
                            value={chapter}
                            onChange={(e) => setChapter(e.target.value)}
                            placeholder="e.g. UNIBEN / Ekehuan"
                            className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-4 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                          />
                        </label>
                      </div>
                    )}

                    {category === 'BULK' && (() => {
                      const parsedCount = Math.max(0, Math.floor(Number(bulkQuantity) || 0));
                      const totalNgn = parsedCount * 3000;
                      const formattedTotal = `₦${totalNgn.toLocaleString('en-NG')}`;
                      return (
                        <div className="rounded-2xl border border-cfi-ice bg-cfi-mist p-4">
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                            <label className="block flex-1 text-xs font-semibold text-slate-700">
                              Number of Delegates (₦3,000 each)
                              <input
                                type="number"
                                min={1}
                                max={2000}
                                value={bulkQuantity}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setBulkQuantity(raw);
                                  const n = Math.max(0, Math.floor(Number(raw) || 0));
                                  setDelegateCount(
                                    n > 0
                                      ? `${n} delegates - ₦${(n * 3000).toLocaleString('en-NG')}`
                                      : '',
                                  );
                                }}
                                placeholder="e.g. 50"
                                className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 tabular-nums focus:border-cfi-blue focus:outline-none"
                              />
                            </label>
                            <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 sm:min-w-[210px]">
                              <div>
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  Total Transfer
                                </p>
                                <p className="text-lg font-extrabold text-cfi-navy tabular-nums">
                                  {formattedTotal}
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={totalNgn <= 0}
                                onClick={async () => {
                                  try {
                                    await navigator.clipboard.writeText(String(totalNgn));
                                    setCopiedBulkTotal(true);
                                    window.setTimeout(() => setCopiedBulkTotal(false), 1800);
                                  } catch {
                                    setCopiedBulkTotal(false);
                                  }
                                }}
                                className="inline-link inline-flex min-h-9 items-center gap-1 rounded-full bg-cfi-ice px-3 text-[11px] font-bold text-cfi-blue disabled:opacity-40"
                              >
                                {copiedBulkTotal ? (
                                  <Check className="h-3 w-3" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                {copiedBulkTotal ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>
                          {parsedCount > 0 && (
                            <p className="mt-2 text-[11px] font-medium text-slate-600 tabular-nums">
                              {parsedCount} delegates × ₦3,000 = <strong>{formattedTotal}</strong>
                              . Transfer this exact amount to GTB {ACCOUNT_NUMBER}.
                            </p>
                          )}
                        </div>
                      );
                    })()}

                    {category !== 'BULK' && (
                      <fieldset>
                        <legend className="text-xs font-semibold text-slate-700">Gender *</legend>
                        <div className="mt-2 flex flex-wrap gap-3">
                          {(['Female', 'Male'] as const).map((opt) => (
                            <label
                              key={opt}
                              className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 text-xs font-bold transition ${
                                gender === opt
                                  ? 'border-cfi-royal bg-cfi-ice text-cfi-navy'
                                  : 'border-slate-200 bg-cfi-mist text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="gender"
                                required
                                value={opt}
                                checked={gender === opt}
                                onChange={() => setGender(opt)}
                                className="accent-cfi-royal"
                              />
                              {opt}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}

                    {category === 'UNDERGRADUATE' && (
                      <fieldset>
                        <legend className="text-xs font-semibold text-slate-700">Level *</legend>
                        <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                          {LEVELS.map((lvl) => (
                            <label
                              key={lvl}
                              className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition ${
                                level === lvl
                                  ? 'border-cfi-royal bg-cfi-ice text-cfi-navy'
                                  : 'border-slate-200 bg-cfi-mist text-slate-700'
                              }`}
                            >
                              <input
                                type="radio"
                                name="level"
                                required
                                value={lvl}
                                checked={level === lvl}
                                onChange={() => setLevel(lvl)}
                                className="sr-only"
                              />
                              {lvl}L
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}

                    {category !== 'BULK' && (
                      <label className="block text-xs font-semibold text-slate-700">
                        Medical Issues (optional)
                        <textarea
                          rows={2}
                          value={medicalIssues}
                          onChange={(e) => setMedicalIssues(e.target.value)}
                          placeholder="Let our Medical team know about allergies or conditions to prepare for."
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-cfi-mist p-3 text-sm text-slate-900 focus:border-cfi-blue focus:outline-none"
                        />
                      </label>
                    )}

                    {/* Proof of Payment Upload */}
                    <div className="rounded-2xl border border-dashed border-cfi-blue/40 bg-cfi-mist p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-xs font-bold text-cfi-navy">
                            Proof of Payment Receipt *
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-500">
                            Transfer {activeCategory.fee} to GTB {ACCOUNT_NUMBER} ({ACCOUNT_NAME}),
                            then attach your screenshot (auto-compressed to WebP) or PDF.
                          </p>
                        </div>
                        <label className="btn-touch inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-4 text-xs font-bold text-cfi-blue shadow-sm ring-1 ring-slate-200 transition hover:bg-cfi-ice">
                          <Upload className="h-3.5 w-3.5" />
                          {proofName ? 'Replace File' : 'Upload Receipt'}
                          <input
                            type="file"
                            accept="image/*,application/pdf"
                            onChange={handleProofUpload}
                            className="sr-only"
                          />
                        </label>
                      </div>
                      {proofNote && (
                        <p className="mt-2 text-[11px] font-semibold text-cfi-blue">{proofNote}</p>
                      )}
                      {proofUrl && (
                        <img
                          src={proofUrl}
                          alt="Proof of payment preview"
                          className="mt-3 max-h-36 rounded-xl border border-slate-200 object-contain"
                        />
                      )}
                    </div>

                    {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full rounded-full bg-cfi-royal text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-cfi-navy disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmitting ? 'Submitting...' : 'Complete Registration →'}
                    </button>

                    <p className="text-center text-[11px] text-slate-500">
                      Prefer Google Forms?{' '}
                      <a
                        href={OFFICIAL_FORM_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="font-bold text-cfi-blue underline underline-offset-4"
                      >
                        Register via official Google Form
                      </a>
                    </p>
                  </form>
                )}
              </>
            )}
          </div>

          {/* Right Sidebar: Bank Transfer + Coverage + Contact */}
          <aside className="space-y-5 lg:col-span-5">
            <div className="cfi-hero-gradient rounded-3xl p-6 text-white shadow-lg sm:p-7">
              <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                Payment Details (Bank Transfer)
              </p>
              <h2 className="mt-2 text-2xl font-extrabold">{BANK_NAME}</h2>
              <div className="mt-5 space-y-3 rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                    Account Name
                  </p>
                  <p className="text-sm font-bold">{ACCOUNT_NAME}</p>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200">
                      Account Number
                    </p>
                    <p className="text-2xl font-extrabold tracking-wider">{ACCOUNT_NUMBER}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyAccount}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-cfi-navy hover:bg-blue-50"
                  >
                    {copiedAcct ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedAcct ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>
              <p className="mt-4 text-xs leading-relaxed text-blue-100">
                Fees: Undergraduate / Non-CFite / Bulk <strong>₦3,000</strong> per delegate •
                Alumni <strong>₦7,000</strong>. Upload your transfer receipt in the form to complete
                registration.
              </p>
            </div>

            <div className="rounded-3xl border border-cfi-border bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 text-cfi-blue">
                <ShieldCheck className="h-4 w-4" />
                <p className="text-xs font-bold uppercase tracking-widest">
                  What Registration Covers
                </p>
              </div>
              <ul className="mt-4 space-y-2 text-sm text-slate-700">
                {COVERAGE_ITEMS.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-cfi-border bg-white p-6 shadow-sm">
              <p className="text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
                Registration Desk &amp; Info
              </p>
              <div className="mt-4 space-y-4 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
                  <div>
                    <p className="font-bold text-cfi-navy">Venue &amp; Dates</p>
                    <p className="text-xs text-slate-600">{settings.venue}</p>
                    <p className="mt-0.5 text-xs font-semibold text-cfi-blue">
                      {formatWatDate(settings.event_date_wat)} • March 23–28, 2027
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
                  <div>
                    <p className="font-bold text-cfi-navy">Registration Email</p>
                    <a
                      href={`mailto:${REG_EMAIL}`}
                      className="break-all text-xs text-cfi-blue underline underline-offset-4"
                    >
                      {REG_EMAIL}
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
                  <div>
                    <p className="font-bold text-cfi-navy">Call / Helpdesk</p>
                    <p className="text-xs text-slate-600">
                      {REG_PHONES.join(' • ')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* 7-Item JAM Summit 2027 FAQ */}
        <section className="mt-14">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
              Frequently Asked Questions
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
              Everything You Need to Know
            </h2>
          </div>
          <div className="mt-6 grid gap-3 md:grid-cols-2">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl border border-cfi-border bg-white shadow-sm"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm font-extrabold text-cfi-navy"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-cfi-blue transition ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="border-t border-slate-100 px-5 py-3.5 text-sm leading-relaxed text-slate-600">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
