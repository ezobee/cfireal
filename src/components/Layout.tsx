import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import cfiLogo from '../assets/cfi-logo.png';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About Us' },
  { to: '/jamsummit', label: 'JamSummit' },
  { to: '/merch', label: 'Merch Store' },
  { to: '/media', label: 'Media' },
  { to: '/executives', label: 'Executives' },
];

export function Layout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { data, cartCount, isUsingFallback } = useSite();
  const { settings } = data;
  const telegramUrl = settings.telegram_url || 'https://t.me/cfireal';
  const { pathname, hash } = useLocation();
  const progressRef = useRef<HTMLDivElement>(null);

  // Scroll progress bar
  useEffect(() => {
    let rafId = 0;
    const updateProgress = () => {
      const el = progressRef.current;
      if (!el) return;
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      el.style.width = `${pct}%`;
    };
    const onScroll = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(updateProgress);
    };
    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [pathname]);

  // Smooth scroll effect
  useEffect(() => {
    if (!hash) window.scrollTo(0, 0);
    if (pathname.startsWith('/admin')) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const sections = Array.from(document.querySelectorAll<HTMLElement>('main > div > section, main > section'));
    sections.forEach((sec, idx) => {
      if (idx > 0 && !sec.hasAttribute('data-reveal')) {
        sec.setAttribute('data-reveal', '');
      }
    });

    const targets = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (prefersReduced || !('IntersectionObserver' in window)) {
      targets.forEach((t) => t.classList.add('is-revealed'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' },
    );

    targets.forEach((t) => {
      const rect = t.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.95) {
        t.classList.add('is-revealed');
      } else {
        observer.observe(t);
      }
    });

    return () => observer.disconnect();
  }, [pathname, hash]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-white text-slate-900">
      <div ref={progressRef} className="cfi-scroll-progress" aria-hidden="true" />
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-[74px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 text-cfi-navy"
            onClick={() => setMenuOpen(false)}
          >
            <img
              src={cfiLogo}
              alt="Christian Fellowship International logo"
              className="h-11 w-11 shrink-0 rounded-full object-contain transition hover:scale-105"
            />
            <div className="min-w-0 leading-tight">
              <span className="block truncate text-sm font-extrabold tracking-tight text-cfi-navy">
                Christian Fellowship International
              </span>
              
              <span className="block truncate text-[10px] font-medium uppercase tracking-wider text-slate-500">
                CFi
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap py-1 text-sm font-semibold transition-colors ${
                    isActive
                      ? 'border-b-2 border-cfi-blue text-cfi-blue'
                      : 'text-slate-600 hover:text-cfi-navy'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <Link
              to="/merch"
              className="relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-slate-700 transition hover:border-cfi-blue hover:text-cfi-blue"
              aria-label={`Merch cart (${cartCount} items)`}
            >
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-cfi-blue px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </Link>

            <Link
              to="/register"
              className="btn-touch hidden items-center justify-center rounded-full bg-cfi-navy px-5 text-xs font-bold text-white transition hover:bg-cfi-blue sm:inline-flex"
            >
              Register Now
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-slate-700 lg:hidden"
              aria-label="Open navigation menu"
              aria-expanded={menuOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Right-side slide-in mobile drawer with blurred backdrop */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs lg:hidden"
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Mobile navigation"
        className={`fixed inset-y-0 right-0 z-50 flex w-[min(320px,86vw)] flex-col bg-white shadow-2xl transition-transform duration-200 lg:hidden ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <span className="text-sm font-extrabold text-cfi-navy">CFi Menu</span>
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 text-slate-700"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === '/'}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold ${
                  isActive ? 'bg-cfi-ice text-cfi-blue' : 'text-slate-700 hover:bg-slate-50'
                }`
              }
            >
              {link.label}
            </NavLink>
          ))}
          <NavLink
            to="/register"
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold ${
                isActive ? 'bg-cfi-ice text-cfi-blue' : 'text-slate-700 hover:bg-slate-50'
              }`
            }
          >
            Register / Contact
          </NavLink>
        </nav>

        <div className="flex flex-col gap-2.5 border-t border-slate-200 p-4">
          <Link
            to="/merch"
            onClick={() => setMenuOpen(false)}
            className="btn-touch inline-flex w-full items-center justify-center rounded-full border border-slate-200 px-5 text-sm font-bold text-cfi-navy hover:border-cfi-blue"
          >
            Merch Store
          </Link>
          <Link
            to="/register"
            onClick={() => setMenuOpen(false)}
            className="btn-touch inline-flex w-full items-center justify-center rounded-full bg-cfi-royal px-5 text-sm font-bold text-white hover:bg-cfi-navy"
          >
            Register Now
          </Link>
        </div>
      </aside>

      {isUsingFallback && (
        <div className="bg-blue-50 px-4 py-2 text-center text-xs font-medium text-cfi-navy">
          Showing starter preview content until Turso environment variables are connected.
        </div>
      )}

      <main className="flex-1">{children}</main>

      {/*footer*/}
      <footer className="border-t border-white/10 bg-cfi-navy-deep text-white">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:px-10 lg:py-20">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Link to="/" className="inline-flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white p-1">
                  <img
                    src={cfiLogo}
                    alt="Christian Fellowship International logo"
                    className="h-full w-full object-contain"
                  />
                </span>
                <div>
                  <p className="text-sm font-extrabold tracking-tight text-white">
                    Christian Fellowship International
                  </p>
                </div>
              </Link>
              <p className="mt-4 max-w-xs text-xs leading-relaxed text-slate-300">
                {settings.event_theme}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200">
                Quick Links
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                <li><Link to="/" className="hover:text-white">Home</Link></li>
                <li><Link to="/about" className="hover:text-white">About Us</Link></li>
                <li><Link to="/jamsummit" className="hover:text-white">JamSummit</Link></li>
                <li><Link to="/merch" className="hover:text-white">Merch Store</Link></li>
                <li><Link to="/executives" className="hover:text-white">Executives</Link></li>
                <li><Link to="/register" className="hover:text-white">Register</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200">
                Media &amp; Channels
              </h3>
              <ul className="mt-3 space-y-2.5 text-sm text-slate-300">
                <li><Link to="/media" className="hover:text-white">Media Folders</Link></li>
                <li>
                  <a href={settings.instagram_url} target="_blank" rel="noreferrer" className="hover:text-white">
                    Instagram (@cfireal)
                  </a>
                </li>
                <li>
                  <a href={settings.youtube_url} target="_blank" rel="noreferrer" className="hover:text-white">
                    YouTube Live
                  </a>
                </li>
                <li>
                  <a href={telegramUrl} target="_blank" rel="noreferrer" className="hover:text-white">
                    Telegram (@cfireal)
                  </a>
                </li>
                <li>
                  <a href={settings.whatsapp_group_url} target="_blank" rel="noreferrer" className="hover:text-white">
                    WhatsApp Group
                  </a>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-200">
                Secretariat &amp; HQ
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                1 Faith Way, off Upper Adesuwa, GRA, Benin City, Nigeria
              </p>
              <p className="mt-1.5 text-xs text-slate-400">
                +234 806 6459 160 • +234 813 1689 671 (Partnerships)
              </p>
              <p className="mt-1 text-xs text-slate-400">{settings.contact_email}</p>
              <div className="mt-3 inline-flex rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold text-blue-100">
                Mon–Fri, 8:00am–4:00pm (WAT)
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-white/10 pt-6 text-xs text-slate-400 sm:flex-row sm:items-center">
            <p>© {new Date().getFullYear()} Christian Fellowship International (CFi). All rights reserved.</p>
            <p>All event times listed in WAT (UTC+1).</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
