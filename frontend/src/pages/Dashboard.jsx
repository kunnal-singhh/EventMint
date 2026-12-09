import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  Plus,
  Users,
  Video,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';

const STATUS_BADGE = {
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  draft: 'bg-zinc-100 text-zinc-700 border-zinc-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const formatDate = (value) =>
  new Date(value).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

export default function Dashboard() {
  const { organization } = useAuth();
  const [data, setData] = useState(null);
  const [activeTab, setActiveTab] = useState('upcoming');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard/summary');
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard summary.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-56 animate-pulse rounded bg-zinc-200" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 animate-pulse rounded-lg border border-zinc-200 bg-white" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-lg border border-zinc-200 bg-white" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-white p-6 text-center">
        <p className="text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-3 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Retry
        </button>
      </div>
    );
  }

  const stats = data?.stats || { totalEvents: 0, activeEvents: 0, totalRegistrations: 0 };
  const displayedEvents =
    activeTab === 'upcoming' ? data?.upcomingEvents || [] : data?.pastEvents || [];
  const recentRegistrations = data?.recentRegistrations || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            {organization?.name}
          </h1>
          <p className="text-sm text-zinc-500">
            Overview of your events, published landing pages, and incoming registrations.
          </p>
        </div>

        <Link
          to="/events/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-500">Total Events</span>
            <Calendar className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{stats.totalEvents}</p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-500">Active Published Events</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{stats.activeEvents}</p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-zinc-500">Total Registrations</span>
            <Users className="h-4 w-4 text-zinc-400" />
          </div>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">{stats.totalRegistrations}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 rounded-lg border border-zinc-200 bg-white">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('upcoming')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'upcoming'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                Upcoming ({data?.upcomingEvents?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('past')}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  activeTab === 'past'
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100'
                }`}
              >
                Past / Cancelled ({data?.pastEvents?.length || 0})
              </button>
            </div>
          </div>

          {displayedEvents.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-sm font-medium text-zinc-800">
                {activeTab === 'upcoming' ? 'No upcoming events yet' : 'No past events'}
              </p>
              <p className="mt-1 text-sm text-zinc-500">
                {activeTab === 'upcoming'
                  ? 'Create an event to build its landing page and start collecting registrations.'
                  : 'Completed or cancelled events will appear here.'}
              </p>
              {activeTab === 'upcoming' && (
                <Link
                  to="/events/new"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3.5 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  <Plus className="h-4 w-4" />
                  Create your first event
                </Link>
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {displayedEvents.map((ev) => (
                <div
                  key={ev._id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {ev.logoUrl || ev.bannerUrl ? (
                      <img
                        src={resolveAssetUrl(ev.logoUrl || ev.bannerUrl)}
                        alt={ev.name}
                        className="h-12 w-12 shrink-0 rounded-md border border-zinc-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-stone-100 text-sm font-semibold text-zinc-600">
                        {ev.name?.charAt(0)?.toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/events/${ev._id}/manage`}
                          className="truncate text-sm font-semibold text-zinc-900 hover:text-emerald-700"
                        >
                          {ev.name}
                        </Link>
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                            STATUS_BADGE[ev.status] || STATUS_BADGE.draft
                          }`}
                        >
                          {ev.status}
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDate(ev.date)} · {ev.startTime}
                        </span>
                        <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                          {ev.mode === 'online' ? (
                            <Video className="h-3.5 w-3.5 shrink-0" />
                          ) : (
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                          )}
                          <span className="truncate">{ev.venue}</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {ev.totalRegistrations || 0} registered
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {ev.status === 'published' && (
                      <Link
                        to={`/event/${ev.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-md border border-zinc-300 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Public Page
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    <Link
                      to={`/events/${ev._id}/manage`}
                      className="rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                    >
                      Manage
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white">
          <div className="border-b border-zinc-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-zinc-900">Recent Registrations</h2>
          </div>

          {recentRegistrations.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-sm font-medium text-zinc-800">No registrations yet</p>
              <p className="mt-1 text-xs text-zinc-500">
                Publish an event and share its public link to start receiving sign-ups.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-zinc-200">
              {recentRegistrations.map((reg) => (
                <div key={reg._id} className="px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {reg.participantName}
                    </p>
                    <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 font-mono text-[11px] text-zinc-600">
                      {reg.registrationId}
                    </span>
                  </div>
                  <p className="truncate text-xs text-zinc-500">{reg.participantEmail}</p>
                  <div className="mt-1 flex items-center justify-between text-xs text-zinc-500">
                    <span className="truncate">{reg.event?.name || 'Event'}</span>
                    <span className="shrink-0 font-medium text-zinc-700">
                      {reg.ticketCategoryName}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
