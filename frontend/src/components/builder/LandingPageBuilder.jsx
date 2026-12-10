import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ExternalLink,
  GripVertical,
  Plus,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { resolveAssetUrl } from '../../api/axios.js';
import { useAuth } from '../../context/AuthContext.jsx';
import EventLandingRenderer from '../event/EventLandingRenderer.jsx';

const SECTION_TEMPLATES = [
  { type: 'about', label: 'About the Event', defaultData: { content: '' } },
  {
    type: 'schedule',
    label: 'Event Schedule',
    defaultData: { items: [{ time: '10:00 AM', title: '', description: '' }] },
  },
  {
    type: 'speakers',
    label: 'Speakers / Guests',
    defaultData: { items: [{ name: '', role: '', bio: '', imageUrl: '' }] },
  },
  {
    type: 'sponsors',
    label: 'Sponsors',
    defaultData: { items: [{ name: '', tier: 'Partner', logoUrl: '', website: '' }] },
  },
  {
    type: 'venue',
    label: 'Venue Details',
    defaultData: { mode: 'offline', address: '', notes: '' },
  },
  {
    type: 'faqs',
    label: 'FAQs',
    defaultData: { items: [{ question: '', answer: '' }] },
  },
  {
    type: 'contact',
    label: 'Contact Information',
    defaultData: { email: '', phone: '', note: '' },
  },
];

const COLOR_PRESETS = ['#047857', '#0f172a', '#1d4ed8', '#b45309', '#be123c', '#0f766e'];
const BG_PRESETS = [
  { label: 'Warm Stone', value: '#fafaf9' },
  { label: 'Pure White', value: '#ffffff' },
  { label: 'Cool Slate', value: '#f8fafc' },
];

