import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Download,
  Globe2,
  Layers,
  MapPin,
  Music2,
  ShoppingBag,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { Countdown } from '../components/Countdown';
import { formatWatDate, getInitials } from '../lib/format';
import jamsummitLogo from '../assets/jamsummit.png';
import jamsummitHeroVideo from '../assets/jamsummit-hero.mp4';
import codSlide1 from '../assets/flyers/cod-slide-1.webp';
import codSlide2 from '../assets/flyers/cod-slide-2.webp';
import codSlide3 from '../assets/flyers/cod-slide-3.webp';
import codSlide4 from '../assets/flyers/cod-slide-4.webp';
import codSlide5 from '../assets/flyers/cod-slide-5.webp';
import codSlide6 from '../assets/flyers/cod-slide-6.webp';

const COD_SLIDES = [
  { src: codSlide1, title: 'The Call Has Been Made', caption: 'Will you answer?' },
  { src: codSlide2, title: 'Not Time to Be Passive', caption: 'Assignment. Purpose. Mandate.' },
  { src: codSlide3, title: 'Occupy Till I Come', caption: 'Luke 19:13' },
  { src: codSlide4, title: 'More Than Spectators', caption: 'Ready to serve, stand & fulfil.' },
  { src: codSlide5, title: 'Theme: Call of Duty', caption: 'JAM Summit 2027' },
  { src: codSlide6, title: 'The Mission Begins Here', caption: 'Challenge, equip & commission.' },
];

