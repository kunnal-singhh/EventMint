import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Download, MapPin, Video } from 'lucide-react';
import QRCode from 'qrcode';
import api from '../api/axios.js';

export default function RegistrationSuccess() {
  const { slug, registrationId } = useParams();
  const location = useLocation();

  const [registration, setRegistration] = useState(
    location.state?.registration || null
  );
  const [eventInfo, setEventInfo] = useState(location.state?.event || null);
  const [qrDataUrl, setQrDataUrl] = useState('');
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

  useEffect(() => {
    if (!registration) return;
    const payload = JSON.stringify({
      registrationId: registration.registrationId,
      event: eventInfo?.name || slug,
      participant: registration.participantName,
      ticket: registration.ticketCategoryName,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 1 })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [registration, eventInfo?.name, slug]);

  const handleDownloadTicket = () => {
    if (!registration || !qrDataUrl) return;
    const canvas = document.createElement('canvas');
    canvas.width = 780;
    canvas.height = 360;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, canvas.width - 24, canvas.height - 24);

    ctx.fillStyle = '#047857';
    ctx.fillRect(12, 12, 10, canvas.height - 24);

    ctx.fillStyle = '#71717a';
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('EVENTMINT PASS', 44, 52);

    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText((eventInfo?.name || 'Event Pass').slice(0, 34), 44, 92);

    ctx.fillStyle = '#52525b';
    ctx.font = '15px sans-serif';
    const dateStr = eventInfo?.date
      ? `${new Date(eventInfo.date).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })}  |  ${eventInfo.startTime} - ${eventInfo.endTime}`
      : '';
    ctx.fillText(dateStr, 44, 124);
    if (eventInfo?.venue) {
      ctx.fillText(eventInfo.venue.slice(0, 50), 44, 148);
    }

    ctx.strokeStyle = '#e4e4e7';
    ctx.beginPath();
    ctx.moveTo(44, 178);
    ctx.lineTo(500, 178);
    ctx.stroke();

    ctx.fillStyle = '#71717a';
    ctx.font = '12px sans-serif';
    ctx.fillText('ATTENDEE', 44, 210);
    ctx.fillText('TICKET CATEGORY', 280, 210);

    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(registration.participantName.slice(0, 22), 44, 234);
    ctx.fillText(registration.ticketCategoryName.slice(0, 20), 280, 234);

    ctx.fillStyle = '#71717a';
    ctx.font = '12px sans-serif';
    ctx.fillText('REGISTRATION ID', 44, 280);
    ctx.fillStyle = '#18181b';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(registration.registrationId, 44, 306);

    const qrImg = new Image();
    qrImg.onload = () => {
      ctx.drawImage(qrImg, 540, 72, 196, 196);
      ctx.fillStyle = '#71717a';
      ctx.font = '12px monospace';
      ctx.fillText('SCAN AT ENTRY', 592, 290);

      const link = document.createElement('a');
      link.download = `${registration.registrationId}-ticket.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    qrImg.src = qrDataUrl;
  };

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
      <div className="w-full max-w-xl rounded-xl border border-zinc-200 bg-white p-8 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-zinc-900">Registration Confirmed</h1>
            <p className="text-sm text-zinc-500">
              Present your registration ID or QR ticket pass at event check-in.
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-5 rounded-lg border border-zinc-200 bg-stone-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-3 flex-1">
            <div>
              <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
                Registration ID
              </span>
              <p className="font-mono text-base font-semibold text-zinc-900">
                {registration.registrationId}
              </p>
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

          {qrDataUrl && (
            <div className="flex shrink-0 flex-col items-center rounded-lg border border-zinc-200 bg-white p-2.5">
              <img src={qrDataUrl} alt="Ticket QR Code" className="h-32 w-32" />
              <span className="mt-1 font-mono text-[10px] text-zinc-500">
                {registration.registrationId}
              </span>
            </div>
          )}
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

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <Link
            to={`/event/${slug}`}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            Back to event page
          </Link>

          {qrDataUrl && (
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
            >
              <Download className="h-4 w-4" />
              Download Ticket (PNG)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
