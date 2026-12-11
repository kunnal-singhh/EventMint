import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, ExternalLink, Plus, Save, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';

const toDateTimeLocal = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  const offset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - offset).toISOString().slice(0, 16);
};

export default function TicketsAndPublishing({ event, onSaved }) {
  const [categories, setCategories] = useState(() =>
    (event.ticketCategories || []).map((c) => ({ ...c }))
  );
  const [maxRegistrations, setMaxRegistrations] = useState(
    event.maxRegistrations ?? ''
  );
  const [regStart, setRegStart] = useState(
    toDateTimeLocal(event.registrationStartDate)
  );
  const [regEnd, setRegEnd] = useState(
    toDateTimeLocal(event.registrationEndDate)
  );
  const [savingTickets, setSavingTickets] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const publicUrl = `${window.location.origin}/event/${event.slug}`;

  const copyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success('Public link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  const handleStatusChange = async (payload, successMsg) => {
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/events/${event._id}/status`, payload);
      onSaved(res.data.event);
      toast.success(successMsg);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Status update failed');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const addCategory = () => {
    setCategories((prev) => [
      ...prev,
      { name: '', description: '', capacity: 50, registeredCount: 0 },
    ]);
  };

  const updateCategory = (index, patch) => {
    setCategories((prev) =>
      prev.map((cat, idx) => (idx === index ? { ...cat, ...patch } : cat))
    );
  };

  const removeCategory = (index) => {
    setCategories((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveTickets = async () => {
    if (categories.length === 0) {
      toast.error('At least one ticket category is required');
      return;
    }
    for (let i = 0; i < categories.length; i += 1) {
      if (!categories[i].name.trim()) {
        toast.error(`Ticket category #${i + 1} needs a name`);
        return;
      }
      if (!Number(categories[i].capacity) || Number(categories[i].capacity) < 1) {
        toast.error(`Capacity for "${categories[i].name}" must be at least 1`);
        return;
      }
    }

    setSavingTickets(true);
    try {
      const res = await api.put(`/events/${event._id}/tickets`, {
        ticketCategories: categories,
        maxRegistrations: maxRegistrations === '' ? null : Number(maxRegistrations),
        registrationStartDate: regStart ? new Date(regStart).toISOString() : null,
        registrationEndDate: regEnd ? new Date(regEnd).toISOString() : null,
      });
      setCategories(res.data.event.ticketCategories);
      onSaved(res.data.event);
      toast.success('Ticket settings saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save ticket settings');
    } finally {
      setSavingTickets(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Publishing & Public Link */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Publishing & Public Link</h2>
            <p className="text-xs text-zinc-500">
              Control whether this event page is publicly visible and accepting registrations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status !== 'published' ? (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleStatusChange({ status: 'published' }, 'Event published')
                }
                className="rounded-md bg-emerald-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
              >
                Publish Event
              </button>
            ) : (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() =>
                  handleStatusChange({ status: 'draft' }, 'Event unpublished')
                }
                className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
              >
                Unpublish to Draft
              </button>
            )}

            <button
              type="button"
              disabled={updatingStatus}
              onClick={() =>
                handleStatusChange(
                  { isRegistrationOpen: !event.isRegistrationOpen },
                  event.isRegistrationOpen ? 'Registrations closed' : 'Registrations reopened'
                )
              }
              className="rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
            >
              {event.isRegistrationOpen ? 'Close Registrations' : 'Reopen Registrations'}
            </button>

            {event.status !== 'cancelled' && (
              <button
                type="button"
                disabled={updatingStatus}
                onClick={() => {
                  if (window.confirm('Cancel this event? Visitors will see a cancellation notice.')) {
                    handleStatusChange({ status: 'cancelled' }, 'Event cancelled');
                  }
                }}
                className="rounded-md border border-red-200 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
              >
                Cancel Event
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-md border border-zinc-200 bg-stone-50 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <span className="text-xs font-medium text-zinc-500">
              Public Event URL {event.status !== 'published' && '(Not live yet — click Publish Event above)'}
            </span>
            <p className="truncate font-mono text-sm text-zinc-800">{publicUrl}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={copyPublicLink}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <Copy className="h-3.5 w-3.5" />
              Copy Link
            </button>
            {event.status === 'published' && (
              <Link
                to={`/event/${event.slug}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
              >
                Open Page
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* Registration Window & Overall Cap */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
        <h2 className="text-base font-semibold text-zinc-900">Registration Window & Capacity</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Registration Opens
            </label>
            <input
              type="datetime-local"
              value={regStart}
              onChange={(e) => setRegStart(e.target.value)}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Registration Closes
            </label>
            <input
              type="datetime-local"
              value={regEnd}
              onChange={(e) => setRegEnd(e.target.value)}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Max Event Registrations
            </label>
            <input
              type="number"
              min={1}
              value={maxRegistrations}
              onChange={(e) => setMaxRegistrations(e.target.value)}
              placeholder="Optional total cap"
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Ticket Categories */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">Ticket Categories (Free)</h2>
            <p className="text-xs text-zinc-500">
              Create tiers such as General, Student Pass, or VIP with individual seat limits.
            </p>
          </div>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Plus className="h-4 w-4" />
            Add Category
          </button>
        </div>

        <div className="space-y-3">
          {categories.map((cat, idx) => {
            const registered = cat.registeredCount || 0;
            const remaining = Math.max(0, (Number(cat.capacity) || 0) - registered);
            return (
              <div
                key={cat._id || idx}
                className="grid grid-cols-1 gap-3 rounded-lg border border-zinc-200 bg-stone-50/50 p-4 sm:grid-cols-12 sm:items-end"
              >
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-zinc-600">Category Name</label>
                  <input
                    type="text"
                    value={cat.name}
                    onChange={(e) => updateCategory(idx, { name: e.target.value })}
                    placeholder="e.g. Student Pass"
                    className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-zinc-600">Description</label>
                  <input
                    type="text"
                    value={cat.description || ''}
                    onChange={(e) => updateCategory(idx, { description: e.target.value })}
                    placeholder="Who is this pass for?"
                    className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600">Seats</label>
                  <input
                    type="number"
                    min={Math.max(1, registered)}
                    value={cat.capacity}
                    onChange={(e) => updateCategory(idx, { capacity: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex items-center justify-between gap-2 pb-1">
                  <span className="text-xs text-zinc-500">
                    {registered} used · {remaining} left
                  </span>
                  <button
                    type="button"
                    disabled={categories.length <= 1 || registered > 0}
                    onClick={() => removeCategory(idx)}
                    title={
                      registered > 0
                        ? 'Cannot remove a category with existing registrations'
                        : 'Remove category'
                    }
                    className="rounded p-1.5 text-red-600 hover:bg-red-50 disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSaveTickets}
            disabled={savingTickets}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingTickets ? 'Saving...' : 'Save Ticket Settings'}
          </button>
        </div>
      </div>
    </div>
  );
}
