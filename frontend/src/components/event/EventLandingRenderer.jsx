import { Calendar, Clock, Mail, MapPin, Phone, Video, CheckCircle2, Globe } from 'lucide-react';
import { resolveAssetUrl } from '../../api/axios.js';

const FONT_MAP = {
  sans: 'font-sans',
  serif: 'font-serif',
  mono: 'font-mono',
};

const formatEventDate = (dateValue) => {
  if (!dateValue) return '';
  return new Date(dateValue).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
};

function SectionContent({ section, event, primaryColor }) {
  const data = section.data || {};

  if (section.type === 'about') {
    return (
      <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-700 sm:text-base">
        {data.content || event.description}
      </p>
    );
  }

  if (section.type === 'schedule') {
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      return <p className="text-sm text-zinc-500">Schedule details will be announced soon.</p>;
    }
    return (
      <div className="space-y-3">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-4 sm:flex-row sm:items-start sm:gap-5"
          >
            <span
              className="shrink-0 font-mono text-xs font-semibold uppercase tracking-wide sm:w-28 sm:pt-0.5"
              style={{ color: primaryColor }}
            >
              {item.time || 'TBA'}
            </span>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">{item.title}</h3>
              {item.description && (
                <p className="mt-1 text-sm text-zinc-600">{item.description}</p>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (section.type === 'speakers') {
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      return <p className="text-sm text-zinc-500">Speaker lineup coming soon.</p>;
    }
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {items.map((sp, idx) => (
          <div key={idx} className="flex items-start gap-3.5 rounded-lg border border-zinc-200 bg-white p-4">
            {sp.imageUrl ? (
              <img
                src={resolveAssetUrl(sp.imageUrl)}
                alt={sp.name}
                className="h-14 w-14 shrink-0 rounded-full border border-zinc-200 object-cover"
              />
            ) : (
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold text-zinc-700">
                {sp.name?.charAt(0)?.toUpperCase() || 'S'}
              </div>
            )}
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-zinc-900">{sp.name}</h3>
              {sp.role && (
                <p className="text-xs font-medium" style={{ color: primaryColor }}>
                  {sp.role}
                </p>
              )}
              {sp.bio && <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">{sp.bio}</p>}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (section.type === 'sponsors') {
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      return <p className="text-sm text-zinc-500">Sponsors will be listed here.</p>;
    }
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {items.map((sp, idx) => (
          <div
            key={idx}
            className="flex flex-col items-start justify-between rounded-lg border border-zinc-200 bg-white p-4"
          >
            <div className="flex items-center gap-3">
              {sp.logoUrl ? (
                <img
                  src={resolveAssetUrl(sp.logoUrl)}
                  alt={sp.name}
                  className="h-10 w-10 rounded border border-zinc-200 object-contain bg-white p-1"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded border border-zinc-200 bg-stone-50 text-xs font-semibold text-zinc-600">
                  {sp.name?.charAt(0)?.toUpperCase() || 'P'}
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-zinc-900">{sp.name}</p>
                {sp.tier && <p className="text-xs text-zinc-500">{sp.tier}</p>}
              </div>
            </div>
            {sp.website && (
              <a
                href={sp.website}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-xs font-medium hover:underline"
                style={{ color: primaryColor }}
              >
                <Globe className="h-3 w-3" />
                Website
              </a>
            )}
          </div>
        ))}
      </div>
    );
  }

  if (section.type === 'venue') {
    const mode = data.mode || event.mode;
    const address = data.address || event.venue;
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-5 space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-900">
          {mode === 'online' ? (
            <Video className="h-4 w-4" style={{ color: primaryColor }} />
          ) : (
            <MapPin className="h-4 w-4" style={{ color: primaryColor }} />
          )}
          <span>{mode === 'online' ? 'Online Event' : 'In-Person Venue'}</span>
        </div>
        <p className="text-sm text-zinc-700">{address}</p>
        {data.notes && <p className="text-xs text-zinc-500">{data.notes}</p>}
      </div>
    );
  }

  if (section.type === 'faqs') {
    const items = Array.isArray(data.items) ? data.items : [];
    if (items.length === 0) {
      return <p className="text-sm text-zinc-500">No FAQs added yet.</p>;
    }
    return (
      <div className="space-y-3">
        {items.map((faq, idx) => (
          <div key={idx} className="rounded-lg border border-zinc-200 bg-white p-4">
            <h3 className="text-sm font-semibold text-zinc-900">{faq.question}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600">{faq.answer}</p>
          </div>
        ))}
      </div>
    );
  }

  if (section.type === 'contact') {
    const email = data.email || event.contactInfo?.email;
    const phone = data.phone || event.contactInfo?.phone;
    return (
      <div className="rounded-lg border border-zinc-200 bg-white p-5 space-y-2.5">
        {email && (
          <div className="flex items-center gap-2 text-sm text-zinc-700">
            <Mail className="h-4 w-4 text-zinc-400" />
            <a href={`mailto:${email}`} className="hover:underline">
              {email}
            </a>
          </div>
        )}
        {phone && (
          <div className="flex items-center gap-2 text-sm text-zinc-700">
            <Phone className="h-4 w-4 text-zinc-400" />
            <span>{phone}</span>
          </div>
        )}
        {data.note && <p className="pt-1 text-xs text-zinc-500">{data.note}</p>}
      </div>
    );
  }

  return null;
}

export default function EventLandingRenderer({
  event,
  organization = null,
  isPreview = false,
  registrationSlot = null,
}) {
  const theme = event?.landingPage?.theme || {};
  const hero = event?.landingPage?.hero || {};
  const primaryColor = theme.primaryColor || '#047857';
  const backgroundColor = theme.backgroundColor || '#fafaf9';
  const fontClass = FONT_MAP[theme.fontFamily] || 'font-sans';
  const isModern = theme.template === 'modern';

  const bannerSrc = hero.bannerUrl || event.bannerUrl || '';
  const heading = hero.heading || event.name;
  const subheading =
    hero.subheading ||
    `${formatEventDate(event.date)} · ${event.startTime} – ${event.endTime}`;
  const highlights = Array.isArray(hero.highlights) ? hero.highlights.filter(Boolean) : [];

  const sections = (event?.landingPage?.sections || [])
    .filter((s) => s.enabled !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

  const orgName = organization?.name || event.organizerDetails || 'Event Organizer';

  return (
    <div className={`min-h-screen text-zinc-900 ${fontClass}`} style={{ backgroundColor }}>
      <header className="border-b border-zinc-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 min-w-0">
            {(event.logoUrl || organization?.logoUrl) && (
              <img
                src={resolveAssetUrl(event.logoUrl || organization.logoUrl)}
                alt={orgName}
                className="h-8 w-8 shrink-0 rounded-md border border-zinc-200 object-cover"
              />
            )}
            <span className="truncate text-sm font-semibold text-zinc-900">{orgName}</span>
          </div>
          <a
            href="#register-section"
            className="shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: primaryColor }}
          >
            Register Now
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {isModern ? (
          <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            <div className="grid grid-cols-1 lg:grid-cols-5">
              <div className="p-6 sm:p-8 lg:col-span-3 flex flex-col justify-center">
                <span
                  className="inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {event.category}
                </span>
                <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                  {heading}
                </h1>
                {subheading && <p className="mt-2 text-sm text-zinc-600 sm:text-base">{subheading}</p>}

                <div className="mt-5 flex flex-wrap gap-4 text-xs text-zinc-600 sm:text-sm">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-zinc-400" />
                    {formatEventDate(event.date)}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-zinc-400" />
                    {event.startTime} – {event.endTime}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    {event.mode === 'online' ? (
                      <Video className="h-4 w-4 text-zinc-400" />
                    ) : (
                      <MapPin className="h-4 w-4 text-zinc-400" />
                    )}
                    {event.venue}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-2 bg-stone-100 min-h-[220px]">
                {bannerSrc ? (
                  <img
                    src={resolveAssetUrl(bannerSrc)}
                    alt={heading}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full min-h-[220px] items-center justify-center p-6 text-center text-xs text-zinc-400">
                    Event Banner
                  </div>
                )}
              </div>
            </div>
          </section>
        ) : (
          <section className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {bannerSrc && (
              <div className="h-56 w-full bg-stone-100 sm:h-72">
                <img
                  src={resolveAssetUrl(bannerSrc)}
                  alt={heading}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {event.category}
                </span>
                <span className="rounded-full border border-zinc-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium capitalize text-zinc-600">
                  {event.mode}
                </span>
              </div>
              <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                {heading}
              </h1>
              {subheading && <p className="mt-2 text-sm text-zinc-600 sm:text-base">{subheading}</p>}

              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-zinc-100 pt-4 text-xs text-zinc-600 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-zinc-400" />
                  {formatEventDate(event.date)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-zinc-400" />
                  {event.startTime} – {event.endTime}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  {event.mode === 'online' ? (
                    <Video className="h-4 w-4 text-zinc-400" />
                  ) : (
                    <MapPin className="h-4 w-4 text-zinc-400" />
                  )}
                  {event.venue}
                </span>
              </div>
            </div>
          </section>
        )}

        {highlights.length > 0 && (
          <section className="mt-6 rounded-xl border border-zinc-200 bg-white p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
              Event Highlights
            </h2>
            <ul className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {highlights.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 text-sm text-zinc-800">
                  <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: primaryColor }}
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="space-y-8 lg:col-span-2">
            {sections.map((section) => (
              <section key={section.id} className="space-y-3">
                <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
                  {section.title}
                </h2>
                <SectionContent section={section} event={event} primaryColor={primaryColor} />
              </section>
            ))}
          </div>

          <aside id="register-section" className="lg:col-span-1">
            <div className="sticky top-20 rounded-xl border border-zinc-200 bg-white p-5">
              {registrationSlot ? (
                registrationSlot
              ) : (
                <div className="space-y-4">
                  <div>
                    <h2 className="text-base font-semibold text-zinc-900">Registration</h2>
                    <p className="mt-1 text-xs text-zinc-500">
                      {isPreview
                        ? 'Preview of your ticket tiers and registration form.'
                        : 'Select a ticket category to register.'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {(event.ticketCategories || []).map((cat) => (
                      <div
                        key={cat._id || cat.name}
                        className="flex items-center justify-between rounded-md border border-zinc-200 bg-stone-50 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-zinc-800">{cat.name}</span>
                        <span className="text-zinc-500">
                          {Math.max(0, (cat.capacity || 0) - (cat.registeredCount || 0))} left
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="border-t border-zinc-100 pt-3 text-xs text-zinc-500">
                    {event.formFields?.length || 0} registration form field(s) configured
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full rounded-md px-4 py-2 text-sm font-medium text-white opacity-70 cursor-not-allowed"
                    style={{ backgroundColor: primaryColor }}
                  >
                    Register (Preview Only)
                  </button>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
