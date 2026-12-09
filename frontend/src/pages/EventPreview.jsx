import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import EventLandingRenderer from '../components/event/EventLandingRenderer.jsx';

export default function EventPreview() {
  const { id } = useParams();
  const { organization } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const res = await api.get(`/events/${id}`);
        setEvent(res.data.event);
      } catch (err) {
        setError(err.response?.data?.message || 'Unable to load event preview.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 p-6 text-center">
        <p className="text-sm text-red-700">{error || 'Event not found'}</p>
        <Link
          to="/dashboard"
          className="mt-3 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div>
      <div className="sticky top-0 z-40 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <span>
            Preview Mode — Event status: <strong className="capitalize">{event.status}</strong>
          </span>
          <Link
            to={`/events/${id}/manage`}
            className="inline-flex items-center gap-1 font-medium text-amber-900 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to editor
          </Link>
        </div>
      </div>

      <EventLandingRenderer event={event} organization={organization} isPreview />
    </div>
  );
}
