import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Calendar, ExternalLink, LogOut, ShieldAlert, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState('organizations');
  const [loading, setLoading] = useState(true);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('adminToken') || ''}`,
  });

  const loadOverview = useCallback(async () => {
    const token = localStorage.getItem('adminToken');
    if (!token) {
      navigate('/admin/login', { replace: true });
      return;
    }

    setLoading(true);
    try {
      const res = await api.get('/admin/overview', { headers: getHeaders() });
      setData(res.data);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        localStorage.removeItem('adminToken');
        navigate('/admin/login', { replace: true });
      } else {
        toast.error('Failed to load admin overview');
      }
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleOrg = async (org) => {
    const nextActive = org.isActive === false;
    try {
      await api.patch(
        `/admin/organizations/${org._id}/status`,
        { isActive: nextActive },
        { headers: getHeaders() }
      );
      toast.success(nextActive ? 'Organization activated' : 'Organization deactivated');
      loadOverview();
    } catch {
      toast.error('Failed to update organization');
    }
  };

  const handleModerateEvent = async (ev, action) => {
    const reason =
      action === 'take_down'
        ? window.prompt('Reason for taking down this event:', 'Violates platform guidelines')
        : '';
    if (action === 'take_down' && reason === null) return;

    try {
      await api.patch(
        `/admin/events/${ev._id}/moderate`,
        { action, reason },
        { headers: getHeaders() }
      );
      toast.success(action === 'take_down' ? 'Event taken down' : 'Event restored to draft');
      loadOverview();
    } catch {
      toast.error('Failed to moderate event');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const organizations = data?.organizations || [];
  const events = data?.events || [];

  return (
    <div className="min-h-screen bg-stone-50 text-zinc-900">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="rounded bg-zinc-900 px-2 py-0.5 text-xs font-bold text-white">
              ADMIN
            </span>
            <span className="text-sm font-semibold">EventMint Platform Console</span>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-500">Organizations</span>
              <Building2 className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{stats.totalOrganizations || 0}</p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {stats.activeOrganizations || 0} active
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-500">Platform Events</span>
              <Calendar className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{stats.totalEvents || 0}</p>
            <p className="mt-0.5 text-xs text-zinc-500">
              {stats.publishedEvents || 0} published
            </p>
          </div>

          <div className="rounded-lg border border-zinc-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-zinc-500">Total Registrations</span>
              <Users className="h-4 w-4 text-zinc-400" />
            </div>
            <p className="mt-2 text-2xl font-semibold">{stats.totalRegistrations || 0}</p>
            <p className="mt-0.5 text-xs text-zinc-500">Across all organizations</p>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white">
          <div className="flex gap-2 border-b border-zinc-200 px-5 py-3">
            <button
              type="button"
              onClick={() => setTab('organizations')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === 'organizations'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              Organizations ({organizations.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('events')}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === 'events'
                  ? 'bg-zinc-900 text-white'
                  : 'text-zinc-600 hover:bg-zinc-100'
              }`}
            >
              All Events ({events.length})
            </button>
          </div>

          {tab === 'organizations' ? (
            <div className="overflow-x-auto p-5">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs font-medium uppercase text-zinc-500">
                    <th className="py-2.5 pr-4">Organization</th>
                    <th className="py-2.5 pr-4">Email</th>
                    <th className="py-2.5 pr-4">Events</th>
                    <th className="py-2.5 pr-4">Registrations</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {organizations.map((org) => {
                    const active = org.isActive !== false;
                    return (
                      <tr key={org._id}>
                        <td className="py-3 pr-4 font-medium">{org.name}</td>
                        <td className="py-3 pr-4 text-zinc-600">{org.email}</td>
                        <td className="py-3 pr-4 text-zinc-600">{org.eventCount}</td>
                        <td className="py-3 pr-4 text-zinc-600">{org.registrationCount}</td>
                        <td className="py-3 pr-4">
                          <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-medium ${
                              active
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                                : 'border-red-200 bg-red-50 text-red-700'
                            }`}
                          >
                            {active ? 'Active' : 'Deactivated'}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleToggleOrg(org)}
                            className={`rounded-md border px-2.5 py-1 text-xs font-medium ${
                              active
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                            }`}
                          >
                            {active ? 'Deactivate' : 'Activate'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto p-5">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-zinc-200 text-xs font-medium uppercase text-zinc-500">
                    <th className="py-2.5 pr-4">Event</th>
                    <th className="py-2.5 pr-4">Organization</th>
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Registrations</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {events.map((ev) => (
                    <tr key={ev._id}>
                      <td className="py-3 pr-4">
                        <div className="font-medium text-zinc-900">{ev.name}</div>
                        <div className="font-mono text-xs text-zinc-500">/event/{ev.slug}</div>
                      </td>
                      <td className="py-3 pr-4 text-zinc-600">
                        {ev.organization?.name || '—'}
                      </td>
                      <td className="py-3 pr-4 text-xs text-zinc-500">
                        {new Date(ev.date).toLocaleDateString()}
                      </td>
                      <td className="py-3 pr-4 text-zinc-600">{ev.totalRegistrations || 0}</td>
                      <td className="py-3 pr-4">
                        <span className="rounded-full border border-zinc-200 bg-stone-50 px-2 py-0.5 text-xs font-medium capitalize text-zinc-700">
                          {ev.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {ev.status === 'published' && (
                            <Link
                              to={`/event/${ev.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 rounded border border-zinc-300 px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                            >
                              View
                              <ExternalLink className="h-3 w-3" />
                            </Link>
                          )}
                          {ev.status !== 'taken_down' ? (
                            <button
                              type="button"
                              onClick={() => handleModerateEvent(ev, 'take_down')}
                              className="inline-flex items-center gap-1 rounded border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <ShieldAlert className="h-3.5 w-3.5" />
                              Take Down
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleModerateEvent(ev, 'restore')}
                              className="rounded border border-zinc-300 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
