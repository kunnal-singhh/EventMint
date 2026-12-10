import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios.js';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
];

const OPTION_TYPES = new Set(['dropdown', 'radio', 'checkbox']);

const FIELD_PRESETS = [
  { label: 'College / University', type: 'short_text', required: false, placeholder: 'Enter institution name' },
  { label: 'Course / Branch', type: 'short_text', required: false, placeholder: 'e.g. B.Tech CSE' },
  {
    label: 'Year of Study',
    type: 'dropdown',
    required: false,
    options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate'],
  },
  { label: 'Company', type: 'short_text', required: false, placeholder: 'Company or organization' },
  { label: 'Designation', type: 'short_text', required: false, placeholder: 'Your role or title' },
  { label: 'Age', type: 'number', required: false, placeholder: '18' },
  {
    label: 'Gender',
    type: 'radio',
    required: false,
    options: ['Female', 'Male', 'Non-binary', 'Prefer not to say'],
  },
  { label: 'Address', type: 'long_text', required: false, placeholder: 'Street, City, State' },
];

export default function FormBuilder({ event, onSaved }) {
  const [fields, setFields] = useState(() =>
    (event.formFields || []).map((f) => ({
      ...f,
      options: Array.isArray(f.options) ? f.options : [],
    }))
  );
  const [saving, setSaving] = useState(false);

  const addCustomField = () => {
    setFields((prev) => [
      ...prev,
      {
        fieldId: `field_${Date.now()}`,
        label: '',
        type: 'short_text',
        required: false,
        placeholder: '',
        options: [],
      },
    ]);
  };

  const addPreset = (preset) => {
    const baseId = preset.label.toLowerCase().replace(/[^a-z0-9]+/g, '_');
    const exists = fields.some((f) => f.fieldId === baseId);
    setFields((prev) => [
      ...prev,
      {
        fieldId: exists ? `${baseId}_${Date.now()}` : baseId,
        label: preset.label,
        type: preset.type,
        required: preset.required,
        placeholder: preset.placeholder || '',
        options: preset.options ? [...preset.options] : [],
      },
    ]);
  };

  const updateField = (index, patch) => {
    setFields((prev) =>
      prev.map((f, idx) => {
        if (idx !== index) return f;
        const next = { ...f, ...patch };
        if (patch.type && OPTION_TYPES.has(patch.type) && next.options.length === 0) {
          next.options = ['Option 1', 'Option 2'];
        }
        return next;
      })
    );
  };

  const moveField = (index, dir) => {
    const target = index + dir;
    if (target < 0 || target >= fields.length) return;
    setFields((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeField = (index) => {
    setFields((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSave = async () => {
    if (fields.length === 0) {
      toast.error('Add at least one registration field');
      return;
    }

    for (let i = 0; i < fields.length; i += 1) {
      if (!fields[i].label.trim()) {
        toast.error(`Field #${i + 1} needs a label`);
        return;
      }
      if (OPTION_TYPES.has(fields[i].type)) {
        const validOpts = fields[i].options.map((o) => o.trim()).filter(Boolean);
        if (validOpts.length === 0) {
          toast.error(`"${fields[i].label}" needs at least one option`);
          return;
        }
      }
    }

    setSaving(true);
    try {
      const res = await api.put(`/events/${event._id}/form-fields`, {
        formFields: fields,
      });
      setFields(res.data.event.formFields);
      onSaved(res.data.event);
      toast.success('Registration form saved');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save form');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-200 bg-white px-5 py-3.5">
        <div>
          <h2 className="text-sm font-semibold text-zinc-900">Dynamic Registration Form</h2>
          <p className="text-xs text-zinc-500">
            Configure the fields participants fill out on your public event page.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={addCustomField}
            className="inline-flex items-center gap-1.5 rounded-md border border-zinc-300 px-3.5 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Plus className="h-4 w-4" />
            Add Field
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Form'}
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Quick-Add Common Fields
        </p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {FIELD_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => addPreset(preset)}
              className="inline-flex items-center gap-1 rounded-full border border-zinc-200 bg-stone-50 px-3 py-1 text-xs font-medium text-zinc-700 hover:border-zinc-300 hover:bg-zinc-100"
            >
              <Plus className="h-3 w-3" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        {fields.length === 0 ? (
          <div className="rounded-lg border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500">
            No form fields configured. Add a field or click a quick-add preset above.
          </div>
        ) : (
          fields.map((field, idx) => (
            <div
              key={field.fieldId || idx}
              className="rounded-lg border border-zinc-200 bg-white p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-3">
                <span className="text-xs font-medium text-zinc-500">Field #{idx + 1}</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveField(idx, -1)}
                    disabled={idx === 0}
                    className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveField(idx, 1)}
                    disabled={idx === fields.length - 1}
                    className="rounded p-1.5 text-zinc-500 hover:bg-zinc-100 disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="rounded p-1.5 text-red-600 hover:bg-red-50"
                    title="Remove field"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-4">
                  <label className="block text-xs font-medium text-zinc-600">Field Label</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    placeholder="e.g. College Name"
                    className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-zinc-600">Input Type</label>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm focus:border-emerald-700 focus:outline-none"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-zinc-600">Placeholder</label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                    placeholder="Optional hint text"
                    disabled={OPTION_TYPES.has(field.type) || field.type === 'date'}
                    className="mt-1 block w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm disabled:bg-zinc-50 focus:border-emerald-700 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2 flex items-end pb-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(idx, { required: e.target.checked })}
                      className="h-4 w-4 rounded border-zinc-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    Required
                  </label>
                </div>
              </div>

              {OPTION_TYPES.has(field.type) && (
                <div className="rounded-md border border-zinc-200 bg-stone-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-zinc-700">Options</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(idx, {
                          options: [...field.options, `Option ${field.options.length + 1}`],
                        })
                      }
                      className="text-xs font-medium text-emerald-700 hover:underline"
                    >
                      + Add option
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {field.options.map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const nextOpts = field.options.map((o, i) =>
                              i === optIdx ? e.target.value : o
                            );
                            updateField(idx, { options: nextOpts });
                          }}
                          placeholder={`Option ${optIdx + 1}`}
                          className="block w-full rounded border border-zinc-300 bg-white px-2.5 py-1 text-sm focus:border-emerald-700 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateField(idx, {
                              options: field.options.filter((_, i) => i !== optIdx),
                            })
                          }
                          disabled={field.options.length <= 1}
                          className="rounded p-1 text-zinc-400 hover:text-red-600 disabled:opacity-30"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
