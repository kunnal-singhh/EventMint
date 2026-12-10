import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api from '../api/axios.js';
import EventLandingRenderer from '../components/event/EventLandingRenderer.jsx';
import PublicRegistrationForm from '../components/event/PublicRegistrationForm.jsx';

export default function PublicEventPage() {
  const { slug } = useParams();
  const [event, setEvent] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadEvent = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await api.get(`/public/events/${slug}`);
        setEvent(res.data.event);
        setAvailability(res.data.availability);
      } catch (err) {
        setError(err.response?.data?.message || 'Event page not found.');
      } finally {
        setLoading(false);
      }
    };
    loadEvent();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-4 text-center">
        <h1 className="text-xl font-semibold text-zinc-900">Event Not Available</h1>
        <p className="mt-1 text-sm text-zinc-500">
          {error || 'This event may be unpublished or the link is incorrect.'}
        </p>
        <Link
          to="/login"
          className="mt-5 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Organizer Sign In
        </Link>
      </div>
    );
  }

  return (
    <div>
      {event.status === 'cancelled' && (
        <div className="border-b border-red-200 bg-red-50 px-4 py-2.5 text-center text-sm font-medium text-red-700">
          Notice: This event has been cancelled by the organizer.
        </div>
      )}

      <EventLandingRenderer
        event={event}
        organization={event.organization}
        registrationSlot={
          <PublicRegistrationForm event={event} availability={availability} />
        }
      />
    </div>
  );
}
