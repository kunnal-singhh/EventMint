import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, ExternalLink, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import EventDetailsForm from '../components/events/EventDetailsForm.jsx';
import LandingPageBuilder from '../components/builder/LandingPageBuilder.jsx';
import FormBuilder from '../components/builder/FormBuilder.jsx';
import TicketsAndPublishing from '../components/builder/TicketsAndPublishing.jsx';
import ParticipantsPanel from '../components/events/ParticipantsPanel.jsx';

const TABS = [
  { id: 'details', label: 'Event Details' },
  { id: 'landing', label: 'Landing Page' },
  { id: 'form', label: 'Registration Form' },
  { id: 'tickets', label: 'Tickets & Publishing' },
  { id: 'participants', label: 'Participants' },
];

export default function EventManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organization } = useAuth();

  const [event, setEvent] = useState(null);
  const [activeTab, setActiveTab] = useState('details');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const fetchEvent = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get(`/events/${id}`);
      setEvent(res.data.event);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load event.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  const handleUpdateDetails = async (formData) => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${id}`, formData);
      setEvent(res.data.event);
      toast.success('Event details updated');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickPublish = async () => {
    try {
      const res = await api.patch(`/events/${id}/status`, { status: 'published' });
      setEvent(res.data.event);
      toast.success('Event published! Public registration link is now live.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish event');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this event and all its registrations? This cannot be undone.')) {
      return;
    }
    try {
      await api.delete(`/events/${id}`);
      toast.success('Event deleted');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete event');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-7 w-48 animate-pulse rounded bg-zinc-200" />
        <div className="h-64 animate-pulse rounded-lg border border-zinc-200 bg-white" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="rounded-lg border border-red-200 bg-white p-6 text-center">
        <p className="text-sm text-red-700">{error || 'Event not found'}</p>
        <Link
          to="/dashboard"
          className="mt-3 inline-block rounded-md border border-zinc-300 px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
          <div className="mt-1 flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{event.name}</h1>
            <span className="rounded-full border border-zinc-200 bg-zinc-100 px-2.5 py-0.5 text-xs font-medium capitalize text-zinc-700">
              {event.status}
            </span>
          </div>
          <p className="text-xs text-zinc-500">Public slug: /event/{event.slug}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {event.status === 'draft' && (
            <button
              type="button"
              onClick={handleQuickPublish}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
            >
              Publish Event
            </button>
          )}
          {event.status === 'published' && (
            <Link
              to={`/event/${event.slug}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              Public Link
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 rounded-md border border-red-200 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-50"
          >
            <Trash2 className="h-4 w-4" />
            Delete Event
          </button>
        </div>
      </div>

      {/* Step-by-Step Launch Readiness Bar */}
      <div className="grid grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-white p-3 sm:grid-cols-5">
        {[
          { label: '1. Event Details', tab: 'details', ready: Boolean(event.name && event.venue) },
          {
            label: '2. Landing Page',
            tab: 'landing',
            ready: (event.landingPage?.sections || []).some((s) => s.enabled !== false),
          },
          {
            label: '3. Reg Form',
            tab: 'form',
            ready: (event.formFields || []).length > 0,
          },
          {
            label: '4. Ticket Tiers',
            tab: 'tickets',
            ready: (event.ticketCategories || []).length > 0,
          },
          {
            label: '5. Published',
            tab: 'tickets',
            ready: event.status === 'published',
          },
        ].map((step) => (
          <button
            key={step.label}
            type="button"
            onClick={() => setActiveTab(step.tab)}
            className={`flex items-center gap-2 rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors ${
              activeTab === step.tab
                ? 'border-zinc-900 bg-stone-50 text-zinc-900'
                : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50'
            }`}
          >
            {step.ready ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-zinc-300" />
            )}
            <span className="truncate">{step.label}</span>
          </button>
        ))}
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-zinc-200">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
              activeTab === tab.id
                ? 'border-emerald-700 text-emerald-700'
                : 'border-transparent text-zinc-600 hover:text-zinc-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'details' && (
        <EventDetailsForm
          initialData={event}
          defaultContact={{ email: organization?.email, phone: organization?.phone }}
          onSubmit={handleUpdateDetails}
          submitLabel="Save Event Details"
          submitting={saving}
          isEditing
        />
      )}

      {activeTab === 'landing' && (
        <LandingPageBuilder event={event} onSaved={(updated) => setEvent(updated)} />
      )}

      {activeTab === 'form' && (
        <FormBuilder event={event} onSaved={(updated) => setEvent(updated)} />
      )}

      {activeTab === 'tickets' && (
        <TicketsAndPublishing event={event} onSaved={(updated) => setEvent(updated)} />
      )}

      {activeTab === 'participants' && <ParticipantsPanel event={event} />}
    </div>
  );
}
