'use client';

import { useState, useEffect, useRef, FormEvent, useCallback } from 'react';
import { Search, MapPin, Loader2, X } from 'lucide-react';
import { fetchSuggestions } from '@/lib/api';
import type { Suggestion } from '@/lib/types';

interface Props {
  onSearch: (location: string, lat?: number, lon?: number) => void;
  loading: boolean;
}

const DEBOUNCE_MS = 300;

export default function SearchBar({ onSearch, loading }: Props) {
  const [input, setInput] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [sugLoading, setSugLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Debounced fetch
  const fetchSugs = useCallback((value: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length < 2) {
      setSuggestions([]);
      setShowDropdown(false);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      setSugLoading(true);
      try {
        const data = await fetchSuggestions(value);
        setSuggestions(data);
        setShowDropdown(data.length > 0);
        setActiveIndex(-1);
      } catch {
        setSuggestions([]);
      } finally {
        setSugLoading(false);
      }
    }, DEBOUNCE_MS);
  }, []);

  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setInput(val);
    fetchSugs(val);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    closeDropdown();
    onSearch(trimmed);
  }

  function selectSuggestion(s: Suggestion) {
    setInput(s.display);
    closeDropdown();
    onSearch(s.display, s.lat, s.lon);
  }

  function closeDropdown() {
    setShowDropdown(false);
    setActiveIndex(-1);
  }

  // Keyboard navigation
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!showDropdown) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && activeIndex >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      closeDropdown();
    }
  }

  // Close on outside click
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        dropdownRef.current && !dropdownRef.current.contains(e.target as Node) &&
        inputRef.current && !inputRef.current.contains(e.target as Node)
      ) {
        closeDropdown();
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  function handleGeolocate() {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    setGeoError('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const { latitude, longitude } = pos.coords;
        setInput(`${latitude.toFixed(4)}, ${longitude.toFixed(4)}`);
        closeDropdown();
        onSearch('My Location', latitude, longitude);
      },
      (err) => {
        setGeoLoading(false);
        setGeoError(
          err.code === 1
            ? 'Location access denied. Please allow location access or type a location.'
            : 'Unable to retrieve your location.'
        );
      }
    );
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <form onSubmit={handleSubmit} className="flex gap-2">
        {/* Input + dropdown wrapper */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 z-10 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
            placeholder="City, zip code, landmark, or coordinates..."
            autoComplete="off"
            spellCheck={false}
            className="w-full pl-10 pr-8 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
            aria-label="Search location"
            aria-autocomplete="list"
            aria-expanded={showDropdown}
            aria-activedescendant={activeIndex >= 0 ? `sug-${activeIndex}` : undefined}
          />

          {/* Clear button */}
          {input && (
            <button
              type="button"
              onClick={() => { setInput(''); setSuggestions([]); setShowDropdown(false); inputRef.current?.focus(); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition"
              aria-label="Clear input"
            >
              {sugLoading
                ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                : <X className="w-3.5 h-3.5" />
              }
            </button>
          )}

          {/* Suggestions dropdown */}
          {showDropdown && (
            <div
              ref={dropdownRef}
              role="listbox"
              aria-label="Location suggestions"
              className="absolute top-full left-0 right-0 mt-1 z-50 rounded-xl overflow-hidden shadow-2xl border border-white/10"
              style={{ background: 'rgba(15, 23, 42, 0.97)', backdropFilter: 'blur(16px)' }}
            >
              {suggestions.map((s, i) => (
                <button
                  key={`${s.lat}-${s.lon}`}
                  id={`sug-${i}`}
                  role="option"
                  aria-selected={i === activeIndex}
                  type="button"
                  onMouseDown={(e) => { e.preventDefault(); selectSuggestion(s); }}
                  onMouseEnter={() => setActiveIndex(i)}
                  className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${
                    i === activeIndex ? 'bg-blue-500/25' : 'hover:bg-white/5'
                  } ${i > 0 ? 'border-t border-white/5' : ''}`}
                >
                  <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-white text-sm font-medium">{s.name}</span>
                    {(s.state || s.country) && (
                      <span className="text-slate-400 text-xs ml-2">
                        {[s.state, s.country].filter(Boolean).join(', ')}
                      </span>
                    )}
                  </div>
                  <span className="ml-auto text-slate-600 text-xs flex-shrink-0">
                    {s.lat.toFixed(2)}, {s.lon.toFixed(2)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-5 py-3 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl font-medium transition flex items-center gap-2"
          aria-label="Search weather"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          <span className="hidden sm:inline">Search</span>
        </button>

        <button
          type="button"
          onClick={handleGeolocate}
          disabled={geoLoading || loading}
          className="px-4 py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl transition flex items-center gap-2"
          aria-label="Use my location"
          title="Use my current location"
        >
          {geoLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
          <span className="hidden sm:inline">My Location</span>
        </button>
      </form>

      {geoError && (
        <p className="text-red-400 text-sm mt-2 text-center" role="alert">{geoError}</p>
      )}
      <p className="text-slate-500 text-xs text-center mt-2">
        Try: "New York", "110001,IN", "Eiffel Tower", "35.6762, 139.6503"
      </p>
    </div>
  );
}
