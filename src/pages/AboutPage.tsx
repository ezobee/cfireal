import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Compass, MapPin } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { getInitials } from '../lib/format';
import jamsummitLogo from '../assets/jamsummit.png';

const SPIRIT_VALUES = [
  {
    badge: 'C',
    title: 'Creativity',
    text: 'Excellence, talent, aptitude, tactfulness, and intelligence.',
  },
  {
    badge: 'F',
    title: 'Friendship',
    text: 'Teamwork, trust, warmth, humility, integrity, decency, and modesty.',
  },
  {
    badge: 'i',
    title: 'Impossibilities',
    text: 'High optimism, innovation, and an achievement-oriented mindset.',
  },
  {
    badge: 'REAL',
    title: 'Real',
    text: 'Down-to-earth, no forming, just as you are.',
  },
  {
    badge: 'BASE',
    title: 'Spiritual Fervency',
    text: 'Our foundation: grounded in the Word, prayer, and worship.',
  },
];

const MAIN_ATTACK = [
  'Soul Winning (Evangelism)',
  'Discipleship',
  'Leadership Development',
  'Academic Excellence',
];

const OBJECTIVES = [
  {
    text: 'To identify and retain members of the mission in tertiary institutions.',
    ref: 'John 17:12; Heb. 10:24–25',
  },
  {
    text: 'To serve as a grooming ground for the future leadership of the mission in particular and the church in general.',
    ref: '2 Tim. 2:2; 1 Tim. 4:12–16',
  },
  {
    text: 'To generate friendship and fellowship amongst members of the mission and members of other ministries within and outside campus.',
    ref: '1 Pet. 2:17b; Acts 2:44–47',
  },
  {
    text: 'To encourage optimum co-operation in academic and social experiences on campus.',
    ref: '2 Thess. 3:13; Gal. 6:10',
  },
  {
    text: 'To encourage alliances of members in the pursuit of prospects outside campus — ministry, business, profession, politics, and more.',
    ref: 'Acts 18:3',
  },
  {
    text: 'To carry out on campus the vision of evangelism, our supreme task.',
    ref: '2 Cor. 5:17, 20a',
  },
  {
    text: 'To sustain our common faith in Christ on campus.',
    ref: 'Eph. 5:19; Heb. 3:12–13',
  },
];

const GOALS = [
  'Strengthening the confession and profession of our faith in Christ through fellowship.',
  'Attainment and pursuit of academic excellence through lawful co-operation.',
  'Creating partnerships from campus for ministry, business, profession, social, and politics to effect positive change in society.',
];

const IDENTITY_ITEMS = [
  { label: 'Target Audience', value: 'Undergraduates and youths in general.' },
  { label: 'Core Message', value: 'The Gospel of our Lord Jesus Christ.' },
  { label: 'Method', value: 'Creative dynamism inspired by the Holy Spirit.' },
  { label: 'Motto', value: "Using God's love to groom the future today." },
  { label: 'Our Drive', value: 'The pursuit of excellence.' },
  {
    label: 'Core Purpose',
    value: "Enforcing God's kingdom in our immediate environment, society, our nation, and the nations of the earth.",
  },
  {
    label: 'Core Competence',
    value: 'Ministry excellence, leadership development, youth empowerment, national transformation.',
  },
  {
    label: 'Tools',
    value: 'Music/Dance/Drama outreach programs, small group meetings, academic excellence, showing love, leadership training programs, academics & relationships seminars, fellowship planting, and more.',
  },
];