export default function LandingPageBuilder({ event, onSaved }) {
  const { organization } = useAuth();
  const initialLP = event.landingPage || {};
  const [theme, setTheme] = useState({
    template: initialLP.theme?.template || 'classic',
    primaryColor: initialLP.theme?.primaryColor || '#047857',
    backgroundColor: initialLP.theme?.backgroundColor || '#fafaf9',
    fontFamily: initialLP.theme?.fontFamily || 'sans',
  });

  const [hero, setHero] = useState({
    heading: initialLP.hero?.heading || event.name || '',
    subheading: initialLP.hero?.subheading || '',
    bannerUrl: initialLP.hero?.bannerUrl || event.bannerUrl || '',
    highlights: Array.isArray(initialLP.hero?.highlights) ? initialLP.hero.highlights : [],
  });

  const [sections, setSections] = useState(() =>
    (initialLP.sections || [])
      .slice()
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  );

  const [newHighlight, setNewHighlight] = useState('');
  const [sectionToAdd, setSectionToAdd] = useState('speakers');
  const [dragIndex, setDragIndex] = useState(null);
  const [inlinePreview, setInlinePreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState('');

  const uploadSingleImage = async (file, key, onUrl) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file');
      return;
    }
    setUploadingKey(key);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await api.post('/events/upload', formData);
      onUrl(res.data.url);
      toast.success('Image uploaded');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed');
    } finally {
      setUploadingKey('');
    }
  };

  const addHighlight = () => {
    if (!newHighlight.trim()) return;
    setHero((prev) => ({
      ...prev,
      highlights: [...prev.highlights, newHighlight.trim()],
    }));
    setNewHighlight('');
  };

  const removeHighlight = (idx) => {
    setHero((prev) => ({
      ...prev,
      highlights: prev.highlights.filter((_, i) => i !== idx),
    }));
  };

  const addSection = () => {
    const tpl = SECTION_TEMPLATES.find((t) => t.type === sectionToAdd);
    if (!tpl) return;
    const newSection = {
      id: `sec-${tpl.type}-${Date.now()}`,
      type: tpl.type,
      title: tpl.label,
      enabled: true,
      order: sections.length,
      data: JSON.parse(JSON.stringify(tpl.defaultData)),
    };
    setSections((prev) => [...prev, newSection]);
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
  };

  const handleDropSection = (dropIndex) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null);
      return;
    }
    setSections((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex, 1);
      next.splice(dropIndex, 0, moved);
      return next.map((s, idx) => ({ ...s, order: idx }));
    });
    setDragIndex(null);
  };

  const updateSection = (index, updater) => {
    setSections((prev) =>
      prev.map((sec, idx) => (idx === index ? updater(sec) : sec))
    );
  };

  const removeSection = (index) => {
    setSections((prev) =>
      prev.filter((_, idx) => idx !== index).map((s, idx) => ({ ...s, order: idx }))
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${event._id}/landing-page`, {
        theme,
        hero,
        sections: sections.map((s, idx) => ({ ...s, order: idx })),
      });
      onSaved(res.data.event);
      toast.success('Landing page saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save landing page');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Landing Page Builder</h2>
          <p className="text-xs text-zinc-500">
            Customize appearance, hero copy, and page sections. Save before previewing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setInlinePreview((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Eye className="h-4 w-4" />
            {inlinePreview ? 'Back to Editor' : 'Live Preview'}
          </button>
          <Link
            to={`/events/${event._id}/preview`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <ExternalLink className="h-4 w-4" />
            New Tab
          </Link>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </div>

      {inlinePreview ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200">
          <EventLandingRenderer
            event={{
              ...event,
              landingPage: {
                theme,
                hero,
                sections: sections.map((s, idx) => ({ ...s, order: idx })),
              },
            }}
            organization={organization}
            isPreview
          />
        </div>
      ) : (
        <>

      {/* Theme & Layout */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h3 className="text-base font-semibold text-zinc-900">Layout & Appearance</h3>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Template</label>
            <select
              value={theme.template}
              onChange={(e) => setTheme((p) => ({ ...p, template: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              <option value="classic">Classic Banner Top</option>
              <option value="modern">Modern Split Hero</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Typography</label>
            <select
              value={theme.fontFamily}
              onChange={(e) => setTheme((p) => ({ ...p, fontFamily: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              <option value="sans">Sans-serif (Clean)</option>
              <option value="serif">Serif (Editorial)</option>
              <option value="mono">Monospace (Tech)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Accent Color</label>
            <div className="mt-1.5 flex items-center gap-2">
              {COLOR_PRESETS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setTheme((p) => ({ ...p, primaryColor: c }))}
                  className={`h-6 w-6 rounded-full border ${
                    theme.primaryColor === c ? 'ring-2 ring-zinc-900 ring-offset-1' : 'border-zinc-300'
                  }`}
                  style={{ backgroundColor: c }}
                  title={c}
                />
              ))}
              <input
                type="color"
                value={theme.primaryColor}
                onChange={(e) => setTheme((p) => ({ ...p, primaryColor: e.target.value }))}
                className="h-7 w-8 cursor-pointer rounded border border-zinc-300 bg-white p-0.5"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Page Background</label>
            <select
              value={theme.backgroundColor}
              onChange={(e) => setTheme((p) => ({ ...p, backgroundColor: e.target.value }))}
              className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {BG_PRESETS.map((bg) => (
                <option key={bg.value} value={bg.value}>
                  {bg.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Hero & Highlights */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <h3 className="text-base font-semibold text-zinc-900">Hero & Highlights</h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-700">Page Heading</label>
            <input
              type="text"
              value={hero.heading}
              onChange={(e) => setHero((p) => ({ ...p, heading: e.target.value }))}
              placeholder={event.name}
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700">Subheading / Tagline</label>
            <input
              type="text"
              value={hero.subheading}
              onChange={(e) => setHero((p) => ({ ...p, subheading: e.target.value }))}
              placeholder="Annual developer summit & hands-on workshops"
              className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700">Hero Banner Image</label>
            <div className="mt-2 flex flex-wrap items-center gap-4">
              {hero.bannerUrl ? (
                <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-zinc-200">
                  <img
                    src={resolveAssetUrl(hero.bannerUrl)}
                    alt="Hero banner"
                    className="h-36 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setHero((p) => ({ ...p, bannerUrl: '' }))}
                    className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-zinc-700 shadow-xs hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-zinc-300 px-4 py-2.5 text-sm text-zinc-600 hover:bg-zinc-50">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingKey === 'hero-banner' ? 'Uploading...' : 'Upload custom banner'}</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) =>
                      uploadSingleImage(e.target.files?.[0], 'hero-banner', (url) =>
                        setHero((p) => ({ ...p, bannerUrl: url }))
                      )
                    }
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-sm font-medium text-zinc-700">Event Highlights</label>
            <div className="mt-1.5 flex gap-2">
              <input
                type="text"
                value={newHighlight}
                onChange={(e) => setNewHighlight(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addHighlight();
                  }
                }}
                placeholder="e.g. Certificate of participation, Free lunch & swag"
                className="block w-full rounded-md border border-zinc-300 px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
              />
              <button
                type="button"
                onClick={addHighlight}
                className="shrink-0 rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                Add
              </button>
            </div>
            {hero.highlights.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {hero.highlights.map((hl, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-200 bg-stone-50 px-3 py-1 text-xs text-zinc-700"
                  >
                    {hl}
                    <button
                      type="button"
                      onClick={() => removeHighlight(idx)}
                      className="text-zinc-400 hover:text-zinc-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sections Manager */}
      <div className="rounded-lg border border-zinc-200 bg-white p-6 space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-zinc-900">Page Sections</h3>
            <p className="text-xs text-zinc-500">
              Add, reorder, hide, or edit sections shown on the event landing page.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={sectionToAdd}
              onChange={(e) => setSectionToAdd(e.target.value)}
              className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
            >
              {SECTION_TEMPLATES.map((tpl) => (
                <option key={tpl.type} value={tpl.type}>
                  {tpl.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addSection}
              className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-zinc-800"
            >
              <Plus className="h-4 w-4" />
              Add Section
            </button>
          </div>
        </div>

        {sections.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500">
            No sections yet. Choose a section type above and click Add Section.
          </div>
        ) : (
          <div className="space-y-4">
            {sections.map((section, idx) => (
              <div
                key={section.id}
                draggable
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropSection(idx)}
                onDragEnd={() => setDragIndex(null)}
                className={`rounded-lg border p-4 space-y-4 transition-opacity ${
                  dragIndex === idx ? 'opacity-50 ' : ''
                }${
                  section.enabled ? 'border-zinc-200 bg-stone-50/50' : 'border-zinc-200 bg-zinc-50 opacity-70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
                  <div className="flex items-center gap-2.5 flex-1 min-w-[200px]">
                    <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-zinc-400" />
                    <span className="rounded bg-zinc-200 px-2 py-0.5 text-[11px] font-medium uppercase text-zinc-700">
                      {section.type}
                    </span>
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) =>
                        updateSection(idx, (s) => ({ ...s, title: e.target.value }))
                      }
                      className="w-full max-w-xs rounded border border-zinc-300 bg-white px-2.5 py-1 text-sm font-medium focus:border-emerald-700 focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveSection(idx, -1)}
                      disabled={idx === 0}
                      title="Move up"
                      className="rounded p-1.5 text-zinc-600 hover:bg-zinc-200/70 disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, 1)}
                      disabled={idx === sections.length - 1}
                      title="Move down"
                      className="rounded p-1.5 text-zinc-600 hover:bg-zinc-200/70 disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateSection(idx, (s) => ({ ...s, enabled: !s.enabled }))
                      }
                      title={section.enabled ? 'Hide section' : 'Show section'}
                      className="rounded p-1.5 text-zinc-600 hover:bg-zinc-200/70"
                    >
                      {section.enabled ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      title="Remove section"
                      className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <SectionEditorBody
                  section={section}
                  onChange={(newData) =>
                    updateSection(idx, (s) => ({ ...s, data: newData }))
                  }
                  onUploadImage={uploadSingleImage}
                  uploadingKey={uploadingKey}
                />
              </div>
            ))}
          </div>
        )}
      </div>
        </>
      )}
    </div>
  );
}

