import axios from 'axios';
import type { WeatherResponse, WeatherQuery } from './types';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export interface Suggestion {
  name: string;
  state: string | null;
  country: string;
  lat: number;
  lon: number;
  display: string;
}

export async function fetchSuggestions(q: string): Promise<Suggestion[]> {
  if (q.trim().length < 2) return [];
  const res = await axios.get(`${API}/api/weather/suggest`, { params: { q } });
  return res.data;
}

export async function fetchCurrentWeather(
  location?: string,
  lat?: number,
  lon?: number
): Promise<WeatherResponse> {
  const params: Record<string, string | number> = {};
  if (lat !== undefined && lon !== undefined) {
    params.lat = lat;
    params.lon = lon;
  } else if (location) {
    params.location = location;
  }
  const res = await axios.get(`${API}/api/weather/current`, { params });
  return res.data;
}

export async function fetchMaps(location?: string, lat?: number, lon?: number) {
  const params: Record<string, string | number> = {};
  if (lat !== undefined && lon !== undefined) {
    params.lat = lat;
    params.lon = lon;
    if (location) params.location = location;
  } else if (location) {
    params.location = location;
  }
  const res = await axios.get(`${API}/api/weather/maps`, { params });
  return res.data;
}

export async function fetchVideos(location: string) {
  const res = await axios.get(`${API}/api/weather/videos`, { params: { location } });
  return res.data;
}

// CRUD
export async function createQuery(data: {
  location: string;
  date_from: string;
  date_to: string;
  notes?: string;
}) {
  const res = await axios.post(`${API}/api/weather/queries`, data);
  return res.data;
}

export async function fetchQueries(): Promise<WeatherQuery[]> {
  const res = await axios.get(`${API}/api/weather/queries`);
  return res.data;
}

export async function fetchQuery(id: number): Promise<WeatherQuery> {
  const res = await axios.get(`${API}/api/weather/queries/${id}`);
  return res.data;
}

export async function updateQuery(
  id: number,
  data: { location?: string; date_from?: string; date_to?: string; notes?: string }
) {
  const res = await axios.put(`${API}/api/weather/queries/${id}`, data);
  return res.data;
}

export async function deleteQuery(id: number) {
  const res = await axios.delete(`${API}/api/weather/queries/${id}`);
  return res.data;
}

export function getExportUrl(format: string) {
  return `${API}/api/weather/export?format=${format}`;
}
