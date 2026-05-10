'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Trash2, Edit2, Download, ChevronDown, ChevronUp, Loader2, Check, X, MapPin } from 'lucide-react';
import { createQuery, fetchQueries, updateQuery, deleteQuery, getExportUrl, fetchSuggestions } from '@/lib/api';
import type { WeatherQuery } from '@/lib/types';
import type { Suggestion } from '@/lib/api';
import ErrorBanner from './ErrorBanner';
import { convertTemp } from '@/lib/units';

const EXPORT_FORMATS = ['json', 'csv', 'xml', 'markdown', 'pdf'];

export default function QueryManager() {
  const [queries, setQueries] = useState<WeatherQuery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const loadQueries = useCallback(async () => {
    try {
      setLoading(true);
      const data = await fetchQueries();
      setQueries(data);
    } catch {
      setError('Failed to load saved queries. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadQueries(); }, [loadQueries]);

  async function handleDelete(id: number) {
    if (!confirm('Delete this record?')) return;
    try {
      await deleteQuery(id);
      setQueries((prev) => prev.filter((q) => q.id !== id));
    } catch {
      setError('Failed to delete record.');
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Saved Weather Queries</h2>
          <p className="text-slate-400 text-sm">Store and manage weather lookups by location and date range</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <ExportMenu />
          <button
            onClick={() => setShowForm((v) => !v)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm font-medium transition"
          >
            <Plus className="w-4 h-4" />
            New Query
          </button>
        </div>
      </div>

      {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

      {showForm && (
        <CreateQueryForm
          onCreated={(q) => { setQueries((prev) => [q, ...prev]); setShowForm(false); }}
          onCancel={() => setShowForm(false)}
          onError={setError}
        />
      )}

      {loading ? (
        <div className="text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-blue-400 mx-auto" />
          <p className="text-slate-400 mt-3 text-sm">Loading queries...</p>
        </div>
      ) : queries.length === 0 ? (
        <div className="glass p-10 text-center">
          <p className="text-slate-400">No saved queries yet. Create one above.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {queries.map((q) =>
            editingId === q.id ? (
              <EditQueryForm
                key={q.id}
                query={q}
                onUpdated={(updated) => {
                  setQueries((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
                  setEditingId(null);
                }}
                onCancel={() => setEditingId(null)}
                onError={setError}
              />
            ) : (
              <QueryCard
                key={q.id}
                query={q}
                expanded={expandedId === q.id}
                onToggle={() => setExpandedId(expandedId === q.id ? null : q.id)}
                onEdit={() => setEditingId(q.id)}
                onDelete={() => handleDelete(q.id)}
              />
            )
          )}
        </div>
      )}
    </div>
  );
}

// ─── Location Autocomplete Input ──────────────────────────────────────────────
function LocationInput({
  value,
  onChange,
  required,
  focusRingColor = 'blue',
}: {
  value: string;
  onChange: (val: string) => void;
  required?: boolean;
  focusRingColor?: 'blue' | 'yellow';
}) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDrop, setShowDrop] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    onChange(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (val.trim().length < 2) { setSuggestions([]); setShowDrop(false); return; }
    debounceRef.current = setTimeout(async () => {
      try {
        const data = await fetchSuggestions(val);
        setSuggestions(data);
        setShowDrop(data.length > 0);
        setActiveIdx(-1);
      } catch { setSuggestions([]); }
    }, 300);
  }

  function select(s: Suggestion) {
    onChange(s.display);
    setSuggestions([]);
    setShowDrop(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!showDrop) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIdx((i) => Math.max(i - 1, -1)); }
    else if (e.key === 'Enter' && activeIdx >= 0) { e.preventDefault(); select(suggestions[activeIdx]); }
    else if (e.key === 'Escape') { setShowDrop(false); }
  }

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setShowDrop(false);
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const ring = focusRingColor === 'yellow' ? 'focus:ring-yellow-400' : 'focus:ring-blue-400';

  return (
    <div ref={wrapperRef} className="relative">
      <input
        required={required}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        onFocus={() => suggestions.length > 0 && setShowDrop(true)}
        placeholder="City, zip code, landmark..."
        autoComplete="off"
        className={`w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-slate-500 focus:outline-none focus:ring-2 ${ring} text-sm`}
      />
      {showDrop && (
        <div
          className="absolute top-full left-0 right-0 mt-1 z-50 rounded-xl overflow-hidden shadow-2xl border border-white/10"
          style={{ background: 'rgba(15, 23, 42, 0.97)', backdropFilter: 'blur(16px)' }}
        >
          {suggestions.map((s, i) => (
            <button
              key={`${s.lat}-${s.lon}`}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); select(s); }}
              onMouseEnter={() => setActiveIdx(i)}
              className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors ${
                i === activeIdx ? 'bg-blue-500/25' : 'hover:bg-white/5'
              } ${i > 0 ? 'border-t border-white/5' : ''}`}
            >
              <MapPin className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
              <span className="text-white text-sm">{s.name}</span>
              {(s.state || s.country) && (
                <span className="text-slate-400 text-xs">{[s.state, s.country].filter(Boolean).join(', ')}</span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Create Form ──────────────────────────────────────────────────────────────
function CreateQueryForm({
  onCreated,
  onCancel,
  onError,
}: {
  onCreated: (q: WeatherQuery) => void;
  onCancel: () => void;
  onError: (msg: string) => void;
}) {
  const [form, setForm] = useState({ location: '', date_from: '', date_to: '', notes: '' });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.date_from || !form.date_to) { onError('Both dates are required.'); return; }
    if (new Date(form.date_to) < new Date(form.date_from)) { onError('End date must be on or after start date.'); return; }
    setSaving(true);
    try {
      const result = await createQuery(form);
      onCreated(result);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string; details?: { msg: string }[] } } };
      const msg = e?.response?.data?.error ||
        e?.response?.data?.details?.map((d) => d.msg).join(', ') ||
        'Failed to create query.';
      onError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass p-5 space-y-4">
      <h3 className="text-white font-medium">New Weather Query</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="text-slate-400 text-xs mb-1 block">Location *</label>
          <LocationInput required value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
        </div>
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Date From *</label>
          <input
            required
            type="date"
            value={form.date_from}
            onChange={(e) => setForm({ ...form, date_from: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
          />
        </div>
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Date To * <span className="text-slate-500">(max 14 days)</span></label>
          <input
            required
            type="date"
            value={form.date_to}
            min={form.date_from}
            onChange={(e) => setForm({ ...form, date_to: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="text-slate-400 text-xs mb-1 block">Notes (optional)</label>
          <input
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
            placeholder="Trip notes, reminders..."
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-400 text-sm"
          />
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-slate-400 hover:text-white text-sm transition">
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {saving ? 'Fetching weather...' : 'Save Query'}
        </button>
      </div>
    </form>
  );
}

// ─── Edit Form ────────────────────────────────────────────────────────────────
function EditQueryForm({
  query,
  onUpdated,
  onCancel,
  onError,
}: {
  query: WeatherQuery;
  onUpdated: (q: WeatherQuery) => void;
  onCancel: () => void;
  onError: (msg: string) => void;
}) {
  const [form, setForm] = useState({
    location: query.location ?? '',
    date_from: query.date_from ?? '',
    date_to: query.date_to ?? '',
    notes: query.notes ?? '',
  });
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (new Date(form.date_to) < new Date(form.date_from)) { onError('End date must be on or after start date.'); return; }
    setSaving(true);
    try {
      const result = await updateQuery(query.id, form);
      onUpdated(result);
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { error?: string } } })?.response?.data?.error || 'Failed to update.';
      onError(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="glass p-5 space-y-4 border border-yellow-500/30">
      <h3 className="text-yellow-300 font-medium text-sm">Editing Record #{query.id}</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label className="text-slate-400 text-xs mb-1 block">Location</label>
          <LocationInput focusRingColor="yellow" value={form.location} onChange={(v) => setForm({ ...form, location: v })} />
        </div>
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Date From</label>
          <input type="date" value={form.date_from} onChange={(e) => setForm({ ...form, date_from: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm" />
        </div>
        <div>
          <label className="text-slate-400 text-xs mb-1 block">Date To <span className="text-slate-500">(max 14 days)</span></label>
          <input type="date" value={form.date_to} min={form.date_from} onChange={(e) => setForm({ ...form, date_to: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm" />
        </div>
        <div className="sm:col-span-2">
          <label className="text-slate-400 text-xs mb-1 block">Notes</label>
          <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-white/10 border border-white/20 text-white focus:outline-none focus:ring-2 focus:ring-yellow-400 text-sm" />
        </div>
      </div>
      <div className="flex gap-2 justify-end">
        <button type="button" onClick={onCancel} className="flex items-center gap-1 px-4 py-2 text-slate-400 hover:text-white text-sm transition">
          <X className="w-4 h-4" /> Cancel
        </button>
        <button type="submit" disabled={saving}
          className="flex items-center gap-2 px-4 py-2 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-white rounded-lg text-sm font-medium transition">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
          {saving ? 'Updating...' : 'Update'}
        </button>
      </div>
    </form>
  );
}

// ─── Query Card ───────────────────────────────────────────────────────────────
function QueryCard({
  query,
  expanded,
  onToggle,
  onEdit,
  onDelete,
}: {
  query: WeatherQuery;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const results = query.weather_data?.results || [];

  return (
    <div className="glass overflow-hidden">
      <div className="flex items-center gap-3 p-4 cursor-pointer hover:bg-white/5 transition" onClick={onToggle}>
        <div className="flex-1 min-w-0">
          <p className="text-white font-medium truncate">{query.location_resolved || query.location}</p>
          <p className="text-slate-400 text-xs">{query.date_from} → {query.date_to}</p>
          {query.notes && <p className="text-slate-500 text-xs italic mt-0.5 truncate">{query.notes}</p>}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-slate-500 text-xs hidden sm:block">{new Date(query.created_at).toLocaleDateString()}</span>
          <button onClick={(e) => { e.stopPropagation(); onEdit(); }}
            className="p-1.5 text-slate-400 hover:text-yellow-300 transition" aria-label="Edit">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={(e) => { e.stopPropagation(); onDelete(); }}
            className="p-1.5 text-slate-400 hover:text-red-400 transition" aria-label="Delete">
            <Trash2 className="w-4 h-4" />
          </button>
          {expanded ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
        </div>
      </div>

      {expanded && results.length > 0 && (
        <div className="border-t border-white/10 p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-slate-400 text-xs">
                  <th className="text-left pb-2 pr-4">Date</th>
                  <th className="text-left pb-2 pr-4">Temp (°C)</th>
                  <th className="text-left pb-2 pr-4">Feels Like</th>
                  <th className="text-left pb-2 pr-4">Description</th>
                  <th className="text-left pb-2 pr-4">Humidity</th>
                  <th className="text-left pb-2">Wind</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r) => (
                  <tr key={r.date} className="border-t border-white/5 text-slate-300">
                    <td className="py-1.5 pr-4">{r.date}</td>
                    <td className="py-1.5 pr-4">{Math.round(convertTemp(r.temp, 'C'))}°C</td>
                    <td className="py-1.5 pr-4">{Math.round(convertTemp(r.feels_like, 'C'))}°C</td>
                    <td className="py-1.5 pr-4 capitalize">{r.description}</td>
                    <td className="py-1.5 pr-4">{r.humidity}%</td>
                    <td className="py-1.5">{r.wind_speed.toFixed(1)} m/s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {expanded && results.length === 0 && (
        <div className="border-t border-white/10 p-4 text-center space-y-1">
          <p className="text-slate-400 text-sm">No forecast data for this date range.</p>
          <p className="text-slate-500 text-xs">The free OpenWeather tier only covers the next ~5 days. Try a date range starting today or tomorrow.</p>
        </div>
      )}
    </div>
  );
}

// ─── Export Menu ──────────────────────────────────────────────────────────────
function ExportMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-4 py-2 glass-dark hover:bg-white/10 text-slate-300 hover:text-white rounded-lg text-sm font-medium transition"
      >
        <Download className="w-4 h-4" />
        Export
        <ChevronDown className="w-3 h-3" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 glass-dark rounded-xl overflow-hidden z-10 min-w-[140px] shadow-xl">
          {EXPORT_FORMATS.map((fmt) => (
            <a
              key={fmt}
              href={getExportUrl(fmt)}
              download
              onClick={() => setOpen(false)}
              className="block px-4 py-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white transition uppercase"
            >
              {fmt}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