export function AboutPage() {
  const { data } = useSite();
  const { copy, settings, executives } = data;

  return (
    <div className="bg-white">
      {/* Header & Banner */}
      <section className="mx-auto max-w-7xl px-5 pb-16 pt-16 text-center sm:px-8 sm:pt-24 lg:px-10">
        <span className="inline-flex items-center gap-2 rounded-full bg-cfi-ice px-4 py-1.5 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
          About Christian Fellowship International
        </span>
        <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-extrabold leading-tight tracking-tight text-cfi-navy sm:text-5xl">
          Raising Leaders Sound in{' '}
          <span className="font-serif-italic font-semibold text-cfi-blue">
            Spirit, Soul &amp; Body.
          </span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
          Founded in the 1990/91 academic session at the Sports Complex, University of Benin.
        </p>

        <div className="cfi-banner-gradient cfi-ring-pattern relative mx-auto mt-10 flex min-h-52 max-w-5xl flex-col items-center justify-center overflow-hidden rounded-3xl text-white shadow-xl shadow-blue-950/15 sm:min-h-72">
          {copy.about_banner_image_url ? (
            <img
              src={copy.about_banner_image_url}
              alt="Christian Fellowship International gathering"
              loading="lazy"
              className="h-52 w-full object-cover sm:h-72"
            />
          ) : (
            <div className="px-6 py-10">
              <img
                src={jamsummitLogo}
                alt="JAM Summit emblem"
                className="mx-auto mb-4 h-16 w-16 object-contain sm:h-20 sm:w-20"
              />
              <p className="max-w-xl text-lg font-bold leading-snug sm:text-2xl">
                {copy.about_jamsummit}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Our History + Vision & Mission */}
      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:px-8 md:grid-cols-12 md:items-start lg:gap-14 lg:px-10 lg:py-20">
        <div className="md:col-span-6">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
            <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
            Our History
          </p>
          <h2 className="mt-3 text-2xl font-extrabold leading-[1.15] tracking-[-0.025em] text-cfi-navy sm:text-[2.1rem]">
            Using God&apos;s Love to Groom the Future Today.
          </h2>
          <p className="mt-5 text-[15px] leading-[1.75] text-slate-600 sm:text-base">
            {copy.about_history}
          </p>
          <p className="mt-6 border-l-2 border-cfi-blue pl-4 text-[13px] font-medium leading-[1.65] text-slate-600">
            Rooted in Church of God Mission International. Vision birthed by Archbishop B.A. Idahosa
            at Faith Arena after a Sunday service, welcoming believers across Christian
            denominations.
          </p>
        </div>

        <div className="space-y-5 md:col-span-6">
          <div className="rounded-[1.75rem] bg-cfi-navy p-8 text-white shadow-md sm:p-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-300">
              Vision (The End Picture)
            </p>
            <p className="mt-3 text-[15px] leading-[1.7] text-blue-50 sm:text-base">
              {copy.about_vision}
            </p>
          </div>
          <div className="rounded-[1.75rem] border border-slate-200/80 bg-cfi-mist p-8 text-cfi-navy sm:p-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              Our Mission (Purpose of Our Vision)
            </p>
            <p className="mt-3 text-[15px] leading-[1.7] text-slate-700 sm:text-base">
              {copy.about_mission}
            </p>
          </div>
        </div>
      </section>

      {/* The Spirit of CFites: CFi Real — clean top-border editorial columns */}
      <section className="bg-cfi-mist py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-10">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
            <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
            Values &amp; Attitude
          </p>
          <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.15rem]">
            The Spirit of CFites:{' '}
            <span className="font-serif-italic font-semibold text-cfi-blue">C F i Real</span>
          </h2>
          <p className="mt-2.5 max-w-2xl text-[15px] text-slate-600">
            Lived out on the foundation of Spiritual Fervency.
          </p>

          <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-7">
            {SPIRIT_VALUES.map((item) => (
              <div key={item.title} className="border-t-2 border-cfi-navy/15 pt-5">
                <span className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-cfi-blue">
                  {item.badge}
                </span>
                <h3 className="mt-2.5 text-base font-extrabold text-cfi-navy">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-[1.65] text-slate-600">{item.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-14 border-t border-slate-200 pt-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              Main Attack
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MAIN_ATTACK.map((pillar) => (
                <div
                  key={pillar}
                  className="flex items-center gap-3 text-[15px] font-bold text-cfi-navy"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-cfi-blue" />
                  <span>{pillar}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Objectives & Goals — clean ruled editorial list (no stacked card soup) */}
      <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <p className="inline-flex items-center gap-2.5 text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
              <span className="h-px w-5 bg-cfi-blue/50" aria-hidden="true" />
              Specific Actions Required
            </p>
            <h2 className="mt-2.5 text-2xl font-extrabold tracking-[-0.025em] text-cfi-navy sm:text-[2.15rem]">
              Our Objectives
            </h2>
            <ul className="mt-8 divide-y divide-slate-200 border-y border-slate-200">
              {OBJECTIVES.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex flex-col gap-2 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                >
                  <div className="flex gap-4">
                    <span className="shrink-0 text-xs font-extrabold tracking-widest text-cfi-blue tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <p className="text-[14.5px] leading-[1.65] text-slate-700">{obj.text}</p>
                  </div>
                  <p className="shrink-0 pl-8 text-[11px] font-bold text-slate-500 sm:pl-0 sm:text-right">
                    {obj.ref}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-8 lg:col-span-5">
            <div className="rounded-[1.75rem] bg-cfi-navy p-8 text-white shadow-lg sm:p-9">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-blue-300">
                Summary of Objectives
              </p>
              <h2 className="mt-2 text-2xl font-extrabold">Our Goals</h2>
              <ul className="mt-6 space-y-4">
                {GOALS.map((goal) => (
                  <li key={goal} className="flex items-start gap-3 text-[14.5px] leading-relaxed text-blue-50">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-300" />
                    <span>{goal}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[1.75rem] border border-slate-200/80 bg-cfi-mist p-7 sm:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-cfi-blue">
                Ministry DNA
              </p>
              <dl className="mt-5 divide-y divide-slate-200/80">
                {IDENTITY_ITEMS.map((entry) => (
                  <div key={entry.label} className="py-3 first:pt-0 last:pb-0">
                    <dt className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-cfi-navy">
                      {entry.label}
                    </dt>
                    <dd className="mt-1 text-[13px] leading-[1.6] text-slate-600">{entry.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* Meet Our Leaders */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">Leadership</p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-cfi-navy sm:text-3xl">
              Meet Our Leaders
            </h2>
          </div>
          <Link
            to="/executives"
            className="btn-touch inline-flex items-center gap-1.5 rounded-full border border-cfi-border bg-white px-5 text-xs font-bold text-cfi-navy hover:border-cfi-blue hover:text-cfi-blue"
          >
            View All Executives
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {executives
            .filter((exec) => exec.is_visible !== false)
            .slice(0, 4)
            .map((exec) => (
              <div
                key={exec.id}
                className="rounded-2xl border border-cfi-border bg-white p-5 shadow-sm"
              >
                <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br from-blue-100 to-blue-50">
                  {exec.photo_url ? (
                    <img
                      src={exec.photo_url}
                      alt={exec.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-cfi-navy text-lg font-extrabold text-white shadow-md">
                      {getInitials(exec.name)}
                    </span>
                  )}
                </div>
                <h3 className="mt-4 text-sm font-extrabold text-cfi-navy">{exec.name}</h3>
                <p className="mt-0.5 text-xs font-medium text-slate-500">{exec.role}</p>
              </div>
            ))}
        </div>
      </section>

      {/* Venue & Directions */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 sm:pb-20 lg:px-8">
        <div className="grid gap-6 rounded-3xl border border-cfi-border bg-cfi-mist p-6 sm:p-8 md:grid-cols-2 md:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-cfi-blue">
              Venue &amp; Directions
            </p>
            <h2 className="mt-2 text-2xl font-extrabold text-cfi-navy">{settings.venue}</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{copy.about_directions}</p>
          </div>
          <div className="space-y-3 rounded-2xl border border-cfi-border bg-white p-6 text-sm text-slate-700">
            <p className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
              <span>{settings.venue}</span>
            </p>
            <p className="flex items-start gap-2.5">
              <Compass className="mt-0.5 h-4 w-4 shrink-0 text-cfi-blue" />
              <span>{settings.service_times}</span>
            </p>
            <p className="pt-1 text-xs text-slate-500">Email: {settings.contact_email}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
