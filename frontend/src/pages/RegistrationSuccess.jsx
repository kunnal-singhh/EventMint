import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, MapPin, Video } from 'lucide-react';
import api from '../api/axios.js';

export default function RegistrationSuccess() {
  const { slug, registrationId } = useParams();
  const location = useLocation();

  const [registration, setRegistration] = useState(
    location.state?.registration || null
  );
  const [eventInfo, setEventInfo] = useState(location.state?.event || null);
  const [loading, setLoading] = useState(!location.state?.registration);
  const [error, setError] = useState('');

  useEffect(() => {
    if (registration) return;
    const loadConfirmation = async () => {
      try {
        const res = await api.get(`/public/registrations/${registrationId}`);
        setRegistration(res.data.registration);
        setEventInfo(res.data.registration.event);
      } catch (err) {
        setError(err.response?.data?.message || 'Registration confirmation not found.');
      } finally {
        setLoading(false);
      }
    };
    loadConfirmation();
  }, [registration, registrationId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-50">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-zinc-300 border-t-zinc-900" />
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-50 px-4 text-center">
        <p className="text-sm text-red-700">{error || 'Confirmation unavailable'}</p>
        <Link
          to={`/event/${slug}`}
          className="mt-4 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
        >
          Back to event page
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-stone-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-zinc-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Registration Confirmed</h1>
            <p className="text-sm text-zinc-500">
              A confirmation email has been queued if email delivery is enabled.
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border border-zinc-200 bg-stone-50 p-5 space-y-3">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
            <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              Registration ID
            </span>
            <span className="font-mono text-sm font-semibold text-zinc-900">
              {registration.registrationId}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-zinc-500">Participant</p>
              <p className="font-medium text-zinc-900">{registration.participantName}</p>
            </div>
            <div>
              <p className="text-xs text-zinc-500">Ticket Tier</p>
              <p className="font-medium text-zinc-900">{registration.ticketCategoryName}</p>
            </div>
            <div className="col-span-2">
              <p className="text-xs text-zinc-500">Email</p>
              <p className="font-medium text-zinc-900">{registration.participantEmail}</p>
            </div>
          </div>
        </div>

        {eventInfo && (
          <div className="mt-5 space-y-2 border-t border-zinc-100 pt-5 text-sm text-zinc-700">
            <p className="font-semibold text-zinc-900">{eventInfo.name}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-zinc-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                {new Date(eventInfo.date).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-zinc-400" />
                {eventInfo.startTime} – {eventInfo.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                {eventInfo.mode === 'online' ? (
                  <Video className="h-3.5 w-3.5 text-zinc-400" />
                ) : (
                  <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                )}
                {eventInfo.venue}
              </span>
            </div>
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <Link
            to={`/event/${slug}`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Back to event page
          </Link>
        </div>
      </div>
    </div>
  );
}