export function JamSummitPage() {
  const { data } = useSite();
  const { settings, copy, executives } = data;
  const [isMuted, setIsMuted] = useState(true);
  const [scheduleFilter, setScheduleFilter] = useState<string>('ALL');
  const [lightboxSlide, setLightboxSlide] = useState<(typeof COD_SLIDES)[number] | null>(null);

  const isPreorderClosed =
    Boolean(settings.preorders_closed) ||
    (!Number.isNaN(Date.parse(settings.preorder_cutoff_wat)) &&
      Date.now() > Date.parse(settings.preorder_cutoff_wat));

  const heroVideoSrc = settings.jamsummit_hero_video_url || jamsummitHeroVideo;

  const experiences = [
    {
      icon: Music2,
      title: 'Unlimited Worship',
      text: 'Powerful praise and prayer moments lifting one unified sound across campuses.',
      featured: true,
    },
    {
      icon: Layers,
      title: 'Life-Transforming Truth',
      text: 'The Gospel taught boldly to equip believers for the Great Commission beyond campus walls.',
      featured: false,
    },
    {
      icon: Globe2,
      title: 'Fresh Vision & Connection',
      text: 'Receive fresh vision for the future and connect with passionate believers across chapters.',
      featured: false,
    },
  ];

  const volunteerUnits = [
    'Media',
    'Venue Management',
    'Welfare',
    'Accommodation',
    'HelpDesk',
    'Guest Management',
    'Organizing',
    'Protocol & Ushering',
    'Sanitation',
    'Security',
    'Medical',
    'Logistics',
  ];

  const schedule = [
    {
      day: 'DAY 01',
      title: copy.schedule_day1_title || 'Arrival, Check-In & Opening Rally (March 23)',
      desc:
        copy.schedule_day1_desc ||
        'Delegate arrival, accreditation, opening worship night, and welcome charge.',
      time: copy.schedule_day1_time || 'Mar 23 • 4:00 PM WAT',
    },
    {
      day: 'DAY 02–04',
      title:
        copy.schedule_day2_title ||
        'Word, Worship, & Syndicate Session (March 24–27)',
      desc:
        copy.schedule_day2_desc ||
        'Daily morning charges, Syndicate Session, Morning Session, and Evening Session.',
      time: copy.schedule_day2_time || 'Mar 24–27 • All Day WAT',
    },
    {
      day: 'FINALE',
      title: copy.schedule_day3_title || 'Grand Finale & Commissioning Service (March 28)',
      desc:
        copy.schedule_day3_desc ||
        'Impartation, thanksgiving, and Experience Night.',
      time: copy.schedule_day3_time || 'Mar 28 • Morning WAT',
    },
  ];

  return (
    <div className="bg-white">
      {/* Spotlight Hero with autoplaying looping MP4 video behind navy gradient overlay */}
      <section className="relative overflow-hidden bg-cfi-navy-deep pb-20 pt-16 text-center text-white sm:pb-24 sm:pt-20">
        <video
          key={heroVideoSrc}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          preload="auto"
          poster={settings.jamsummit_hero_image_url || codSlide5}
          src={heroVideoSrc}
          className="absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-b from-cfi-navy-deep/80 via-cfi-navy/65 to-cfi-navy-deep/90"
          aria-hidden="true"
        />

        {/* Sound toggle pill */}
        <button
          type="button"
          onClick={() => setIsMuted((prev) => !prev)}
          aria-label={isMuted ? 'Unmute hero video' : 'Mute hero video'}
          className="absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-cfi-navy-deep/60 px-3.5 text-xs font-bold text-white backdrop-blur-md transition hover:bg-white/20"
        >
          {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          <span className="hidden sm:inline">{isMuted ? 'Sound Off' : 'Sound On'}</span>
        </button>

        <div className="relative z-10 mx-auto max-w-4xl px-4 sm:px-6">
          <img
            src={settings.jamsummit_hero_image_url || jamsummitLogo}
            alt={settings.jamsummit_hero_title || settings.event_name}
            className="mx-auto mb-5 h-24 w-24 rounded-2xl object-contain sm:h-28 sm:w-28"
          />

          <span className="inline-flex items-center rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-blue-100 backdrop-blur-sm">
            {settings.jamsummit_eyebrow || 'Theme: Call of Duty • Luke 19:13'}
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight drop-shadow-sm sm:text-5xl lg:text-6xl">
            {settings.jamsummit_hero_title || settings.event_name}
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-blue-50 sm:text-base">
            {settings.jamsummit_hero_subtitle}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-blue-100 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-blue-300" />
              March 23–28, 2027
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-blue-300" />
              {settings.venue}
            </span>
            <a
              href="https://instagram.com/cfi_jamsummit"
              target="_blank"
              rel="noreferrer"
              className="underline decoration-white/40 underline-offset-4 transition hover:text-white"
            >
              @cfi_jamsummit
            </a>
          </div>

          <div className="mt-8 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center">
            <Link
              to="/register"
              className="btn-touch inline-flex items-center justify-center gap-2 rounded-full bg-white px-7 text-sm font-bold text-cfi-navy shadow-lg transition hover:bg-blue-50"
            >
              {settings.jamsummit_hero_cta || 'Register as Delegate'}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#call-of-duty-brief"
              className="btn-touch inline-flex items-center justify-center rounded-full border border-white/30 bg-white/10 px-7 text-sm font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              View Summit Brief
            </a>
          </div>
        </div>
      </section>

      {/* Overlapping 4 countdown cards */}
      <section className="relative z-10 mx-auto -mt-12 max-w-4xl px-4 sm:-mt-14 sm:px-6">
        <Countdown targetWatIso={settings.event_date_wat} variant="cards" />
      </section>

      {/* Official Call of Duty Brief & 6 Flyers */}
      <section id="call-of-duty-brief" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
              Official Theme Brief • Luke 19:13
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
              Call of Duty — The Mission Begins Here
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              There is a world beyond our immediate surroundings that needs to hear about Jesus.
              This is not the time to be passive — tap any official flyer below to view or
              download.
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {COD_SLIDES.map((slide) => (
            <button
              key={slide.title}
              type="button"
              onClick={() => setLightboxSlide(slide)}
              className="group overflow-hidden rounded-2xl border border-cfi-border bg-cfi-navy text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="aspect-[3/4] w-full overflow-hidden">
                <img
                  src={slide.src}
                  alt={`${slide.title} — ${slide.caption}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
              </div>
              <div className="bg-white p-2.5">
                <p className="truncate text-[11px] font-extrabold text-cfi-navy">{slide.title}</p>
                <p className="truncate text-[10px] font-medium text-slate-500">{slide.caption}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* The summit of our lives */}
      <section className="mx-auto max-w-6xl px-5 py-20 sm:px-8 sm:py-24">
        <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
          <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
          Summit Experience
        </p>
        <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.15rem]">
          {copy.home_highlights_title || 'The summit of our lives'}
        </h2>

        <div className="mt-10 grid gap-6 md:grid-cols-3 lg:gap-7">
          {experiences.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[1.5rem] border border-slate-200/80 bg-white p-7 sm:p-8"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.featured ? 'bg-cfi-royal text-white' : 'bg-cfi-ice text-cfi-blue'
                    }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-6 text-[17px] font-extrabold text-cfi-navy">{item.title}</h3>
                <p className="mt-2.5 text-sm leading-[1.65] text-slate-600">{item.text}</p>
              </div>
            );
          })}
        </div>

        {/* Merch Preorder CTA Block using the exact same card, badge & button pattern */}
        <div className="mt-8 rounded-[1.75rem] border border-slate-200/80 bg-white p-7 sm:p-9">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cfi-navy p-1.5">
                <img
                  src={jamsummitLogo}
                  alt="JAM Summit Merch badge"
                  className="h-full w-full object-contain"
                />
              </div>
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cfi-ice px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cfi-blue">
                  <ShoppingBag className="h-3.5 w-3.5" />
                  {isPreorderClosed ? 'Preorders Closed' : 'Official Preorder Merch'}
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-cfi-navy sm:text-2xl">
                  Wear {settings.event_name} With Pride
                </h3>
                <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
                  {isPreorderClosed
                    ? 'The preorder window has closed for this edition. Browse the collection catalog and check pickup instructions.'
                    : `Reserve tees, hoodies, caps, and wristbands before ${formatWatDate(settings.preorder_cutoff_wat)}. Pick up at ${settings.pickup_location}.`}
                </p>
              </div>
            </div>

            <Link
              to="/merch"
              className="btn-touch inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white shadow-sm transition hover:bg-cfi-navy md:w-auto"
            >
              {isPreorderClosed ? 'View Merch' : 'Preorder Merch'}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Summit Schedule — clean ruled editorial timetable */}
      <section id="summit-schedule" className="bg-cfi-mist py-20 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
                <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
                Program Outline
              </p>
              <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.15rem]">
                Summit Schedule
              </h2>
            </div>
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-slate-500">
              All times in WAT (UTC+1)
            </span>
          </div>

          <div className="mt-8 flex flex-wrap gap-5 border-b border-slate-200" role="tablist" aria-label="Filter schedule by day">
            {[
              { id: 'ALL', label: 'All Days' },
              { id: 'DAY 01', label: 'Day 1' },
              { id: 'DAY 02–05', label: 'Days 2–5' },
              { id: 'FINALE', label: 'Finale' },
            ].map((tab) => {
              const active = scheduleFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setScheduleFilter(tab.id)}
                  className={`inline-link min-h-11 border-b-2 pb-2.5 text-xs font-extrabold uppercase tracking-[0.14em] transition ${
                    active
                      ? 'border-cfi-blue text-cfi-blue'
                      : 'border-transparent text-slate-500 hover:text-cfi-navy'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="divide-y divide-slate-200 border-b border-slate-200">
            {schedule
              .filter((row) => scheduleFilter === 'ALL' || row.day === scheduleFilter)
              .map((row) => (
              <div
                key={row.day}
                className="flex flex-col gap-3 py-7 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8 sm:py-8"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:gap-8">
                  <span className="w-24 shrink-0 text-[11px] font-extrabold uppercase tracking-[0.16em] text-cfi-blue tabular-nums">
                    {row.day}
                  </span>
                  <div>
                    <h3 className="text-[17px] font-extrabold tracking-tight text-cfi-navy">
                      {row.title}
                    </h3>
                    <p className="mt-1.5 max-w-xl text-sm leading-[1.65] text-slate-600">
                      {row.desc}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-xs font-bold text-slate-500 tabular-nums sm:text-right">
                  {row.time}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Official Volunteer Units */}
      <section className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl bg-cfi-navy p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-blue-300">
                Serve at JAM Summit 2027
              </p>
              <h2 className="mt-1 text-2xl font-extrabold sm:text-3xl">
                Official Volunteer Units
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-blue-100">
                The Kingdom needs more than spectators. Join any of the 12 official units serving
                at JAM Summit 2027.
              </p>
            </div>
            <a
              href="https://forms.gle/ESeK8DMHhtu5QiVj6"
              target="_blank"
              rel="noreferrer"
              className="btn-touch inline-flex shrink-0 items-center justify-center rounded-full bg-white px-5 text-xs font-bold text-cfi-navy hover:bg-blue-50"
            >
              Volunteer Form
            </a>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {volunteerUnits.map((unit) => (
              <span
                key={unit}
                className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-blue-50"
              >
                {unit}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Editions Strip */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
          Legacy &amp; Momentum
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
          Recent Editions
        </h2>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-cfi-border bg-cfi-mist p-5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cfi-blue">
              2025 Edition
            </span>
            <h3 className="mt-1 text-xl font-extrabold text-cfi-navy">Limitless</h3>
          </div>
          <div className="rounded-2xl border border-cfi-border bg-cfi-mist p-5">
            <span className="text-xs font-extrabold uppercase tracking-wider text-cfi-blue">
              2026 Edition
            </span>
            <h3 className="mt-1 text-xl font-extrabold text-cfi-navy">Illuminate</h3>
          </div>
          <div className="cfi-blue-card-gradient rounded-2xl p-5 text-white shadow-md">
            <span className="text-xs font-extrabold uppercase tracking-wider text-blue-100">
              2027 Edition
            </span>
            <h3 className="mt-1 text-xl font-extrabold">Call of Duty</h3>
          </div>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          Registration categories: Undergraduates / Youths and Alumni / Friends of CFi. Follow{' '}
          <a
            href="https://instagram.com/cfi_jamsummit"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-cfi-blue underline underline-offset-4"
          >
            @cfi_jamsummit
          </a>{' '}
          for live announcements and recaps.
        </p>
      </section>

      {/* Registration Tracks & Fees (from official JAM Summit 2027 registration site & form) */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
              Delegate Registration • March 23–28, 2027
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
              Choose Your Registration Track
            </h2>
          </div>
          <a
            href="https://forms.gle/SuuSmS3HFbaPuQak7"
            target="_blank"
            rel="noreferrer"
            className="btn-touch inline-flex w-fit items-center gap-2 rounded-full border border-slate-300 bg-white px-5 text-xs font-bold text-cfi-navy hover:border-cfi-blue"
          >
            Official Google Form
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-600">
          Registration covers access to all JAM Summit sessions, accommodation, summit materials,
          worship experiences, teaching sessions, activities, and other experiences. Pay via bank
          transfer to <strong className="text-cfi-navy">GTB — 0031945047 (CFI/Jam Summit)</strong>{' '}
          and upload your proof of payment.
        </p>

        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div className="flex flex-col justify-between rounded-3xl border border-cfi-border bg-white p-7 shadow-sm">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-cfi-ice px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-cfi-blue">
                  Students, Youths &amp; Non-CFites
                </span>
                <span className="text-lg font-extrabold text-cfi-navy">₦3,000</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-cfi-navy">
                Undergraduate, Non-CFite &amp; Bulk
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                For undergraduates, friends of CFi, and young people ready for unlimited worship,
                teaching, and fresh vision. Official chapter reps can also submit Bulk Registration
                at ₦3,000 per delegate.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-touch mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-cfi-royal px-6 text-sm font-bold text-white hover:bg-cfi-navy"
            >
              Register Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="flex flex-col justify-between rounded-3xl bg-cfi-navy p-7 text-white shadow-lg">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-white/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-blue-100">
                  Alumni &amp; Mentors
                </span>
                <span className="text-lg font-extrabold text-white">₦7,000</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold">Alumni Delegate Registration</h3>
              <p className="mt-2 text-sm leading-relaxed text-blue-100">
                For CFi graduates, mentors, and senior friends reuniting to worship, reconnect, and
                invest in the next generation. Helpdesk: cfijamsummitreg@gmail.com • 09133829550 •
                08162237913.
              </p>
            </div>
            <Link
              to="/register"
              className="btn-touch mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 text-sm font-bold text-cfi-navy hover:bg-blue-50"
            >
              Register as Alumni
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <p className="mt-5 text-xs font-semibold italic text-slate-500">
          &ldquo;Your confirmation email validates your registration. See you at Jam Summit
          2027.&rdquo; — Featured minister: Rev. Kelechi Jombo
        </p>
      </section>

      {/* Speakers / Hosts Lineup */}
      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
          Ministers &amp; Committee
        </p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
          Speakers &amp; Hosts Lineup
        </h2>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {executives.slice(0, 4).map((person) => (
            <div
              key={person.id}
              className="rounded-2xl border border-cfi-border bg-white p-6 text-center shadow-sm"
            >
              <div className="mx-auto flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-cfi-navy to-cfi-royal text-base font-extrabold text-white shadow-md">
                {person.photo_url ? (
                  <img
                    src={person.photo_url}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  getInitials(person.name)
                )}
              </div>
              <h3 className="mt-4 text-sm font-extrabold text-cfi-navy">{person.name}</h3>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{person.role}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Flyer Lightbox */}
      {lightboxSlide && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/92 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxSlide(null)}
        >
          <div
            className="mb-4 flex w-full max-w-3xl items-center justify-between gap-3 text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <p className="text-sm font-bold">{lightboxSlide.title}</p>
              <p className="text-xs text-slate-300">{lightboxSlide.caption}</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href={lightboxSlide.src}
                download
                className="btn-touch inline-flex items-center gap-1.5 rounded-full bg-white px-4 text-xs font-bold text-cfi-navy"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </a>
              <button
                type="button"
                onClick={() => setLightboxSlide(null)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/25 hover:bg-white/10"
                aria-label="Close flyer viewer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <img
            src={lightboxSlide.src}
            alt={lightboxSlide.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[78vh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}
    </div>
  );
}
