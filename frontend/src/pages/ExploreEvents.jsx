import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Search, Users, Video } from 'lucide-react';
import api, { resolveAssetUrl } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

const CATEGORIES = ['All', 'Conference', 'Workshop', 'Hackathon', 'Meetup', 'Seminar', 'Webinar', 'Cultural', 'Sports'];

export default function ExploreEvents() {
  const { organization } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (category !== 'All') params.category = category;
      const res = await api.get('/public/events', { params });
      setEvents(res.data.events || []);
    } catch {
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, category]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-900">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2 font-semibold tracking-tight text-zinc-900">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-700 text-xs font-bold text-white">
              EM
            </span>
            <span>EventMint</span>
          </Link>

          <div className="flex items-center gap-2.5">
            {organization ? (
              <Link
                to="/dashboard"
                className="rounded-md bg-emerald-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-md border border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Organizer Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-md bg-emerald-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  Host an Event
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="rounded-xl border border-zinc-200 bg-white p-6 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 sm:text-3xl">
                Upcoming Public Events
              </h1>
              <p className="mt-1 text-sm text-zinc-500">
                Browse published events from organizations on EventMint and reserve your free pass.
              </p>
            </div>

            <div className="relative w-full lg:w-80">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search events, venues, or topics..."
                className="block w-full rounded-md border border-zinc-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  category === cat
                    ? 'border-zinc-900 bg-zinc-900 text-white'
                    : 'border-zinc-200 bg-stone-50 text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 animate-pulse rounded-xl border border-zinc-200 bg-white" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-white px-6 py-14 text-center">
            <p className="text-sm font-medium text-zinc-800">No published upcoming events found</p>
            <p className="mt-1 text-sm text-zinc-500">
              Organizations can register, create an event, and publish it to appear here.
            </p>
            <Link
              to={organization ? '/events/new' : '/register'}
              className="mt-4 inline-block rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
            >
              {organization ? 'Create an Event' : 'Register Organization'}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => {
              const totalCap = (ev.ticketCategories || []).reduce((sum, t) => sum + t.capacity, 0);
              const cap = ev.maxRegistrations ? Math.min(ev.maxRegistrations, totalCap) : totalCap;
              const remaining = Math.max(0, cap - (ev.totalRegistrations || 0));

              return (
                <Link
                  key={ev._id}
                  to={`/event/${ev.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300"
                >
                  <div className="h-40 w-full bg-stone-100">
                    {ev.bannerUrl ? (
                      <img
                        src={resolveAssetUrl(ev.bannerUrl)}
                        alt={ev.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-medium text-zinc-400">
                        {ev.category}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full border border-zinc-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700">
                          {ev.category}
                        </span>
                        <span className="text-xs text-zinc-500">
                          {remaining > 0 ? `${remaining} seats left` : 'Full'}
                        </span>
                      </div>

                      <h2 className="mt-2.5 text-base font-semibold text-zinc-900 group-hover:text-emerald-700">
                        {ev.name}
                      </h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-500">
                        {ev.description}
                      </p>
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-zinc-100 pt-3 text-xs text-zinc-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                        <span>
                          {new Date(ev.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                        <Clock className="ml-2 h-3.5 w-3.5 text-zinc-400" />
                        <span>{ev.startTime}</span>
                      </div>
                      <div className="flex items-center gap-1.5 truncate">
                        {ev.mode === 'online' ? (
                          <Video className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        ) : (
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                        )}
                        <span className="truncate">{ev.venue}</span>
                      </div>
                      <div className="flex items-center gap-1.5 pt-1 text-[11px] text-zinc-500">
                        <Users className="h-3.5 w-3.5 text-zinc-400" />
                        <span className="truncate">By {ev.organization?.name || 'Organizer'}</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
