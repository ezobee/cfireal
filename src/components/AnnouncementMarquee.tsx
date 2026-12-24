import { Link } from 'react-router-dom';
import { useSite } from '../context/SiteContext';

export function AnnouncementMarquee() {
  const { data } = useSite();
  const { settings } = data;

  const isPreorderClosed =
    Boolean(settings.preorders_closed) ||
    (!Number.isNaN(Date.parse(settings.preorder_cutoff_wat)) &&
      Date.now() > Date.parse(settings.preorder_cutoff_wat));

  const items = [
    settings.event_name || 'JAM Summit 2027',
    'March 23–28, 2027',
    settings.jamsummit_eyebrow || 'Theme: Call of Duty • Luke 19:13',
    '62+ Campuses Across Nigeria',
    settings.registration_open ? 'Delegate Registration Open' : 'Registration Closed',
    isPreorderClosed ? 'Merch Preorders Closed' : 'Official Merch Preorders Live',
  ];

  // Duplicate items once so the CSS loop wraps seamlessly
  const track = [...items, ...items];

  return (
    <div
      className="cfi-marquee overflow-hidden border-b border-white/10 bg-cfi-navy-deep py-3 text-blue-100"
      aria-label="Summit announcements"
    >
      <div className="cfi-marquee-track">
        {track.map((label, idx) => (
          <Link
            key={`${label}-${idx}`}
            to={label.toLowerCase().includes('merch') ? '/merch' : '/jamsummit'}
            className="inline-link inline-flex shrink-0 items-center whitespace-nowrap px-6 text-[11px] font-bold uppercase tracking-[0.18em] transition hover:text-white"
          >
            <span>{label}</span>
            <span className="ml-6 h-1 w-1 rounded-full bg-blue-400/70" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </div>
  );
}