function SectionEditorBody({ section, onChange, onUploadImage, uploadingKey }) {
  const data = section.data || {};

  if (section.type === 'about') {
    return (
      <textarea
        rows={4}
        value={data.content || ''}
        onChange={(e) => onChange({ ...data, content: e.target.value })}
        placeholder="Tell attendees about the event goals, format, and audience..."
        className="block w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-emerald-700 focus:outline-none"
      />
    );
  }

  if (section.type === 'schedule') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (i, key, val) => {
      const next = items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it));
      onChange({ ...data, items: next });
    };
    return (
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={i} className="grid grid-cols-1 gap-2 rounded border border-zinc-200 bg-white p-3 sm:grid-cols-12">
            <input
              type="text"
              value={item.time || ''}
              onChange={(e) => updateItem(i, 'time', e.target.value)}
              placeholder="10:00 AM"
              className="sm:col-span-3 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
            />
            <input
              type="text"
              value={item.title || ''}
              onChange={(e) => updateItem(i, 'title', e.target.value)}
              placeholder="Session title"
              className="sm:col-span-8 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={() => onChange({ ...data, items: items.filter((_, idx) => idx !== i) })}
              className="sm:col-span-1 flex items-center justify-center text-red-500 hover:text-red-700"
            >
              <X className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={item.description || ''}
              onChange={(e) => updateItem(i, 'description', e.target.value)}
              placeholder="Brief session details (optional)"
              className="sm:col-span-12 rounded border border-zinc-300 px-2.5 py-1.5 text-xs"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({ ...data, items: [...items, { time: '', title: '', description: '' }] })
          }
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          + Add schedule item
        </button>
      </div>
    );
  }

  if (section.type === 'speakers') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (i, key, val) => {
      const next = items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it));
      onChange({ ...data, items: next });
    };
    return (
      <div className="space-y-3">
        {items.map((sp, i) => (
          <div key={i} className="space-y-2 rounded border border-zinc-200 bg-white p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={sp.name || ''}
                onChange={(e) => updateItem(i, 'name', e.target.value)}
                placeholder="Speaker name"
                className="sm:col-span-5 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="text"
                value={sp.role || ''}
                onChange={(e) => updateItem(i, 'role', e.target.value)}
                placeholder="Role / Company"
                className="sm:col-span-6 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => onChange({ ...data, items: items.filter((_, idx) => idx !== i) })}
                className="sm:col-span-1 flex items-center justify-center text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={sp.bio || ''}
              onChange={(e) => updateItem(i, 'bio', e.target.value)}
              placeholder="Short bio"
              className="block w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs"
            />
            <div className="flex items-center gap-3">
              {sp.imageUrl && (
                <img
                  src={resolveAssetUrl(sp.imageUrl)}
                  alt={sp.name}
                  className="h-9 w-9 rounded-full object-cover border border-zinc-200"
                />
              )}
              <label className="cursor-pointer text-xs font-medium text-zinc-600 hover:text-zinc-900">
                {uploadingKey === `sp-${section.id}-${i}` ? 'Uploading...' : 'Upload speaker photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) =>
                    onUploadImage(e.target.files?.[0], `sp-${section.id}-${i}`, (url) =>
                      updateItem(i, 'imageUrl', url)
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...data,
              items: [...items, { name: '', role: '', bio: '', imageUrl: '' }],
            })
          }
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          + Add speaker
        </button>
      </div>
    );
  }

  if (section.type === 'sponsors') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (i, key, val) => {
      const next = items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it));
      onChange({ ...data, items: next });
    };
    return (
      <div className="space-y-3">
        {items.map((sp, i) => (
          <div key={i} className="space-y-2 rounded border border-zinc-200 bg-white p-3">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                type="text"
                value={sp.name || ''}
                onChange={(e) => updateItem(i, 'name', e.target.value)}
                placeholder="Sponsor name"
                className="sm:col-span-4 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="text"
                value={sp.tier || ''}
                onChange={(e) => updateItem(i, 'tier', e.target.value)}
                placeholder="Tier (e.g. Gold)"
                className="sm:col-span-3 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <input
                type="url"
                value={sp.website || ''}
                onChange={(e) => updateItem(i, 'website', e.target.value)}
                placeholder="https://sponsor.com"
                className="sm:col-span-4 rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => onChange({ ...data, items: items.filter((_, idx) => idx !== i) })}
                className="sm:col-span-1 flex items-center justify-center text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex items-center gap-3">
              {sp.logoUrl && (
                <img
                  src={resolveAssetUrl(sp.logoUrl)}
                  alt={sp.name}
                  className="h-8 w-8 rounded object-contain border border-zinc-200 bg-white"
                />
              )}
              <label className="cursor-pointer text-xs font-medium text-zinc-600 hover:text-zinc-900">
                {uploadingKey === `sponsor-${section.id}-${i}` ? 'Uploading...' : 'Upload sponsor logo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={(e) =>
                    onUploadImage(e.target.files?.[0], `sponsor-${section.id}-${i}`, (url) =>
                      updateItem(i, 'logoUrl', url)
                    )
                  }
                  className="hidden"
                />
              </label>
            </div>
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            onChange({
              ...data,
              items: [...items, { name: '', tier: 'Partner', logoUrl: '', website: '' }],
            })
          }
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          + Add sponsor
        </button>
      </div>
    );
  }

  if (section.type === 'venue') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <select
          value={data.mode || 'offline'}
          onChange={(e) => onChange({ ...data, mode: e.target.value })}
          className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        >
          <option value="offline">Offline Venue</option>
          <option value="online">Online Platform</option>
        </select>
        <input
          type="text"
          value={data.address || ''}
          onChange={(e) => onChange({ ...data, address: e.target.value })}
          placeholder="Venue address or platform name"
          className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={data.notes || ''}
          onChange={(e) => onChange({ ...data, notes: e.target.value })}
          placeholder="Parking instructions, gate entry, or join notes"
          className="sm:col-span-2 rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
      </div>
    );
  }

  if (section.type === 'faqs') {
    const items = Array.isArray(data.items) ? data.items : [];
    const updateItem = (i, key, val) => {
      const next = items.map((it, idx) => (idx === i ? { ...it, [key]: val } : it));
      onChange({ ...data, items: next });
    };
    return (
      <div className="space-y-3">
        {items.map((faq, i) => (
          <div key={i} className="space-y-2 rounded border border-zinc-200 bg-white p-3">
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={faq.question || ''}
                onChange={(e) => updateItem(i, 'question', e.target.value)}
                placeholder="Question"
                className="w-full rounded border border-zinc-300 px-2.5 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={() => onChange({ ...data, items: items.filter((_, idx) => idx !== i) })}
                className="text-red-500 hover:text-red-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <textarea
              rows={2}
              value={faq.answer || ''}
              onChange={(e) => updateItem(i, 'answer', e.target.value)}
              placeholder="Answer"
              className="block w-full rounded border border-zinc-300 px-2.5 py-1.5 text-xs"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() => onChange({ ...data, items: [...items, { question: '', answer: '' }] })}
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          + Add FAQ
        </button>
      </div>
    );
  }

  if (section.type === 'contact') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="email"
          value={data.email || ''}
          onChange={(e) => onChange({ ...data, email: e.target.value })}
          placeholder="Support email"
          className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
        <input
          type="tel"
          value={data.phone || ''}
          onChange={(e) => onChange({ ...data, phone: e.target.value })}
          placeholder="Support phone"
          className="rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={data.note || ''}
          onChange={(e) => onChange({ ...data, note: e.target.value })}
          placeholder="Office hours or additional contact note"
          className="sm:col-span-2 rounded border border-zinc-300 bg-white px-3 py-2 text-sm"
        />
      </div>
    );
  }

  return null;
}
