import { useCallback, useEffect, useState } from 'react';
import { Download, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';

export default function ParticipantsPanel({ event }) {
  const [stats, setStats] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const dailySeries = (() => {
    const counts = new Map();
    for (const p of participants) {
      const day = new Date(p.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      counts.set(day, (counts.get(day) || 0) + 1);
    }
    const entries = Array.from(counts.entries()).reverse();
    const maxCount = Math.max(1, ...entries.map(([, c]) => c));
    return { entries, maxCount };
  })();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const buildParams = useCallback(() => {
    const params = {};
    if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
    if (ticketCategoryId !== 'all') params.ticketCategoryId = ticketCategoryId;
    if (fromDate) params.fromDate = fromDate;
    if (toDate) params.toDate = toDate;
    return params;
  }, [debouncedSearch, ticketCategoryId, fromDate, toDate]);

  const fetchParticipants = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get(`/events/${event._id}/participants`, {
        params: buildParams(),
      });
      setStats(res.data.stats);
      setParticipants(res.data.participants);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load participants');
    } finally {
      setLoading(false);
    }
  }, [event._id, buildParams]);

  useEffect(() => {
    fetchParticipants();
  }, [fetchParticipants]);

  const handleCancelRegistration = async (participant) => {
    if (!window.confirm(`Cancel registration ${participant.registrationId} and release seat?`)) {
      return;
    }
    try {
      await api.patch(`/events/${event._id}/participants/${participant._id}/cancel`);
      toast.success('Registration cancelled and seat released');
      fetchParticipants();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel registration');
    }
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.get(`/events/${event._id}/participants/export`, {
        params: buildParams(),
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${event.slug}-participants.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success('CSV exported');
    } catch {
      toast.error('Failed to export CSV');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Per-Event Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Total Registrations
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {stats?.totalRegistrations ?? event.totalRegistrations ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Seats Remaining
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {stats?.seatsRemaining ?? 0}
          </p>
        </div>

        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Total Capacity
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {stats?.effectiveCapacity ?? 0}
          </p>
        </div>
      </div>

      {/* Ticket Category Breakdown */}
      {stats?.ticketBreakdown?.length > 0 && (
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-zinc-900">Registrations by Ticket Tier</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.ticketBreakdown.map((tier) => (
              <div
                key={tier._id}
                className="rounded-md border border-zinc-200 bg-stone-50 p-3.5"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium text-zinc-900">{tier.name}</span>
                  <span className="text-xs text-zinc-500">
                    {tier.registeredCount} / {tier.capacity}
                  </span>
                </div>
                <p className="mt-1 text-xs text-zinc-500">{tier.remaining} seats remaining</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Registrations Over Time Chart */}
      {dailySeries.entries.length > 0 && (
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-zinc-900">Registrations Over Time</h3>
          <div className="mt-4 flex h-32 items-end gap-3 overflow-x-auto pb-1">
            {dailySeries.entries.map(([day, count]) => {
              const heightPct = Math.max(12, Math.round((count / dailySeries.maxCount) * 100));
              return (
                <div key={day} className="flex min-w-[44px] flex-col items-center gap-1.5">
                  <span className="text-xs font-medium text-zinc-700">{count}</span>
                  <div className="flex h-20 w-7 items-end rounded bg-stone-100">
                    <div
                      className="w-full rounded bg-emerald-700 transition-all"
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500">{day}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Filters & Export */}
      <div className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600">Search</label>
              <div className="relative mt-1">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name, email, phone, ID..."
                  className="block w-full rounded-md border border-zinc-300 pl-8 pr-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600">Ticket Category</label>
              <select
                value={ticketCategoryId}
                onChange={(e) => setTicketCategoryId(e.target.value)}
                className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
              >
                <option value="all">All Categories</option>
                {(event.ticketCategories || []).map((cat) => (
                  <option key={cat._id} value={cat._id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600">From Date</label>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600">To Date</label>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting || participants.length === 0}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </button>
        </div>

        {/* Participants Table */}
        {loading ? (
          <div className="py-10 text-center text-sm text-zinc-500">Loading participants...</div>
        ) : participants.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-200 py-10 text-center">
            <p className="text-sm font-medium text-zinc-800">No matching participants</p>
            <p className="mt-1 text-xs text-zinc-500">
              Try clearing your filters or share your published event link to collect registrations.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 text-xs font-medium uppercase tracking-wider text-zinc-500">
                  <th className="py-2.5 pr-4">Reg ID</th>
                  <th className="py-2.5 pr-4">Name</th>
                  <th className="py-2.5 pr-4">Email</th>
                  <th className="py-2.5 pr-4">Phone</th>
                  <th className="py-2.5 pr-4">Ticket</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Registered</th>
                  <th className="py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100">
                {participants.map((p) => (
                  <tr key={p._id} className="hover:bg-stone-50/70">
                    <td className="py-3 pr-4 font-mono text-xs text-zinc-600">
                      {p.registrationId}
                    </td>
                    <td className="py-3 pr-4 font-medium text-zinc-900">{p.participantName}</td>
                    <td className="py-3 pr-4 text-zinc-600">{p.participantEmail || '—'}</td>
                    <td className="py-3 pr-4 text-zinc-600">{p.participantPhone || '—'}</td>
                    <td className="py-3 pr-4">
                      <span className="rounded-full border border-zinc-200 bg-stone-50 px-2.5 py-0.5 text-xs font-medium text-zinc-700">
                        {p.ticketCategoryName}
                      </span>
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-medium capitalize ${
                          p.status === 'cancelled'
                            ? 'border-red-200 bg-red-50 text-red-700'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-zinc-500">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedParticipant(p)}
                          className="text-xs font-medium text-emerald-700 hover:underline"
                        >
                          View
                        </button>
                        {p.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => handleCancelRegistration(p)}
                            className="text-xs font-medium text-red-600 hover:underline"
                          >
                            Cancel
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

      {/* Participant Detail Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-6 shadow-lg">
            <div className="flex items-start justify-between border-b border-zinc-200 pb-3">
              <div>
                <h3 className="text-base font-semibold text-zinc-900">
                  {selectedParticipant.participantName}
                </h3>
                <p className="font-mono text-xs text-zinc-500">
                  {selectedParticipant.registrationId} · {selectedParticipant.ticketCategoryName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded p-1 text-zinc-500 hover:bg-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-96 space-y-3 overflow-y-auto">
              {(selectedParticipant.responses || []).map((item) => (
                <div
                  key={item.fieldId}
                  className="rounded-md border border-zinc-100 bg-stone-50 px-3.5 py-2.5"
                >
                  <p className="text-xs font-medium text-zinc-500">{item.label}</p>
                  <p className="mt-0.5 text-sm text-zinc-900">
                    {Array.isArray(item.value)
                      ? item.value.join(', ') || '—'
                      : item.value || '—'}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-md border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
