import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Download,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import {
  fetchAdminOverview,
  saveAdminCopy,
  saveAdminExecutive,
  saveAdminMerch,
  saveAdminSettings,
  updateOrderStatus,
} from '../lib/api';
import { formatNgn } from '../lib/format';
import { ImageField } from '../components/ImageField';
import { VideoField } from '../components/VideoField';
import { AdminMediaFoldersTab } from '../components/AdminMediaFoldersTab';
import { AdminHeroSlidesEditor } from '../components/AdminHeroSlidesEditor';
import { AdminLoginScreen } from '../components/AdminLoginScreen';
import type {
  BatchSummaryRow,
  Executive,
  MediaAlbum,
  MerchItem,
  PreorderOrderSummary,
  SiteSettings,
} from '../types/site';
import cfiLogo from '../assets/cfi-logo.png';
import jamsummitLogo from '../assets/jamsummit.png';
import jamsummitHeroVideo from '../assets/jamsummit-hero.mp4';
import freshersFallback1 from '../assets/freshers/freshers-1.jpg';
import freshersFallback2 from '../assets/freshers/freshers-2.jpg';
import freshersFallback3 from '../assets/freshers/freshers-3.jpg';

const ADMIN_TABS = [
  'Pages & Copy',
  'JAMSUMMIT Hero',
  'Preorder Merch',
  'Executives',
  'Event Settings',
  'Orders & Batching',
  'Media Folders',
  'Registrations',
] as const;

type AdminTab = (typeof ADMIN_TABS)[number];

const EMPTY_MERCH_DRAFT: MerchItem = {
  id: 0,
  slug: '',
  name: '',
  category: 'Shirts',
  description: '',
  price_ngn: 8500,
  sizes: ['S', 'M', 'L', 'XL', 'XXL'],
  colors: ['Navy', 'Royal Blue', 'White'],
  image_url: '',
  expected_pickup_date: 'March 18, 2027',
  is_preorder: true,
  is_visible: true,
  sort_order: 1,
};

const EMPTY_EXEC_DRAFT: Executive = {
  id: 0,
  name: '',
  role: '',
  bio: '',
  photo_url: '',
  contact_url: '',
  sort_order: 1,
  is_visible: true,
};

