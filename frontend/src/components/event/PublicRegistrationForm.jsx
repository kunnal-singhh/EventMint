import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';

const EMAIL_REGEX = /^\S+@\S+\.\S+$/;
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/;

export default function PublicRegistrationForm({ event, availability }) {
  const navigate = useNavigate();
  const primaryColor = event?.landingPage?.theme?.primaryColor || '#047857';
  const categories = event?.ticketCategories || [];
  const formFields = event?.formFields || [];

  const firstAvailable = categories.find((c) => c.registeredCount < c.capacity);
  const [selectedTicketId, setSelectedTicketId] = useState(firstAvailable?._id || '');
  const [values, setValues] = useState(() => {
    const init = {};
    for (const f of formFields) {
      init[f.fieldId] = f.type === 'checkbox' ? [] : '';
    }
    return init;
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const setFieldValue = (fieldId, val) => {
    setValues((prev) => ({ ...prev, [fieldId]: val }));
    if (fieldErrors[fieldId]) {
      setFieldErrors((prev) => ({ ...prev, [fieldId]: '' }));
    }
  };

  const toggleCheckboxOption = (fieldId, option) => {
    const current = Array.isArray(values[fieldId]) ? values[fieldId] : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    setFieldValue(fieldId, next);
  };

  const validateClient = () => {
    const errs = {};
    for (const f of formFields) {
      const val = values[f.fieldId];
      const empty =
        val === undefined ||
        val === null ||
        (Array.isArray(val) ? val.length === 0 : String(val).trim() === '');

      if (f.required && empty) {
        errs[f.fieldId] = `${f.label} is required`;
        continue;
      }
      if (empty) continue;

      if (f.type === 'email' && !EMAIL_REGEX.test(String(val).trim())) {
        errs[f.fieldId] = 'Enter a valid email address';
      }
      if (f.type === 'phone' && !PHONE_REGEX.test(String(val).trim())) {
        errs[f.fieldId] = 'Enter a valid phone number';
      }
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedTicketId) {
      setSubmitError('Please select a ticket category.');
      return;
    }

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setSubmitError('Please review the highlighted fields.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post(`/public/events/${event.slug}/register`, {
        ticketCategoryId: selectedTicketId,
        responses: values,
      });

      const reg = res.data.registration;
      toast.success('Registration confirmed');
      navigate(`/event/${event.slug}/confirmed/${reg.registrationId}`, {
        state: { registration: reg, event },
      });
    } catch (err) {
      const data = err.response?.data;
      if (data?.fieldErrors) {
        setFieldErrors(data.fieldErrors);
      }
      setSubmitError(data?.message || 'Unable to complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!availability?.canRegister) {
    return (
      <div className="space-y-3">
        <h2 className="text-base font-semibold text-zinc-900">Registration</h2>
        <div className="rounded-md border border-zinc-200 bg-stone-50 p-4 text-sm text-zinc-700">
          {availability?.closedReason || 'Registrations are currently closed.'}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-zinc-900">Register for Free</h2>
        <p className="mt-0.5 text-xs text-zinc-500">
          Select a ticket tier and fill in your details below.
        </p>
      </div>

      {submitError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {submitError}
        </div>
      )}

      <div className="space-y-2">
        <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Ticket Category
        </label>
        {categories.map((cat) => {
          const remaining = Math.max(0, cat.capacity - cat.registeredCount);
          const soldOut = remaining <= 0;
          const selected = selectedTicketId === cat._id;

          return (
            <label
              key={cat._id}
              className={`flex cursor-pointer items-start justify-between gap-2 rounded-lg border p-3 transition-colors ${
                soldOut
                  ? 'cursor-not-allowed border-zinc-200 bg-zinc-50 opacity-60'
                  : selected
                  ? 'border-zinc-900 bg-stone-50'
                  : 'border-zinc-200 bg-white hover:border-zinc-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name="ticketCategory"
                  value={cat._id}
                  disabled={soldOut}
                  checked={selected}
                  onChange={() => setSelectedTicketId(cat._id)}
                  className="mt-0.5"
                />
                <div>
                  <p className="text-sm font-medium text-zinc-900">{cat.name}</p>
                  {cat.description && (
                    <p className="text-xs text-zinc-500">{cat.description}</p>
                  )}
                </div>
              </div>
              <span
                className={`shrink-0 text-xs font-medium ${
                  soldOut ? 'text-red-600' : 'text-zinc-600'
                }`}
              >
                {soldOut ? 'Sold out' : `${remaining} left`}
              </span>
            </label>
          );
        })}
      </div>

      <div className="space-y-3.5 border-t border-zinc-100 pt-4">
        {formFields.map((field) => {
          const err = fieldErrors[field.fieldId];
          const val = values[field.fieldId];

          return (
            <div key={field.fieldId}>
              <label className="block text-xs font-medium text-zinc-700">
                {field.label}
                {field.required && <span className="ml-0.5 text-red-500">*</span>}
              </label>

              {field.type === 'long_text' ? (
                <textarea
                  rows={3}
                  value={val || ''}
                  placeholder={field.placeholder || ''}
                  onChange={(e) => setFieldValue(field.fieldId, e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
              ) : field.type === 'dropdown' ? (
                <select
                  value={val || ''}
                  onChange={(e) => setFieldValue(field.fieldId, e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                >
                  <option value="">Select an option</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === 'radio' ? (
                <div className="mt-1.5 space-y-1.5">
                  {(field.options || []).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-zinc-700">
                      <input
                        type="radio"
                        name={field.fieldId}
                        value={opt}
                        checked={val === opt}
                        onChange={() => setFieldValue(field.fieldId, opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === 'checkbox' ? (
                <div className="mt-1.5 space-y-1.5">
                  {(field.options || []).map((opt) => (
                    <label key={opt} className="flex items-center gap-2 text-sm text-zinc-700">
                      <input
                        type="checkbox"
                        checked={Array.isArray(val) && val.includes(opt)}
                        onChange={() => toggleCheckboxOption(field.fieldId, opt)}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type={
                    field.type === 'email'
                      ? 'email'
                      : field.type === 'phone'
                      ? 'tel'
                      : field.type === 'number'
                      ? 'number'
                      : field.type === 'date'
                      ? 'date'
                      : 'text'
                  }
                  value={val || ''}
                  placeholder={field.placeholder || ''}
                  onChange={(e) => setFieldValue(field.fieldId, e.target.value)}
                  className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-zinc-900 focus:outline-none"
                />
              )}

              {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="w-full rounded-md px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        style={{ backgroundColor: primaryColor }}
      >
        {submitting ? 'Completing Registration...' : 'Complete Registration'}
      </button>
    </form>
  );
}
