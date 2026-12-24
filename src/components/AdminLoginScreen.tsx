import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import cfiLogo from '../assets/cfi-logo.png';

interface AdminLoginScreenProps {
  onLogin: (token: string) => Promise<void>;
  isLoading: boolean;
  error: string;
}

export function AdminLoginScreen({ onLogin, isLoading, error }: AdminLoginScreenProps) {
  const [tokenInput, setTokenInput] = useState('');
  const [showToken, setShowToken] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = tokenInput.trim();
    if (!cleaned || isLoading) return;
    await onLogin(cleaned);
  };

  return (
    <div className="cfi-hero-gradient cfi-ring-pattern flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-3xl border border-white/15 bg-white p-7 shadow-2xl sm:p-9">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-white p-2 shadow-sm">
              <img
                src={cfiLogo}
                alt="Christian Fellowship International logo"
                className="h-full w-full object-contain"
              />
            </div>

            <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-cfi-ice px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
              <ShieldCheck className="h-3.5 w-3.5" />
              Restricted Access
            </span>

            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-[1.75rem]">
              CFi Admin Portal
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Sign in with your admin access token to manage JAM Summit 2027, merch preorders, media
              folders, and registrations.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-7 space-y-4">
            <div>
              <label
                htmlFor="admin-login-token"
                className="block text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Admin Access Token
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="admin-login-token"
                  type={showToken ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  autoFocus
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Enter ADMIN_API_TOKEN"
                  className="min-h-12 w-full rounded-xl border border-slate-300 bg-cfi-mist pl-10 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cfi-blue focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowToken((prev) => !prev)}
                  aria-label={showToken ? 'Hide access token' : 'Show access token'}
                  className="inline-link absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-200/70 hover:text-cfi-navy"
                >
                  {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold leading-relaxed text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || !tokenInput.trim()}
              className="w-full rounded-full bg-cfi-royal text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:bg-cfi-navy disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>

          <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-500">
            Authentication is verified server-side via <code className="font-semibold">/api/admin/overview</code>.
            Your session clears when this browser tab closes.
          </p>
        </div>

        <div className="mt-5 text-center">
          <Link
            to="/"
            className="btn-touch inline-flex items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-blue-100 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Website
          </Link>
        </div>
      </div>
    </div>
  );
}
