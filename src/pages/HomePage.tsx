import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Globe2,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { resolveHomepageHeroSlides } from '../lib/heroSlides';
import { AnnouncementMarquee } from '../components/AnnouncementMarquee';
import cfiLogo from '../assets/cfi-logo.png';
import jamsummitLogo from '../assets/jamsummit.png';
import welcomePhoto from '../assets/hero/hero-4.jpg';
import freshersFallback1 from '../assets/freshers/freshers-1.jpg';
import freshersFallback2 from '../assets/freshers/freshers-2.jpg';
import freshersFallback3 from '../assets/freshers/freshers-3.jpg';

function TelegramMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
      <path d="M21.944 4.186a1.15 1.15 0 0 0-1.22-.187L2.64 11.12a1.02 1.02 0 0 0 .06 1.925l4.48 1.49 1.72 5.38a.95.95 0 0 0 1.61.36l2.49-2.55 4.89 3.6c.49.36 1.19.1 1.32-.5l3.09-15.46a1.15 1.15 0 0 0-.356-1.179ZM9.53 13.73l8.67-5.43-6.64 7.05-.37 3.13-1.41-4.38-.25-.37Z" />
    </svg>
  );
}

function InstagramMark() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.5" cy="6.5" r="1" className="fill-current stroke-none" />
    </svg>
  );
}

const FIRST_TIME_FAQS = [
  {
    q: 'What should I wear?',
    a: 'Come just as you are. Most students dress neatly and comfortably, whether casual campus wear or smart attire.',
  },
  {
    q: 'Do I need to be a CGMi member?',
    a: 'No. Christian Fellowship International welcomes students and young adults from every denomination.',
  },
  {
    q: 'How do I find my campus chapter?',
    a: 'Send a quick note through the registration page and our team will connect you with the CFi chapter closest to your school.',
  },
  {
    q: 'Can I bring my friends along?',
    a: 'Yes, always. Fellowship meetings and JAM Summit are open to your roommates, coursemates, and friends.',
  },
];

