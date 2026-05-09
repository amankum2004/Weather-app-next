'use client';

import { useState, useCallback } from 'react';
import SearchBar from '@/components/SearchBar';
import CurrentWeather from '@/components/CurrentWeather';
import FiveDayForecast from '@/components/FiveDayForecast';
import WeatherDetails from '@/components/WeatherDetails';
import QueryManager from '@/components/QueryManager';
import MapEmbed from '@/components/MapEmbed';
import VideoResults from '@/components/VideoResults';
import ErrorBanner from '@/components/ErrorBanner';
import UnitSelector from '@/components/UnitSelector';
import { fetchCurrentWeather, fetchMaps, fetchVideos } from '@/lib/api';
import type { WeatherResponse, MapData, VideoItem } from '@/lib/types';
import type { TempUnit } from '@/lib/units';

type Tab = 'weather' | 'queries';

export default function Home() {
  const [tab, setTab] = useState<Tab>('weather');
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [mapData, setMapData] = useState<MapData | null>(null);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchedLocation, setSearchedLocation] = useState('');
  const [unit, setUnit] = useState<TempUnit>('C');

  const handleSearch = useCallback(async (location: string, lat?: number, lon?: number) => {
    setLoading(true);
    setError(null);
    setWeather(null);
    setMapData(null);
    setVideos([]);
    setSearchedLocation(location);

    try {
      const [weatherData, mapsData, videosData] = await Promise.allSettled([
        fetchCurrentWeather(location, lat, lon),
        fetchMaps(location, lat, lon),
        fetchVideos(location),
      ]);

      if (weatherData.status === 'fulfilled') {
        setWeather(weatherData.value);
      } else {
        throw new Error((weatherData.reason as Error).message || 'Failed to fetch weather');
      }

      if (mapsData.status === 'fulfilled') setMapData(mapsData.value.maps);
      if (videosData.status === 'fulfilled') setVideos(videosData.value.items || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <main className="min-h-screen px-4 py-8 md:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <header className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-2">
            🌤 WeatherNow
          </h1>
          <p className="text-slate-400 text-sm md:text-base">
            Real-time weather for any location on Earth
          </p>
        </header>

        {/* Tab Navigation + Unit Selector */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-6">
          <div className="flex gap-2 glass p-1">
            <button
              onClick={() => setTab('weather')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === 'weather' ? 'bg-blue-500 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Current Weather
            </button>
            <button
              onClick={() => setTab('queries')}
              className={`px-5 py-2 rounded-lg text-sm font-medium transition-all ${
                tab === 'queries' ? 'bg-blue-500 text-white shadow' : 'text-slate-300 hover:text-white'
              }`}
            >
              Saved Queries
            </button>
          </div>

          {tab === 'weather' && (
            <UnitSelector unit={unit} onChange={setUnit} />
          )}
        </div>

        {tab === 'weather' && (
          <>
            <SearchBar onSearch={handleSearch} loading={loading} />

            {error && <ErrorBanner message={error} onDismiss={() => setError(null)} />}

            {loading && (
              <div className="text-center py-16">
                <div className="inline-block w-10 h-10 border-4 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <p className="text-slate-400 mt-4">Fetching weather data...</p>
              </div>
            )}

            {weather && !loading && (
              <div className="space-y-6 mt-6">
                <CurrentWeather data={weather} unit={unit} />
                <WeatherDetails data={weather.current} unit={unit} />
                <FiveDayForecast forecast={weather.forecast} unit={unit} />
                {mapData && <MapEmbed mapData={mapData} locationName={searchedLocation} />}
                {videos.length > 0 && <VideoResults videos={videos} location={searchedLocation} />}
              </div>
            )}
          </>
        )}

        {tab === 'queries' && <QueryManager />}
      </div>
    </main>
  );
}
