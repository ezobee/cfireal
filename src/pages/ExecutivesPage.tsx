import { ExternalLink } from 'lucide-react';
import { useSite } from '../context/SiteContext';
import { getInitials } from '../lib/format';

export function ExecutivesPage() {
  const { data } = useSite();

  return (
    <div className="bg-white pb-20">
      <section className="mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <span className="inline-flex items-center rounded-full bg-cfi-ice px-3.5 py-1 text-[11px] font-bold uppercase tracking-widest text-cfi-blue">
          Leadership
        </span>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-cfi-navy sm:text-4xl">
          Meet Our Executives
        </h1>
        <p className="mt-2 max-w-xl text-sm text-slate-600">
          The CFI and {data.settings.event_name} planning committee serving students this edition.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {data.executives
            .filter((exec) => exec.is_visible !== false)
            .map((exec) => (
            <article
              key={exec.id}
              className="rounded-3xl border border-cfi-border bg-white p-5 shadow-sm transition hover:border-cfi-blue/40 hover:shadow-md"
            >
              <div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-blue-100 to-blue-50">
                {exec.photo_url ? (
                  <img
                    src={exec.photo_url}
                    alt={exec.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-20 w-20 items-center justify-center rounded-full bg-cfi-navy text-xl font-extrabold text-white shadow-md">
                    {getInitials(exec.name)}
                  </span>
                )}
              </div>
              <h2 className="mt-5 text-base font-extrabold text-cfi-navy">{exec.name}</h2>
              <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-cfi-blue">
                {exec.role}
              </p>
              {exec.bio && <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{exec.bio}</p>}
              {exec.contact_url && (
                <a
                  href={exec.contact_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-link mt-4 inline-flex items-center gap-1 text-xs font-bold text-cfi-navy hover:text-cfi-blue"
                >
                  Connect
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