export function AdminPage() {
  const {
    data,
    isUsingFallback,
    refresh,
    applyLocalSettings,
    applyLocalCopy,
  } = useSite();

  const ADMIN_SESSION_KEY = 'cfi_admin_token';
  const [token, setToken] = useState('');
  const [connected, setConnected] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [authError, setAuthError] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('Pages & Copy');
  const [statusMessage, setStatusMessage] = useState('');
  const [statusIsError, setStatusIsError] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const showStatus = (msg: string, isError = false) => {
    setStatusMessage(msg);
    setStatusIsError(isError);
  };

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(data.settings);
  const [copyDraft, setCopyDraft] = useState<Record<string, string>>(data.copy);
  const [adminMerch, setAdminMerch] = useState<MerchItem[]>([]);
  const [adminExecutives, setAdminExecutives] = useState<Executive[]>([]);
  const [adminAlbums, setAdminAlbums] = useState<MediaAlbum[]>([]);
  const [orders, setOrders] = useState<PreorderOrderSummary[]>([]);
  const [batchSummary, setBatchSummary] = useState<BatchSummaryRow[]>([]);
  const [registrations, setRegistrations] = useState<Array<Record<string, unknown>>>([]);
  const [orderSearch, setOrderSearch] = useState('');

  // Merch create/edit state
  const [merchDraft, setMerchDraft] = useState<MerchItem>(EMPTY_MERCH_DRAFT);
  const [merchSizesText, setMerchSizesText] = useState('S, M, L, XL, XXL');
  const [merchColorsText, setMerchColorsText] = useState('Navy, Royal Blue, White');

  // Executive create/edit state
  const [execDraft, setExecDraft] = useState<Executive>(EMPTY_EXEC_DRAFT);

  const filteredOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.order_code.toLowerCase().includes(q) ||
        o.buyer_phone.toLowerCase().includes(q) ||
        o.buyer_name.toLowerCase().includes(q),
    );
  }, [orders, orderSearch]);

  const authenticate = useCallback(
    async (candidateToken: string, silent = false) => {
      const cleaned = candidateToken.trim();
      if (!cleaned) {
        setIsCheckingSession(false);
        return;
      }
      setIsLoading(true);
      if (!silent) setAuthError('');
      setStatusMessage('');

      try {
        const overview = await fetchAdminOverview(cleaned);
        setToken(cleaned);
        setConnected(true);
        setAuthError('');
        try {
          sessionStorage.setItem(ADMIN_SESSION_KEY, cleaned);
        } catch {
          // Ignore sessionStorage restrictions
        }
        if (overview.settings) setSettingsDraft(overview.settings);
        if (overview.copy) setCopyDraft(overview.copy);
        setAdminMerch(overview.merch ?? []);
        setAdminExecutives(overview.executives ?? []);
        setAdminAlbums(overview.albums ?? []);
        setOrders(overview.orders ?? []);
        setBatchSummary(overview.batchSummary ?? []);
        setRegistrations(overview.registrations ?? []);
        // Sync public SiteContext cache from Turso
        await refresh();
        showStatus(
          overview.settings
            ? `Connected to Turso. Active config_version: ${overview.settings.config_version}`
            : 'Connected to Turso. Row id=1 in site_settings is empty — click Save in Pages & Copy or Event Settings to initialize it.',
          !overview.settings,
        );
      } catch (err) {
        setConnected(false);
        setToken('');
        try {
          sessionStorage.removeItem(ADMIN_SESSION_KEY);
        } catch {
          // Ignore sessionStorage restrictions
        }
        if (!silent) {
          const raw = err instanceof Error ? err.message : 'Unable to sign in.';
          if (/Failed to fetch|NetworkError|Unexpected token/i.test(raw)) {
            setAuthError(
              'Could not reach /api/admin/overview. Locally, run `npx netlify-cli dev` with ADMIN_API_TOKEN set in .env.',
            );
          } else {
            setAuthError(raw);
          }
        }
      } finally {
        setIsLoading(false);
        setIsCheckingSession(false);
      }
    },
    [data.configVersion, refresh],
  );

  const checkedSessionRef = useRef(false);

  useEffect(() => {
    if (checkedSessionRef.current) return;
    checkedSessionRef.current = true;
    let saved = '';
    try {
      saved = sessionStorage.getItem(ADMIN_SESSION_KEY) ?? '';
    } catch {
      saved = '';
    }
    if (saved) {
      void authenticate(saved, true);
    } else {
      setIsCheckingSession(false);
    }
  }, [authenticate]);

  const reloadAdminFromTurso = useCallback(async () => {
    const activeToken = token.trim();
    if (!activeToken) return;
    const overview = await fetchAdminOverview(activeToken);
    if (overview.settings) setSettingsDraft(overview.settings);
    if (overview.copy) setCopyDraft(overview.copy);
    setAdminMerch(overview.merch ?? []);
    setAdminExecutives(overview.executives ?? []);
    setAdminAlbums(overview.albums ?? []);
    setOrders(overview.orders ?? []);
    setBatchSummary(overview.batchSummary ?? []);
    setRegistrations(overview.registrations ?? []);
    await refresh();
  }, [token, refresh]);

  const handleSignOut = () => {
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // Ignore sessionStorage restrictions
    }
    setConnected(false);
    setToken('');
    setAdminMerch([]);
    setAdminExecutives([]);
    setAdminAlbums([]);
    setOrders([]);
    setBatchSummary([]);
    setRegistrations([]);
    setStatusMessage('');
    setAuthError('');
  };

  const persistSettings = async (patch: Partial<SiteSettings>, confirmPrompt?: string) => {
    if (confirmPrompt && !window.confirm(confirmPrompt)) return;
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before saving changes.', true);
      return;
    }

    setIsSaving(true);
    try {
      const res = await saveAdminSettings(token.trim(), patch);
      if (res.settings) setSettingsDraft(res.settings);
      applyLocalSettings(res.settings ?? patch);
      await refresh();
      showStatus(
        `Saved to Turso. config_version bumped to ${res.settings?.config_version ?? 'latest'}.`,
      );
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to save settings.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const persistCopyAndHeroImages = async () => {
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before saving changes.', true);
      return;
    }

    setIsSaving(true);
    try {
      await saveAdminCopy(token.trim(), copyDraft);
      await saveAdminSettings(token.trim(), {
        jamsummit_hero_image_url: settingsDraft.jamsummit_hero_image_url,
      });
      applyLocalCopy(copyDraft);
      applyLocalSettings({ jamsummit_hero_image_url: settingsDraft.jamsummit_hero_image_url });
      await refresh();
      showStatus('Pages, copy, and section images saved to Turso (config_version bumped).');
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to save copy to Turso.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const startEditMerch = (item: MerchItem) => {
    setMerchDraft(item);
    setMerchSizesText(item.sizes.join(', '));
    setMerchColorsText(item.colors.join(', '));
  };

  const handleSaveMerch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!merchDraft.name.trim() || isSaving) return;
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before saving merch items.', true);
      return;
    }

    const parsedSizes = merchSizesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const parsedColors = merchColorsText
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const isUpdate = merchDraft.id > 0 && adminMerch.some((m) => m.id === merchDraft.id);
    const payload = {
      id: isUpdate ? merchDraft.id : undefined,
      slug:
        merchDraft.slug ||
        merchDraft.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, ''),
      name: merchDraft.name.trim(),
      category: merchDraft.category.trim() || 'Shirts',
      description: merchDraft.description.trim(),
      price_ngn: Math.max(0, Math.round(Number(merchDraft.price_ngn) || 0)),
      sizes: parsedSizes.length ? parsedSizes : ['Standard'],
      colors: parsedColors.length ? parsedColors : ['Navy'],
      image_url: merchDraft.image_url,
      expected_pickup_date: merchDraft.expected_pickup_date || 'March 18, 2027',
      is_preorder: merchDraft.is_preorder,
      is_visible: merchDraft.is_visible,
    };

    setIsSaving(true);
    try {
      await saveAdminMerch(token.trim(), isUpdate ? 'PUT' : 'POST', payload);
      await reloadAdminFromTurso();
      showStatus(`${isUpdate ? 'Updated' : 'Added'} merch item "${payload.name}" in Turso.`);
      setMerchDraft(EMPTY_MERCH_DRAFT);
      setMerchSizesText('S, M, L, XL, XXL');
      setMerchColorsText('Navy, Royal Blue, White');
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to save merch item.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteMerch = async (item: MerchItem) => {
    if (!window.confirm(`Delete merch item "${item.name}"?`)) return;
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before deleting merch items.', true);
      return;
    }
    setIsSaving(true);
    try {
      await saveAdminMerch(token.trim(), 'DELETE', { id: item.id });
      await reloadAdminFromTurso();
      showStatus(`Deleted merch item "${item.name}" from Turso.`);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to delete merch item.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveExecutive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!execDraft.name.trim() || !execDraft.role.trim() || isSaving) return;
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before saving executives.', true);
      return;
    }

    const isUpdate = execDraft.id > 0 && adminExecutives.some((ex) => ex.id === execDraft.id);
    const payload = {
      id: isUpdate ? execDraft.id : undefined,
      name: execDraft.name.trim(),
      role: execDraft.role.trim(),
      bio: execDraft.bio.trim(),
      photo_url: execDraft.photo_url,
      contact_url: execDraft.contact_url.trim(),
      sort_order: Number(execDraft.sort_order) || adminExecutives.length + 1,
      is_visible: execDraft.is_visible !== false,
    };

    setIsSaving(true);
    try {
      await saveAdminExecutive(token.trim(), isUpdate ? 'PUT' : 'POST', payload);
      await reloadAdminFromTurso();
      showStatus(`${isUpdate ? 'Updated' : 'Added'} executive "${payload.name}" in Turso.`);
      setExecDraft(EMPTY_EXEC_DRAFT);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to save executive.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteExecutive = async (exec: Executive) => {
    if (!window.confirm(`Remove executive "${exec.name}"?`)) return;
    if (!connected || !token.trim()) {
      showStatus('Sign in with ADMIN_API_TOKEN before removing executives.', true);
      return;
    }
    setIsSaving(true);
    try {
      await saveAdminExecutive(token.trim(), 'DELETE', { id: exec.id });
      await reloadAdminFromTurso();
      showStatus(`Removed executive "${exec.name}" from Turso.`);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Failed to remove executive.', true);
    } finally {
      setIsSaving(false);
    }
  };

  const handleOrderStatusChange = async (orderCode: string, nextStatus: string) => {
    if (!connected || !token.trim()) return;
    try {
      await updateOrderStatus(token.trim(), orderCode, nextStatus);
      setOrders((prev) =>
        prev.map((o) =>
          o.order_code === orderCode
            ? { ...o, status: nextStatus as PreorderOrderSummary['status'] }
            : o,
        ),
      );
      showStatus(`Order ${orderCode} marked as ${nextStatus} in Turso.`);
    } catch (err) {
      showStatus(err instanceof Error ? err.message : 'Status update failed.', true);
    }
  };

  const exportRegistrationsCsv = () => {
    const headers = [
      'Category',
      'Full Name',
      'WhatsApp',
      'Email',
      'Sector',
      'Chapter',
      'Gender',
      'Level',
      'Delegates',
      'Medical Issues',
      'Proof File',
      'Created At',
    ];
    const rows = registrations.map((r) => [
      String(r.category ?? 'UNDERGRADUATE'),
      String(r.full_name ?? ''),
      String(r.whatsapp_number ?? ''),
      String(r.email ?? ''),
      String(r.sector ?? ''),
      String(r.chapter ?? ''),
      String(r.gender ?? ''),
      String(r.level ?? r.status_or_level ?? ''),
      String(r.delegate_count ?? ''),
      String(r.medical_issues ?? ''),
      String(r.proof_of_payment_name ?? ''),
      String(r.created_at ?? ''),
    ]);
    const csv = [headers, ...rows]
      .map((cols) => cols.map((c) => `"${c.replace(/"/g, '""')}"`).join(','))
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'jamsummit-registrations.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyFields: Array<{ key: string; label: string; multiline?: boolean }> = [
    { key: 'home_hero_eyebrow', label: 'Homepage Hero Eyebrow' },
    { key: 'home_hero_cta', label: 'Homepage Primary CTA (White Pill)' },
    { key: 'home_hero_secondary_cta', label: 'Homepage Secondary CTA (Outlined Pill)' },
    { key: 'home_hero_subtitle', label: 'Homepage Hero Subtitle', multiline: true },
    { key: 'home_about_title', label: 'Homepage About Title' },
    { key: 'home_about_body', label: 'Homepage About Description', multiline: true },
    { key: 'home_highlights_title', label: 'Highlights Section Title' },
    { key: 'about_mission', label: 'About Us — Mission Statement', multiline: true },
    { key: 'about_vision', label: 'About Us — Vision Statement', multiline: true },
    { key: 'about_history', label: 'About Us — History', multiline: true },
    { key: 'about_jamsummit', label: 'About Us — What JAMSUMMIT Is About', multiline: true },
    { key: 'about_directions', label: 'About Us — Venue Directions', multiline: true },
    { key: 'schedule_day1_title', label: 'Schedule Day 1 Title' },
    { key: 'schedule_day1_time', label: 'Schedule Day 1 Time (WAT)' },
    { key: 'schedule_day1_desc', label: 'Schedule Day 1 Description', multiline: true },
    { key: 'schedule_day2_title', label: 'Schedule Day 2 Title' },
    { key: 'schedule_day2_time', label: 'Schedule Day 2 Time (WAT)' },
    { key: 'schedule_day2_desc', label: 'Schedule Day 2 Description', multiline: true },
    { key: 'schedule_day3_title', label: 'Schedule Day 3 Title' },
    { key: 'schedule_day3_time', label: 'Schedule Day 3 Time (WAT)' },
    { key: 'schedule_day3_desc', label: 'Schedule Day 3 Description', multiline: true },
  ];

  const paidOrderCount = orders.filter((o) =>
    ['PAID', 'READY', 'PICKED UP'].includes(o.status),
  ).length;
  const pendingOrderCount = orders.filter((o) => o.status === 'PENDING').length;

  if (isCheckingSession) {
    return (
      <div className="cfi-hero-gradient cfi-ring-pattern flex min-h-screen items-center justify-center px-4 text-white">
        <div className="relative z-10 flex flex-col items-center gap-3 text-center">
          <RefreshCw className="h-7 w-7 animate-spin text-blue-200" />
          <p className="text-sm font-semibold text-blue-100">Verifying admin session...</p>
        </div>
      </div>
    );
  }

  if (!connected) {
    return (
      <AdminLoginScreen
        onLogin={(candidate) => authenticate(candidate, false)}
        isLoading={isLoading}
        error={authError}
      />
    );
  }

  return (
    <div className="min-h-screen bg-cfi-mist py-6 sm:py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Unified Hero / Control Panel Card */}
        <section className="rounded-2xl border border-cfi-border bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
                  CFI Admin Portal
                </span>
                <span className="rounded-full border border-slate-200 bg-cfi-mist px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                  config_version: {data.configVersion}
                </span>
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                  Signed In
                </span>
                {isUsingFallback && (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                    Preview Mode
                  </span>
                )}
              </div>
              <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
                JAM Summit Dashboard
              </h1>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={exportRegistrationsCsv}
                disabled={registrations.length === 0}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-cfi-navy transition hover:border-cfi-blue disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </button>

              <button
                type="button"
                onClick={() => void authenticate(token, false)}
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-cfi-navy transition hover:border-cfi-blue disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>

              <Link
                to="/"
                className="btn-touch inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-cfi-navy transition hover:border-cfi-blue"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                View Site
              </Link>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cfi-navy px-4 text-xs font-bold text-white transition hover:bg-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </div>

          {/* 2x2 mobile / 4-col desktop nested KPI tiles */}
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
            <div className="rounded-xl border border-cfi-border bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Registrations
              </p>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-cfi-navy">
                {registrations.length}
              </p>
            </div>
            <div className="rounded-xl border border-cfi-border bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Paid Merch Orders
              </p>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-cfi-navy">
                {paidOrderCount}
              </p>
            </div>
            <div className="rounded-xl border border-cfi-border bg-white p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Merch Items
              </p>
              <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-cfi-navy">
                {adminMerch.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('Orders & Batching')}
              className={`rounded-xl border p-4 text-left transition ${
                pendingOrderCount > 0
                  ? 'border-amber-300 bg-amber-50 hover:border-amber-400'
                  : 'border-cfi-border bg-white hover:border-cfi-blue/40'
              }`}
            >
              <p
                className={`text-[11px] font-bold uppercase tracking-wider ${
                  pendingOrderCount > 0 ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                Pending Receipts
              </p>
              <p
                className={`mt-1.5 text-2xl font-extrabold tracking-tight tabular-nums ${
                  pendingOrderCount > 0 ? 'text-amber-900' : 'text-cfi-navy'
                }`}
              >
                {pendingOrderCount}
              </p>
            </button>
          </div>
        </section>

        {statusMessage && (
          <div
            role="status"
            className={`mt-4 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              statusIsError
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
            }`}
          >
            {statusMessage}
          </div>
        )}

        {/* Horizontal scrollable ghost tab strip directly below hero card */}
        <div
          role="tablist"
          aria-label="Admin sections"
          className="mt-5 flex flex-nowrap gap-1.5 overflow-x-auto pb-2"
        >
          {ADMIN_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 rounded-xl px-4 text-xs font-bold whitespace-nowrap transition ${
                activeTab === tab
                  ? 'bg-cfi-navy text-white shadow-sm'
                  : 'bg-transparent text-slate-600 hover:bg-cfi-navy/5 hover:text-cfi-navy'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="mt-3 rounded-2xl border border-cfi-border bg-white p-5 shadow-sm sm:p-8">
          {/* 1. Pages & Copy — includes ALL section image slots */}
          {activeTab === 'Pages & Copy' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-xl font-extrabold text-cfi-navy">Section Images</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Upload any image (auto-compressed to WebP) or paste a Cloudflare R2 URL. Blank
                  slots fall back safely to bundled default assets.
                </p>
                <div className="mt-4">
                  <AdminHeroSlidesEditor
                    slidesJson={copyDraft.home_hero_slides_json ?? ''}
                    onChangeSlidesJson={(nextJson) =>
                      setCopyDraft((prev) => ({
                        ...prev,
                        home_hero_slides_json: nextJson,
                        home_hero_image_url: '',
                      }))
                    }
                    onClearLegacySingleImage={() =>
                      setCopyDraft((prev) => ({ ...prev, home_hero_image_url: '' }))
                    }
                  />
                </div>
                <div className="mt-4 grid gap-4 lg:grid-cols-2">
                  <ImageField
                    label="Homepage Who We Are Visual"
                    value={copyDraft.home_about_image_url ?? ''}
                    onChange={(val) => setCopyDraft({ ...copyDraft, home_about_image_url: val })}
                    fallbackPreviewSrc={jamsummitLogo}
                    fallbackLabel="jamsummit.png"
                    darkPreviewBackdrop
                    uploadFolder="site"
                  />
                  <ImageField
                    label="JAMSUMMIT Hero Banner"
                    value={settingsDraft.jamsummit_hero_image_url}
                    onChange={(val) =>
                      setSettingsDraft({ ...settingsDraft, jamsummit_hero_image_url: val })
                    }
                    fallbackPreviewSrc={jamsummitLogo}
                    fallbackLabel="jamsummit.png"
                    darkPreviewBackdrop
                    uploadFolder="jamsummit"
                  />
                  <ImageField
                    label="About Us Wide Banner"
                    value={copyDraft.about_banner_image_url ?? ''}
                    onChange={(val) => setCopyDraft({ ...copyDraft, about_banner_image_url: val })}
                    fallbackPreviewSrc={jamsummitLogo}
                    fallbackLabel="jamsummit.png"
                    darkPreviewBackdrop
                    uploadFolder="about"
                  />
                  <ImageField
                    label="Freshers & Graduates Photo 1"
                    value={copyDraft.freshers_image_1_url ?? ''}
                    onChange={(val) => setCopyDraft({ ...copyDraft, freshers_image_1_url: val })}
                    fallbackPreviewSrc={freshersFallback1}
                    fallbackLabel="freshers-1.jpg"
                    uploadFolder="freshers"
                  />
                  <ImageField
                    label="Freshers & Graduates Photo 2"
                    value={copyDraft.freshers_image_2_url ?? ''}
                    onChange={(val) => setCopyDraft({ ...copyDraft, freshers_image_2_url: val })}
                    fallbackPreviewSrc={freshersFallback2}
                    fallbackLabel="freshers-2.jpg"
                    uploadFolder="freshers"
                  />
                  <ImageField
                    label="Freshers & Graduates Photo 3"
                    value={copyDraft.freshers_image_3_url ?? ''}
                    onChange={(val) => setCopyDraft({ ...copyDraft, freshers_image_3_url: val })}
                    fallbackPreviewSrc={freshersFallback3}
                    fallbackLabel="freshers-3.jpg"
                    uploadFolder="freshers"
                  />
                </div>
              </div>

              <div>
                <h2 className="text-xl font-extrabold text-cfi-navy">Plain-Text Copy &amp; Schedule</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Plain text fields only — raw HTML is disabled to prevent script injection.
                </p>
                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  {copyFields.map((field) => (
                    <label
                      key={field.key}
                      className={`block text-xs font-semibold text-slate-700 ${
                        field.multiline ? 'md:col-span-2' : ''
                      }`}
                    >
                      {field.label}
                      {field.multiline ? (
                        <textarea
                          rows={2}
                          value={copyDraft[field.key] ?? ''}
                          onChange={(e) =>
                            setCopyDraft({ ...copyDraft, [field.key]: e.target.value })
                          }
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-cfi-mist p-3 text-sm"
                        />
                      ) : (
                        <input
                          type="text"
                          value={copyDraft[field.key] ?? ''}
                          onChange={(e) =>
                            setCopyDraft({ ...copyDraft, [field.key]: e.target.value })
                          }
                          className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                        />
                      )}
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={persistCopyAndHeroImages}
                className="inline-flex items-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white hover:bg-cfi-navy"
              >
                <Save className="h-4 w-4" />
                Save Pages, Images &amp; Copy
              </button>
            </div>
          )}

          {/* 2. Dedicated JAMSUMMIT Hero Editor */}
          {activeTab === 'JAMSUMMIT Hero' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <h2 className="text-xl font-extrabold text-cfi-navy">JAMSUMMIT Hero Editor</h2>
                <label className="block text-xs font-semibold text-slate-700">
                  Hero Eyebrow / Theme Label
                  <input
                    type="text"
                    value={settingsDraft.jamsummit_eyebrow}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, jamsummit_eyebrow: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Hero Title
                  <input
                    type="text"
                    value={settingsDraft.jamsummit_hero_title}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, jamsummit_hero_title: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Hero Subtitle
                  <textarea
                    rows={3}
                    value={settingsDraft.jamsummit_hero_subtitle}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        jamsummit_hero_subtitle: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-cfi-mist p-3.5 text-sm"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Event Date/Time (WAT ISO)
                    <input
                      type="text"
                      value={settingsDraft.event_date_wat}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, event_date_wat: e.target.value })
                      }
                      className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-slate-700">
                    CTA Button Text
                    <input
                      type="text"
                      value={settingsDraft.jamsummit_hero_cta}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, jamsummit_hero_cta: e.target.value })
                      }
                      className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                    />
                  </label>
                </div>
                <label className="block text-xs font-semibold text-slate-700">
                  Venue
                  <input
                    type="text"
                    value={settingsDraft.venue}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, venue: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <VideoField
                  label="Hero Autoplay Video (MP4 / WebM)"
                  value={settingsDraft.jamsummit_hero_video_url ?? ''}
                  onChange={(val) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      jamsummit_hero_video_url: val,
                    })
                  }
                  fallbackPreviewSrc={jamsummitHeroVideo}
                  uploadFolder="jamsummit"
                />
                <ImageField
                  label="Hero Banner Image"
                  value={settingsDraft.jamsummit_hero_image_url}
                  onChange={(val) =>
                    setSettingsDraft({ ...settingsDraft, jamsummit_hero_image_url: val })
                  }
                  fallbackPreviewSrc={jamsummitLogo}
                  fallbackLabel="jamsummit.png"
                  darkPreviewBackdrop
                  uploadFolder="jamsummit"
                />
                <button
                  type="button"
                  onClick={() =>
                    persistSettings(
                      {
                        jamsummit_eyebrow: settingsDraft.jamsummit_eyebrow,
                        jamsummit_hero_title: settingsDraft.jamsummit_hero_title,
                        jamsummit_hero_subtitle: settingsDraft.jamsummit_hero_subtitle,
                        jamsummit_hero_cta: settingsDraft.jamsummit_hero_cta,
                        jamsummit_hero_image_url: settingsDraft.jamsummit_hero_image_url,
                        jamsummit_hero_video_url: settingsDraft.jamsummit_hero_video_url ?? '',
                        event_date_wat: settingsDraft.event_date_wat,
                        venue: settingsDraft.venue,
                      },
                      settingsDraft.event_date_wat !== data.settings.event_date_wat
                        ? 'Changing the main event date updates the live countdown. Continue?'
                        : undefined,
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white hover:bg-cfi-navy"
                >
                  <Save className="h-4 w-4" />
                  Save JAMSUMMIT Hero
                </button>
              </div>

              <div className="lg:col-span-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Preview
                </p>
                <div className="cfi-spotlight-hero relative overflow-hidden rounded-2xl p-6 text-center text-white">
                  <video
                    key={settingsDraft.jamsummit_hero_video_url || jamsummitHeroVideo}
                    src={settingsDraft.jamsummit_hero_video_url || jamsummitHeroVideo}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="absolute inset-0 h-full w-full object-cover opacity-50"
                  />
                  <div
                    className="absolute inset-0 bg-gradient-to-b from-cfi-navy-deep/80 via-cfi-navy/60 to-cfi-navy-deep/90"
                    aria-hidden="true"
                  />
                  <div className="relative z-10">
                    <img
                      src={settingsDraft.jamsummit_hero_image_url || jamsummitLogo}
                      alt="Hero preview"
                      className="mx-auto mb-3 h-20 w-20 rounded-xl object-contain"
                    />
                    <span className="inline-block rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-blue-100">
                      {settingsDraft.jamsummit_eyebrow}
                    </span>
                    <h3 className="mt-3 text-xl font-extrabold">
                      {settingsDraft.jamsummit_hero_title}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed text-blue-100">
                      {settingsDraft.jamsummit_hero_subtitle}
                    </p>
                    <span className="mt-4 inline-block rounded-full bg-white px-4 py-2 text-xs font-bold text-cfi-navy">
                      {settingsDraft.jamsummit_hero_cta}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Preorder Merch — Full Create/Edit with ImageField */}
          {activeTab === 'Preorder Merch' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-cfi-navy">Preorder Merch Catalog</h2>
                <button
                  type="button"
                  onClick={() =>
                    persistSettings(
                      { preorders_closed: !settingsDraft.preorders_closed },
                      'Toggle the global "Preorders Closed" switch?',
                    )
                  }
                  className={`rounded-full px-4 text-xs font-bold ${
                    settingsDraft.preorders_closed
                      ? 'bg-red-100 text-red-800'
                      : 'bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {settingsDraft.preorders_closed ? 'Preorders: CLOSED' : 'Preorders: OPEN'}
                </button>
              </div>

              <form
                onSubmit={handleSaveMerch}
                className="space-y-4 rounded-2xl border border-slate-200 bg-cfi-mist/50 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-cfi-navy">
                    {merchDraft.id ? `Edit Merch Item: ${merchDraft.name}` : 'Add New Merch Item'}
                  </h3>
                  {merchDraft.id > 0 && (
                    <button
                      type="button"
                      onClick={() => setMerchDraft(EMPTY_MERCH_DRAFT)}
                      className="text-xs font-semibold text-slate-500 underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <ImageField
                  label="Merch Item Image"
                  value={merchDraft.image_url}
                  onChange={(val) => setMerchDraft({ ...merchDraft, image_url: val })}
                  fallbackPreviewSrc={jamsummitLogo}
                  fallbackLabel="jamsummit.png"
                  darkPreviewBackdrop
                  maxDimension={1000}
                  uploadFolder="merch"
                />

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Item name"
                    value={merchDraft.name}
                    onChange={(e) => setMerchDraft({ ...merchDraft, name: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Category (Shirts, Hoodies...)"
                    value={merchDraft.category}
                    onChange={(e) => setMerchDraft({ ...merchDraft, category: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="number"
                    min={0}
                    required
                    placeholder="Price (NGN)"
                    value={merchDraft.price_ngn}
                    onChange={(e) =>
                      setMerchDraft({ ...merchDraft, price_ngn: Number(e.target.value) })
                    }
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    placeholder="Sizes (comma-separated)"
                    value={merchSizesText}
                    onChange={(e) => setMerchSizesText(e.target.value)}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Colors (comma-separated)"
                    value={merchColorsText}
                    onChange={(e) => setMerchColorsText(e.target.value)}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Expected pickup date"
                    value={merchDraft.expected_pickup_date}
                    onChange={(e) =>
                      setMerchDraft({ ...merchDraft, expected_pickup_date: e.target.value })
                    }
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                </div>

                <textarea
                  rows={2}
                  placeholder="Short description"
                  value={merchDraft.description}
                  onChange={(e) => setMerchDraft({ ...merchDraft, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm"
                />

                <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-700">
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={merchDraft.is_preorder}
                      onChange={(e) =>
                        setMerchDraft({ ...merchDraft, is_preorder: e.target.checked })
                      }
                    />
                    Show PREORDER badge
                  </label>
                  <label className="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={merchDraft.is_visible}
                      onChange={(e) =>
                        setMerchDraft({ ...merchDraft, is_visible: e.target.checked })
                      }
                    />
                    Visible on /merch
                  </label>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-cfi-navy px-6 text-xs font-bold text-white hover:bg-cfi-blue"
                >
                  <Plus className="h-4 w-4" />
                  {merchDraft.id ? 'Update Merch Item' : 'Add Merch Item'}
                </button>
              </form>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Item</th>
                      <th className="py-2.5 pr-4">Price</th>
                      <th className="py-2.5 pr-4">Sizes</th>
                      <th className="py-2.5 pr-4">Status</th>
                      <th className="py-2.5 pr-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {adminMerch.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-slate-500">
                          No merch items saved in Turso yet. Add your first item above.
                        </td>
                      </tr>
                    ) : (
                      adminMerch.map((item) => (
                      <tr key={item.id}>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cfi-navy p-1">
                              <img
                                src={item.image_url || jamsummitLogo}
                                alt={item.name}
                                className={`h-full w-full ${item.image_url ? 'object-cover' : 'object-contain'}`}
                              />
                            </span>
                            <div>
                              <p className="font-bold text-cfi-navy">{item.name}</p>
                              <p className="text-xs text-slate-500">{item.category}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 pr-4 font-semibold">{formatNgn(item.price_ngn)}</td>
                        <td className="py-3 pr-4 text-xs text-slate-600">{item.sizes.join(', ')}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              item.is_visible
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {item.is_visible ? 'Visible' : 'Hidden'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditMerch(item)}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-blue-50 hover:text-cfi-blue"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMerch(item)}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 4. Executives */}
          {activeTab === 'Executives' && (
            <div className="space-y-6">
              <h2 className="text-xl font-extrabold text-cfi-navy">Executives</h2>

              <form
                onSubmit={handleSaveExecutive}
                className="space-y-4 rounded-2xl border border-slate-200 bg-cfi-mist/50 p-4 sm:p-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-cfi-navy">
                    {execDraft.id ? `Edit Executive: ${execDraft.name}` : 'Add Executive'}
                  </h3>
                  {execDraft.id > 0 && (
                    <button
                      type="button"
                      onClick={() => setExecDraft(EMPTY_EXEC_DRAFT)}
                      className="text-xs font-semibold text-slate-500 underline"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>

                <ImageField
                  label="Executive Headshot"
                  value={execDraft.photo_url}
                  onChange={(val) => setExecDraft({ ...execDraft, photo_url: val })}
                  fallbackPreviewSrc={cfiLogo}
                  fallbackLabel="Initials avatar"
                  maxDimension={800}
                  uploadFolder="executives"
                />

                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    type="text"
                    required
                    placeholder="Full name"
                    value={execDraft.name}
                    onChange={(e) => setExecDraft({ ...execDraft, name: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Office / Role"
                    value={execDraft.role}
                    onChange={(e) => setExecDraft({ ...execDraft, role: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    placeholder="Display order"
                    value={execDraft.sort_order}
                    onChange={(e) =>
                      setExecDraft({ ...execDraft, sort_order: Number(e.target.value) })
                    }
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    type="text"
                    placeholder="Short bio (optional)"
                    value={execDraft.bio}
                    onChange={(e) => setExecDraft({ ...execDraft, bio: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                  <input
                    type="url"
                    placeholder="Contact URL (optional)"
                    value={execDraft.contact_url}
                    onChange={(e) => setExecDraft({ ...execDraft, contact_url: e.target.value })}
                    className="min-h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={execDraft.is_visible !== false}
                    onChange={(e) => setExecDraft({ ...execDraft, is_visible: e.target.checked })}
                  />
                  Visible on public pages
                </label>

                <button
                  type="submit"
                  className="block rounded-full bg-cfi-navy px-6 text-xs font-bold text-white hover:bg-cfi-blue"
                >
                  {execDraft.id ? 'Update Executive' : 'Add Executive'}
                </button>
              </form>

              <div className="grid gap-3 sm:grid-cols-2">
                {adminExecutives.length === 0 ? (
                  <p className="sm:col-span-2 rounded-2xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
                    No executives saved in Turso yet. Add your first executive above.
                  </p>
                ) : (
                  adminExecutives.map((exec) => (
                  <div
                    key={exec.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cfi-ice">
                        {exec.photo_url ? (
                          <img
                            src={exec.photo_url}
                            alt={exec.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <span className="text-xs font-extrabold text-cfi-navy">
                            #{exec.sort_order}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-extrabold text-cfi-navy">{exec.name}</p>
                        <p className="truncate text-xs text-slate-500">{exec.role}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setExecDraft(exec)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-blue-50 hover:text-cfi-blue"
                        aria-label={`Edit ${exec.name}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteExecutive(exec)}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Remove ${exec.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )))}
              </div>
            </div>
          )}

          {/* 5. Event Settings */}
          {activeTab === 'Event Settings' && (
            <div className="space-y-5">
              <h2 className="text-xl font-extrabold text-cfi-navy">Event &amp; Cutoff Settings</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-xs font-semibold text-slate-700">
                  Event Name
                  <input
                    type="text"
                    value={settingsDraft.event_name}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, event_name: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Preorder Cutoff (WAT ISO)
                  <input
                    type="text"
                    value={settingsDraft.preorder_cutoff_wat}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, preorder_cutoff_wat: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  Pickup Location
                  <input
                    type="text"
                    value={settingsDraft.pickup_location}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, pickup_location: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-700">
                  WhatsApp Group URL
                  <input
                    type="url"
                    value={settingsDraft.whatsapp_group_url}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, whatsapp_group_url: e.target.value })
                    }
                    className="mt-1 min-h-11 w-full rounded-xl border border-slate-200 bg-cfi-mist px-3.5 text-sm"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => persistSettings(settingsDraft)}
                  className="inline-flex items-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white hover:bg-cfi-navy"
                >
                  <Save className="h-4 w-4" />
                  Save Settings
                </button>
                <button
                  type="button"
                  onClick={() =>
                    persistSettings(
                      { preorders_closed: !settingsDraft.preorders_closed },
                      settingsDraft.preorders_closed
                        ? 'Reopen merch preorders?'
                        : 'Close merch preorders globally? Buyers will see "Preorders Closed" on /merch.',
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-5 text-xs font-bold text-amber-900"
                >
                  <AlertTriangle className="h-4 w-4" />
                  {settingsDraft.preorders_closed ? 'Reopen Preorders' : 'Flip "Preorders Closed"'}
                </button>
              </div>
            </div>
          )}

          {/* 6. Orders & Batch Summary Counter */}
          {activeTab === 'Orders & Batching' && (
            <div className="space-y-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <h2 className="text-xl font-extrabold text-cfi-navy">Orders &amp; Batch Summary</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search JAM-042 or phone..."
                    className="min-h-11 w-full rounded-full border border-slate-200 bg-cfi-mist pl-9 pr-4 text-xs"
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cfi-blue">
                  Printer Batch Counter (PAID, READY &amp; PICKED UP only)
                </h3>
                {batchSummary.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-600">
                    Connect ADMIN_API_TOKEN to load paid batch quantities for the printer.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {batchSummary.map((row) => (
                      <div
                        key={`${row.item_name}-${row.size}-${row.color}`}
                        className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold text-cfi-navy">
                          {row.item_name} ({row.size}, {row.color})
                        </span>
                        <span className="rounded-full bg-cfi-ice px-2.5 py-0.5 font-extrabold text-cfi-blue">
                          ×{row.total_quantity}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[740px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Code</th>
                      <th className="py-2.5 pr-4">Buyer</th>
                      <th className="py-2.5 pr-4">Phone</th>
                      <th className="py-2.5 pr-4">Total</th>
                      <th className="py-2.5 pr-4">Receipt</th>
                      <th className="py-2.5 pr-4">Status / Verify</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredOrders.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No orders loaded yet.
                        </td>
                      </tr>
                    ) : (
                      filteredOrders.map((order) => (
                        <tr key={order.order_code}>
                          <td className="py-3 pr-4 font-extrabold text-cfi-navy">
                            {order.order_code}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-slate-900">{order.buyer_name}</div>
                            {order.payment_reference &&
                              order.payment_reference !== 'BANK_TRANSFER' && (
                                <div className="text-[10px] text-slate-500">
                                  Ref: {order.payment_reference}
                                </div>
                              )}
                          </td>
                          <td className="py-3 pr-4">{order.buyer_phone}</td>
                          <td className="py-3 pr-4 font-semibold">{formatNgn(order.total_ngn)}</td>
                          <td className="py-3 pr-4">
                            {order.payment_receipt_url ? (
                              <a
                                href={order.payment_receipt_url}
                                target="_blank"
                                rel="noreferrer"
                                className="font-bold text-cfi-blue underline"
                              >
                                View Receipt
                              </a>
                            ) : (
                              <span className="text-slate-500">
                                {order.payment_receipt_name || '—'}
                              </span>
                            )}
                          </td>
                          <td className="py-3 pr-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <select
                                value={order.status}
                                onChange={(e) =>
                                  handleOrderStatusChange(order.order_code, e.target.value)
                                }
                                className="min-h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold"
                              >
                                <option value="PENDING">PENDING</option>
                                <option value="PAID">PAID</option>
                                <option value="READY">READY</option>
                                <option value="PICKED UP">PICKED UP</option>
                              </select>
                              {order.status === 'PENDING' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOrderStatusChange(order.order_code, 'PAID')
                                  }
                                  className="inline-link min-h-9 rounded-full bg-emerald-600 px-3 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  Approve PAID
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 7. Real Folder-Based Media Manager (Images & Videos) */}
          {activeTab === 'Media Folders' && (
            <AdminMediaFoldersTab
              albums={adminAlbums}
              onChangeAlbums={setAdminAlbums}
              onRefresh={reloadAdminFromTurso}
              token={token}
              connected={connected}
              onStatus={(msg) => showStatus(msg, /fail|error/i.test(msg))}
            />
          )}

          {/* 8. Registrations */}
          {activeTab === 'Registrations' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-cfi-navy">
                  Registrations ({registrations.length})
                </h2>
                <button
                  type="button"
                  onClick={exportRegistrationsCsv}
                  disabled={registrations.length === 0}
                  className="inline-flex items-center gap-2 rounded-full bg-cfi-navy px-5 text-xs font-bold text-white disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export CSV
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 uppercase text-slate-500">
                      <th className="py-2.5 pr-4">Category</th>
                      <th className="py-2.5 pr-4">Name</th>
                      <th className="py-2.5 pr-4">WhatsApp</th>
                      <th className="py-2.5 pr-4">Email</th>
                      <th className="py-2.5 pr-4">Chapter / Level</th>
                      <th className="py-2.5 pr-4">Gender</th>
                      <th className="py-2.5 pr-4">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {registrations.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-slate-500">
                          No registrations loaded yet. Connect ADMIN_API_TOKEN to view attendee list.
                        </td>
                      </tr>
                    ) : (
                      registrations.map((r, i) => (
                        <tr key={String(r.id ?? i)}>
                          <td className="py-3 pr-4">
                            <span className="rounded-full bg-cfi-ice px-2.5 py-0.5 text-[10px] font-bold text-cfi-blue">
                              {String(r.category ?? 'UNDERGRADUATE')}
                            </span>
                          </td>
                          <td className="py-3 pr-4 font-bold text-cfi-navy">
                            {String(r.full_name ?? '')}
                          </td>
                          <td className="py-3 pr-4">{String(r.whatsapp_number ?? '')}</td>
                          <td className="py-3 pr-4">{String(r.email ?? '')}</td>
                          <td className="py-3 pr-4">
                            {String(
                              [r.chapter, r.level ? `${r.level}L` : '', r.delegate_count]
                                .filter(Boolean)
                                .join(' • ') ||
                                r.status_or_level ||
                                '—',
                            )}
                          </td>
                          <td className="py-3 pr-4">{String(r.gender ?? '—')}</td>
                          <td className="py-3 pr-4">
                            {r.proof_of_payment_url ? (
                              <a
                                href={String(r.proof_of_payment_url)}
                                target="_blank"
                                rel="noreferrer"
                                className="font-bold text-cfi-blue underline"
                              >
                                View
                              </a>
                            ) : (
                              String(r.proof_of_payment_name || '—')
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
