import { useState, useEffect } from 'react';
import { Upload, X } from 'lucide-react';
import { resolveAssetUrl } from '../../api/axios.js';

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Meetup',
  'Seminar',
  'Webinar',
  'Cultural',
  'Sports',
  'Other',
];

const formatDateInput = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().split('T')[0];
};

export default function EventDetailsForm({
  initialData = null,
  defaultContact = {},
  onSubmit,
  submitLabel = 'Create Event',
  submitting = false,
  isEditing = false,
}) {
  const [form, setForm] = useState({
    name: '',
    slug: '',
    category: 'Workshop',
    description: '',
    date: '',
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    organizerDetails: '',
    contactEmail: defaultContact.email || '',
    contactPhone: defaultContact.phone || '',
  });

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!initialData) return;
    setForm({
      name: initialData.name || '',
      slug: initialData.slug || '',
      category: initialData.category || 'Workshop',
      description: initialData.description || '',
      date: formatDateInput(initialData.date),
      startTime: initialData.startTime || '10:00',
      endTime: initialData.endTime || '17:00',
      mode: initialData.mode || 'offline',
      venue: initialData.venue || '',
      organizerDetails: initialData.organizerDetails || '',
      contactEmail: initialData.contactInfo?.email || defaultContact.email || '',
      contactPhone: initialData.contactInfo?.phone || defaultContact.phone || '',
    });
    setBannerPreview(initialData.bannerUrl ? resolveAssetUrl(initialData.bannerUrl) : '');
    setLogoPreview(initialData.logoUrl ? resolveAssetUrl(initialData.logoUrl) : '');
  }, [initialData, defaultContact.email, defaultContact.phone]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileSelect = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please choose a valid image file (JPEG, PNG, WebP, or GIF).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be under 5 MB.');
      return;
    }
    setError('');
    const previewUrl = URL.createObjectURL(file);
    if (type === 'banner') {
      setBannerFile(file);
      setBannerPreview(previewUrl);
    } else {
      setLogoFile(file);
      setLogoPreview(previewUrl);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.name.trim() || !form.description.trim() || !form.date || !form.startTime || !form.endTime || !form.venue.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (form.endTime <= form.startTime) {
      setError('End time must be later than start time.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    if (isEditing && form.slug.trim()) {
      payload.append('slug', form.slug.trim());
    }
    payload.append('category', form.category);
    payload.append('description', form.description.trim());
    payload.append('date', form.date);
    payload.append('startTime', form.startTime);
    payload.append('endTime', form.endTime);
    payload.append('mode', form.mode);
    payload.append('venue', form.venue.trim());
    payload.append('organizerDetails', form.organizerDetails.trim());
    payload.append(
      'contactInfo',
      JSON.stringify({
        email: form.contactEmail.trim(),
        phone: form.contactPhone.trim(),
      })
    );

    if (bannerFile) payload.append('banner', bannerFile);
    else if (isEditing && !bannerPreview) payload.append('bannerUrl', '');

    if (logoFile) payload.append('logo', logoFile);
    else if (isEditing && !logoPreview) payload.append('logoUrl', '');

    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to save event details.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900">Basic Information</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700">
              Event Name <span className="text-red-500">*</span>
            </label>
            <input
              name="name"
              type="text"
              required
              value={form.name}
              onChange={handleChange}
              placeholder="TechFest 2027"
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          {isEditing && (
            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-zinc-700">Public URL Slug</label>
              <div className="mt-1 flex rounded-md border border-zinc-300 overflow-hidden focus-within:border-emerald-700 focus-within:ring-1 focus-within:ring-emerald-700">
                <span className="bg-zinc-50 px-3 py-2 text-sm text-zinc-500 border-r border-zinc-300">
                  /event/
                </span>
                <input
                  name="slug"
                  type="text"
                  value={form.slug}
                  onChange={handleChange}
                  className="block w-full px-3 py-2 text-sm focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Category <span className="text-red-500">*</span>
            </label>
            <select
              name="category"
              value={form.category}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Event Mode <span className="text-red-500">*</span>
            </label>
            <select
              name="mode"
              value={form.mode}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            >
              <option value="offline">Offline (In-person)</option>
              <option value="online">Online (Virtual)</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700">
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              name="description"
              rows={4}
              required
              value={form.description}
              onChange={handleChange}
              placeholder="Describe what attendees can expect from this event..."
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900">Date, Time & Location</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Event Date <span className="text-red-500">*</span>
            </label>
            <input
              name="date"
              type="date"
              required
              value={form.date}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              Start Time <span className="text-red-500">*</span>
            </label>
            <input
              name="startTime"
              type="time"
              required
              value={form.startTime}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">
              End Time <span className="text-red-500">*</span>
            </label>
            <input
              name="endTime"
              type="time"
              required
              value={form.endTime}
              onChange={handleChange}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-sm font-medium text-zinc-700">
              {form.mode === 'online' ? 'Meeting Platform / Link' : 'Venue / Address'}{' '}
              <span className="text-red-500">*</span>
            </label>
            <input
              name="venue"
              type="text"
              required
              value={form.venue}
              onChange={handleChange}
              placeholder={
                form.mode === 'online'
                  ? 'Zoom / Google Meet (link shared after registration)'
                  : 'Main Auditorium, IIT Delhi'
              }
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900">Organizer & Contact Details</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700">Organizer Details</label>
            <textarea
              name="organizerDetails"
              rows={2}
              value={form.organizerDetails}
              onChange={handleChange}
              placeholder="Hosted by your organization team or partner chapter..."
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Contact Email</label>
            <input
              name="contactEmail"
              type="email"
              value={form.contactEmail}
              onChange={handleChange}
              placeholder="contact@organization.org"
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Contact Phone</label>
            <input
              name="contactPhone"
              type="tel"
              value={form.contactPhone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h2 className="text-base font-semibold text-zinc-900">Event Media</h2>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Event Banner</label>
            <div className="mt-2">
              {bannerPreview ? (
                <div className="relative overflow-hidden rounded-lg border border-zinc-200">
                  <img src={bannerPreview} alt="Banner preview" className="h-36 w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setBannerFile(null);
                      setBannerPreview('');
                    }}
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-zinc-700 shadow-xs hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex h-36 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-stone-50 text-sm text-zinc-600 hover:border-zinc-400 hover:bg-zinc-100/70">
                  <Upload className="mb-1.5 h-5 w-5 text-zinc-500" />
                  <span>Upload banner image</span>
                  <span className="mt-0.5 text-xs text-zinc-400">Recommended 16:9, max 5 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => handleFileSelect(e, 'banner')}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Event Logo</label>
            <div className="mt-2">
              {logoPreview ? (
                <div className="relative inline-block">
                  <img
                    src={logoPreview}
                    alt="Logo preview"
                    className="h-24 w-24 rounded-lg border border-zinc-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setLogoFile(null);
                      setLogoPreview('');
                    }}
                    className="absolute -right-2 -top-2 rounded-full border border-zinc-200 bg-white p-1 text-zinc-700 shadow-xs hover:text-zinc-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex h-36 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-zinc-300 bg-stone-50 text-sm text-zinc-600 hover:border-zinc-400 hover:bg-zinc-100/70">
                  <Upload className="mb-1.5 h-5 w-5 text-zinc-500" />
                  <span>Upload event logo</span>
                  <span className="mt-0.5 text-xs text-zinc-400">Square PNG/JPG, max 5 MB</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => handleFileSelect(e, 'logo')}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-md bg-emerald-700 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 transition-colors"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