export function HomePage() {
  const { data } = useSite();
  const { settings, copy } = data;
  const telegramUrl = settings.telegram_url || 'https://t.me/cfireal';
  const heroSlides = useMemo(() => resolveHomepageHeroSlides(copy), [copy]);
  const [activeSlide, setActiveSlide] = useState(0);
  const [openVisitFaq, setOpenVisitFaq] = useState<number | null>(0);
  const safeSlideIndex = activeSlide < heroSlides.length ? activeSlide : 0;

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [heroSlides.length]);

  const heroStats = [
    { value: '62+', label: 'Active Campuses' },
    { value: '6.6K+', label: 'Students Reached' },
    { value: '+3.5K', label: 'Annual Attendees' },
  ];

  const stats = [
    { value: '62+', label: 'Campus Chapters Across Nigeria' },
    { value: '6,649', label: 'Active Student Members' },
    { value: '5,224', label: 'Worship & Event Alumni' },
    { value: '33 Years', label: 'Legacy of Leadership' },
  ];

  const channels = [
    {
      key: 'telegram',
      title: 'CFI Refresh',
      text: 'Mid-week scripture reflections, devotionals, and prayer prompts on Telegram (@cfireal).',
      linkLabel: 'Join on Telegram',
      href: telegramUrl,
      badge: (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#229ED9] text-white shadow-sm">
          <TelegramMark />
        </div>
      ),
    },
    {
      key: 'instagram',
      title: 'CFI Xperience',
      text: 'Messages, worship sessions, and summit livestreams on Instagram.',
      linkLabel: 'Watch on Instagram',
      href: 'https://www.instagram.com/cfireal/',
      badge: (
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-tr from-[#f58529] via-[#dd2a7b] to-[#8134af] text-white shadow-sm">
          <InstagramMark />
        </div>
      ),
    },
    {
      key: 'cfi',
      title: 'Weekly Fellowship',
      text: 'Meet students on campus for worship, word, and genuine friendship.',
      linkLabel: 'Join WhatsApp',
      href: settings.whatsapp_group_url,
      badge: (
        <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
          <img
            src={cfiLogo}
            alt="Christian Fellowship International logo"
            className="h-full w-full object-contain"
          />
        </div>
      ),
    },
  ];

  const freshersPhotos = [
    {
      src: copy.freshers_image_1_url || freshersFallback1,
      fallback: freshersFallback1,
      alt: 'CFi team welcoming and registering new students on campus',
    },
    {
      src: copy.freshers_image_2_url || freshersFallback2,
      fallback: freshersFallback2,
      alt: 'CFi campus outreach welcoming freshers beside the fellowship bus',
    },
    {
      src: copy.freshers_image_3_url || freshersFallback3,
      fallback: freshersFallback3,
      alt: 'Freshers connecting and filling welcome notes with CFi members',
    },
  ];

  return (
    <div>
      {/* 1. Full-bleed deep blue hero with top-to-bottom cover slideshow on the right */}
      <section className="cfi-hero-gradient cfi-ring-pattern relative overflow-hidden text-white md:min-h-[620px] lg:min-h-[660px]">
        {/* Right-side slideshow panel — homepage-only seamless blend into blue canvas */}
        <div className="cfi-home-hero-media isolate relative z-10 h-[340px] w-full overflow-hidden sm:h-[400px] md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[55%] lg:w-[54%]">
          {heroSlides.map((slide, idx) => (
            <img
              key={`${slide.src.slice(0, 64)}-${idx}`}
              src={slide.src}
              alt={slide.alt}
              className={`cfi-home-hero-media-img absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-1000 ${
                idx === safeSlideIndex ? 'opacity-100' : 'opacity-0'
              }`}
            />
          ))}

          {/* Homepage-only blue color wash & directional/radial vignettes */}
          <div
            className="cfi-home-hero-color-wash pointer-events-none absolute inset-0"
            aria-hidden="true"
          />
          <div
            className="cfi-home-hero-tint pointer-events-none absolute inset-0"
            aria-hidden="true"
          />

          {/* Top-right floating JAM Summit white pill */}
          <Link
            to="/jamsummit"
            className="btn-touch absolute right-4 top-4 z-20 inline-flex items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2 text-cfi-navy shadow-xl transition hover:-translate-y-0.5 sm:right-6 sm:top-6"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cfi-navy p-1">
              <img src={jamsummitLogo} alt="" className="h-full w-full object-contain" />
            </span>
            <span className="text-left leading-tight">
              <span className="block text-[11px] font-extrabold text-cfi-navy">JAM Summit</span>
              <span className="block text-[10px] font-medium text-slate-500">
                Call of Duty &apos;27
              </span>
            </span>
          </Link>

          {/* Bottom-center floating CFI Xpansion blue pill */}
          <Link
            to="/about"
            className="btn-touch absolute bottom-10 left-1/2 z-20 inline-flex -translate-x-1/2 items-center gap-2 whitespace-nowrap rounded-full bg-cfi-royal px-5 text-xs font-bold text-white shadow-xl shadow-blue-950/40 ring-1 ring-white/25 transition hover:bg-cfi-blue md:bottom-11"
          >
            <Globe2 className="h-4 w-4 text-blue-100" />
            <span>CFI Xpansion</span>
          </Link>

          {/* Slide indicator dots */}
          {heroSlides.length > 1 && (
            <div
              className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5"
              role="tablist"
              aria-label="Hero slideshow controls"
            >
              {heroSlides.map((slide, idx) => (
                <button
                  key={`${slide.src.slice(0, 48)}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={idx === safeSlideIndex}
                  aria-label={`Show photo ${idx + 1}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`inline-link h-2 rounded-full transition-all ${
                    idx === safeSlideIndex ? 'w-6 bg-white' : 'w-2 bg-white/50 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Left hero text column overlaid cleanly on blue side */}
        <div className="relative z-10 mx-auto max-w-7xl px-5 py-14 sm:px-8 md:py-20 lg:px-10 lg:py-28">
          <div className="max-w-xl md:w-[50%] lg:w-[49%]">
            <p className="inline-flex items-center gap-3 text-[11px] font-bold uppercase tracking-[0.2em] text-blue-200/95">
              <span className="h-px w-6 bg-blue-300/75" aria-hidden="true" />
              {copy.home_hero_eyebrow || '62+ CAMPUSES & GROWING'}
            </p>

            <h1 className="mt-5 text-[2.4rem] font-extrabold leading-[1.03] tracking-[-0.03em] sm:text-5xl lg:text-[3.85rem]">
              Using God&apos;s Love to Groom the{' '}
              <span className="font-serif-italic font-semibold text-blue-100">Future</span> Today.
            </h1>

            <p className="mt-5 max-w-md text-[15px] leading-[1.65] text-blue-100/90 sm:text-base">
              {copy.home_hero_subtitle || "You just found the family you've always wanted."}
            </p>

            <div className="mt-9 flex flex-col gap-3.5 sm:flex-row sm:flex-wrap sm:items-center">
              <Link
                to="/jamsummit"
                className="btn-touch inline-flex items-center justify-center gap-3.5 rounded-full bg-white pl-7 pr-2.5 text-sm font-bold text-cfi-navy shadow-lg shadow-blue-950/25 transition hover:bg-blue-50"
              >
                <span>{copy.home_hero_cta || 'Explore JamSummit'}</span>
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-cfi-royal text-white">
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                to="/register"
                className="btn-touch inline-flex items-center justify-center rounded-full border border-white/30 bg-white/[0.06] px-7 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/15"
              >
                {copy.home_hero_secondary_cta || 'Find Your Campus'}
              </Link>
            </div>

            <div className="mt-12 grid max-w-sm grid-cols-3 gap-6 border-t border-white/15 pt-6">
              {heroStats.map((item) => (
                <div key={item.label}>
                  <p className="text-xl font-extrabold tracking-tight text-white tabular-nums sm:text-[1.4rem]">
                    {item.value}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-blue-200/90">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Live announcement marquee ticker */}
      <AnnouncementMarquee />

      {/* 2. 4-Column Stats Strip with vertical hairline dividers */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-y divide-slate-100 px-5 py-10 sm:px-8 md:grid-cols-4 md:divide-x md:divide-y-0 md:py-14 lg:px-10">
          {stats.map((stat) => (
            <div key={stat.label} className="px-3 py-5 text-left first:md:pl-0 md:px-9 md:py-2">
              <div className="text-[1.75rem] font-extrabold tracking-[-0.025em] text-cfi-blue tabular-nums sm:text-[2.15rem]">
                {stat.value}
              </div>
              <div className="mt-1.5 text-[13px] font-medium text-slate-500">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Split Feature Band ("Who We Are") */}
      <section className="bg-white py-20 sm:py-24 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 md:grid-cols-12 md:items-center lg:gap-16 lg:px-10">
          <div className="md:col-span-5">
            <div className="cfi-blue-card-gradient cfi-ring-pattern flex aspect-square items-center justify-center overflow-hidden rounded-[2rem] shadow-lg shadow-blue-950/12">
              {copy.home_about_image_url ? (
                <img
                  src={copy.home_about_image_url}
                  alt="About Christian Fellowship International"
                  loading="lazy"
                  className="relative z-10 h-full w-full object-cover"
                />
              ) : (
                <img
                  src={jamsummitLogo}
                  alt="JAM Summit emblem"
                  className="relative z-10 h-44 w-44 object-contain p-4 sm:h-56 sm:w-56"
                />
              )}
            </div>
          </div>

          <div className="md:col-span-7">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
              Who We Are
            </p>
            <h2 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-[-0.025em] text-cfi-navy sm:text-[2.5rem]">
              Nigeria&apos;s Foremost{' '}
              <span className="font-serif-italic font-semibold text-cfi-navy">
                Campus Fellowship.
              </span>
            </h2>
            <p className="mt-5 max-w-xl text-[15px] leading-[1.7] text-slate-600 sm:text-base">
              {copy.home_about_body || copy.about_history}
            </p>

            <div className="mt-8 grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200/80 bg-cfi-mist p-6">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-cfi-blue">
                  Our Vision
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-slate-600">
                  {copy.about_vision}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-cfi-mist p-6">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] text-cfi-blue">
                  Our Mission
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-slate-600">
                  {copy.about_mission}
                </p>
              </div>
            </div>

            <Link
              to="/about"
              className="btn-touch mt-9 inline-flex items-center gap-2.5 rounded-full bg-cfi-navy px-7 text-sm font-bold text-white transition hover:bg-cfi-blue"
            >
              More About Us
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 4. Events Band ("Come Experience in person") */}
      <section className="bg-white pb-20 sm:pb-24 lg:pb-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <h2 className="text-3xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.4rem]">
            Come Experience{' '}
            <span className="font-serif-italic font-semibold text-cfi-blue">in person</span>
          </h2>

          <div className="mt-10 grid gap-6 md:grid-cols-[1.38fr_1fr] lg:gap-8">
            <Link
              to="/jamsummit"
              className="cfi-blue-card-gradient cfi-ring-corner group flex min-h-[300px] flex-col justify-between rounded-[2rem] p-8 text-white shadow-lg shadow-blue-950/15 transition hover:opacity-95 sm:min-h-[330px] sm:p-10 lg:p-11"
            >
              <div className="relative z-10">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-100">
                  Flagship Gathering
                </span>
                <h3 className="mt-6 text-3xl font-extrabold tracking-[-0.02em] sm:text-[2.15rem]">
                  {settings.event_name}
                </h3>
                <p className="mt-3 max-w-md text-[15px] leading-[1.65] text-blue-100/95">
                  {settings.jamsummit_hero_subtitle}
                </p>
              </div>
              <span className="btn-touch relative z-10 mt-10 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-white px-7 py-2.5 text-sm font-bold text-cfi-navy shadow-sm transition group-hover:bg-blue-50">
                Register for Summit
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>

            <Link
              to="/register"
              className="group flex min-h-[300px] flex-col justify-between rounded-[2rem] border border-slate-200/80 bg-cfi-mist p-8 text-cfi-navy transition hover:border-cfi-blue/40 hover:shadow-md sm:min-h-[330px] sm:p-10 lg:p-11"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100/80 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-cfi-blue">
                  International Conference
                </span>
                <h3 className="mt-6 text-2xl font-extrabold tracking-[-0.02em] sm:text-[2rem]">
                  IPC 2027
                </h3>
                <p className="mt-3 text-[15px] leading-[1.65] text-slate-600">
                  Join delegates, alumni, and campus ministers across chapters for worship,
                  leadership labs, and fellowship.
                </p>
              </div>
              <span className="btn-touch mt-10 inline-flex min-h-11 w-fit items-center gap-2 rounded-full bg-cfi-royal px-7 py-2.5 text-sm font-bold text-white shadow-sm transition group-hover:bg-cfi-navy">
                Register for IPC 2027
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </span>
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Dark 4-Column Core Competence Band — ruled columns instead of boxed cards */}
      <section className="bg-cfi-navy-deep py-20 text-white sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="max-w-2xl">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-blue-300">
              <span className="h-px w-5 bg-blue-300/60" aria-hidden="true" />
              The Things That Come Naturally to Us
            </p>
            <h2 className="mt-3 text-3xl font-extrabold tracking-[-0.025em] sm:text-[2.4rem]">
              Our Core Competence.
            </h2>
          </div>

          <div className="mt-14 grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-9">
            {[
              {
                num: '01',
                title: 'Ministry Excellence',
                desc: 'Raising vibrant campus fellowships anchored in Scripture, prayer, and worship.',
              },
              {
                num: '02',
                title: 'Leadership Development',
                desc: 'Deliberate mentoring that equips students to lead with integrity on and off campus.',
              },
              {
                num: '03',
                title: 'Youth Development',
                desc: 'Training young people sound in spirit, soul, and body to excel in their chosen fields.',
              },
              {
                num: '04',
                title: 'National Transformation',
                desc: 'Sending graduates into business, politics, arts, and professions to enforce Kingdom impact.',
              },
            ].map((item, idx) => (
              <div
                key={item.num}
                data-reveal=""
                data-reveal-delay={String((idx % 4) + 1)}
                className="border-t border-white/20 pt-6"
              >
                <span className="text-[11px] font-extrabold tracking-[0.18em] text-blue-300 tabular-nums">
                  {item.num}
                </span>
                <h3 className="mt-4 text-lg font-extrabold tracking-tight text-white">
                  {item.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-[1.65] text-blue-100/80">{item.desc}</p>
              </div>
            ))}
          </div>

          <p className="mt-12 border-t border-white/10 pt-6 text-[13px] font-medium italic text-blue-200/90">
            &ldquo;We graduate from school, but we don&apos;t graduate from CFi.&rdquo;
          </p>
        </div>
      </section>

      {/* 6. Community Strip ("Stay Connected With @cfireal") */}
      <section className="bg-cfi-mist py-20 sm:py-24 lg:py-28">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
                <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
                Community &amp; Media
              </p>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.15rem]">
                Stay Connected With @cfireal
              </h2>
            </div>
            <Link
              to="/media"
              className="btn-touch inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-6 text-xs font-bold text-cfi-navy transition hover:border-cfi-blue hover:text-cfi-blue"
            >
              Open Media Gallery
            </Link>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3 lg:gap-7">
            {channels.map((ch, idx) => (
              <article
                key={ch.key}
                data-reveal=""
                data-reveal-delay={String(idx + 1)}
                className="flex flex-col justify-between rounded-[1.5rem] border border-slate-200/80 bg-white p-7 transition hover:border-cfi-blue/40 hover:shadow-md sm:p-8"
              >
                <div>
                  {ch.badge}
                  <h3 className="mt-6 text-[17px] font-extrabold text-cfi-navy">{ch.title}</h3>
                  <p className="mt-2.5 text-sm leading-[1.65] text-slate-600">{ch.text}</p>
                </div>
                <a
                  href={ch.href}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-link mt-6 inline-flex w-fit items-center gap-1.5 text-xs font-bold text-cfi-blue hover:underline"
                >
                  {ch.linkLabel}
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6b. First Time Here? Interactive FAQ Split */}
      <section className="bg-white py-20 sm:py-24 lg:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-16 lg:px-10">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-[2rem] bg-cfi-navy shadow-lg shadow-blue-950/12">
              <img
                src={welcomePhoto}
                alt="Smiling CFi member welcoming new students"
                loading="lazy"
                className="aspect-[4/5] w-full object-cover object-top"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
              First Time Here?
            </p>
            <h2 className="mt-3 text-3xl font-extrabold leading-[1.12] tracking-[-0.025em] text-cfi-navy sm:text-[2.4rem]">
              New to CFi{' '}
              <span className="font-serif-italic font-semibold text-cfi-blue">on campus?</span>
            </h2>
            <p className="mt-4 max-w-xl text-[15px] leading-[1.7] text-slate-600">
              Walking into a new fellowship can feel unfamiliar. Here are quick answers before your
              first visit.
            </p>

            <div className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {FIRST_TIME_FAQS.map((item, idx) => {
                const isOpen = openVisitFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenVisitFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 py-5 text-left text-[15px] font-extrabold text-cfi-navy transition hover:text-cfi-blue"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-cfi-blue transition ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="pb-5 text-sm leading-[1.65] text-slate-600">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>

            <Link
              to="/register"
              className="btn-touch mt-8 inline-flex items-center gap-2.5 rounded-full bg-cfi-navy px-7 text-sm font-bold text-white transition hover:bg-cfi-blue"
            >
              Plan Your Visit
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 7. Freshers & Graduates Connect Hook + Blue CTA Banner */}
      <section className="px-5 py-20 sm:px-8 sm:py-24 lg:px-10 lg:py-28">
        <div className="mx-auto mb-8 grid max-w-7xl gap-8 rounded-[2rem] border border-slate-200/80 bg-white p-7 sm:p-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              Freshers &amp; Graduates Connect
            </p>
            <h3 className="mt-2 text-xl font-extrabold tracking-[-0.02em] text-cfi-navy sm:text-2xl">
              Just got admission, or graduating soon?
            </h3>
            <p className="mt-2 max-w-2xl text-[15px] leading-[1.65] text-slate-600">
              We love to share in your joy and connect you with a CFi chapter near you across 62+
              tertiary institutions, or welcome you into our alumni family.
            </p>
            <Link
              to="/register"
              className="btn-touch mt-6 inline-flex shrink-0 items-center justify-center rounded-full bg-cfi-navy px-7 text-sm font-bold text-white transition hover:bg-cfi-blue"
            >
              Connect With Us
            </Link>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5 lg:col-span-5">
            {freshersPhotos.map((photo, idx) => (
              <div
                key={`${photo.src.slice(0, 40)}-${idx}`}
                className="overflow-hidden rounded-2xl bg-cfi-mist shadow-sm"
              >
                <img
                  src={photo.src}
                  alt={photo.alt}
                  loading="lazy"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (img.src !== photo.fallback) {
                      img.src = photo.fallback;
                    }
                  }}
                  className="aspect-[3/4] w-full object-cover object-top transition duration-300 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="cfi-banner-gradient mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[2rem] px-7 py-12 text-white sm:flex-row sm:items-center sm:px-12 sm:py-16 lg:px-14">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-200">
              {settings.event_name}
            </p>
            <h2 className="mt-2.5 max-w-xl text-2xl font-extrabold leading-tight tracking-[-0.02em] sm:text-[2.1rem]">
              Ready to Be Part of What God is Doing on Campus?
            </h2>
          </div>
          <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row">
            <Link
              to="/register"
              className="btn-touch inline-flex items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-cfi-navy transition hover:bg-blue-50"
            >
              Register Now
            </Link>
            <Link
              to="/jamsummit"
              className="btn-touch inline-flex items-center justify-center rounded-full border border-white/30 px-7 text-sm font-bold text-white transition hover:bg-white/10"
            >
              Explore JamSummit
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
