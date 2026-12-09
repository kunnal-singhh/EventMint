import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import { useAuth } from '../context/AuthContext.jsx';
import EventDetailsForm from '../components/events/EventDetailsForm.jsx';

export default function CreateEvent() {
  const { organization } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async (formData) => {
    setSubmitting(true);
    try {
      const res = await api.post('/events', formData);
      toast.success('Event created');
      navigate(`/events/${res.data.event._id}/manage`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-sm text-zinc-500 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">Create Event</h1>
        <p className="mt-1 text-sm text-zinc-500">
          Enter your event details first. You can customize the landing page, form fields, and ticket tiers next.
        </p>
      </div>

      <EventDetailsForm
        defaultContact={{ email: organization?.email, phone: organization?.phone }}
        onSubmit={handleCreate}
        submitLabel="Create Event & Continue"
        submitting={submitting}
      />
    </div>
  );
}
