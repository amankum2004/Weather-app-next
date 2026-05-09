'use client';

import Image from 'next/image';
import type { WeatherResponse } from '@/lib/types';
import type { TempUnit } from '@/lib/units';
import { formatTemp, formatWind } from '@/lib/units';

interface Props {
  data: WeatherResponse;
  unit: TempUnit;
}

function formatTime(unix: number) {
  return new Date(unix * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function windDirection(deg: number) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(deg / 45) % 8];
}

export default function CurrentWeather({ data, unit }: Props) {
  const { location, current } = data;

  return (
    <div className="glass p-6 flex flex-col sm:flex-row items-center sm:items-start gap-6">
      {/* Icon + Temp */}
      <div className="flex flex-col items-center min-w-[140px]">
        <Image
          src={`https://openweathermap.org/img/wn/${current.icon}@4x.png`}
          alt={current.description}
          width={120}
          height={120}
          priority
        />
        <p className="text-6xl font-bold text-white">{formatTemp(current.temp, unit)}</p>
        <p className="text-slate-300 capitalize mt-1">{current.description}</p>
      </div>

      {/* Location + Details */}
      <div className="flex-1 text-center sm:text-left">
        <h2 className="text-2xl md:text-3xl font-semibold text-white">
          {location.name}
          {location.state ? `, ${location.state}` : ''}
          {location.country ? `, ${location.country}` : ''}
        </h2>
        <p className="text-slate-400 text-sm mb-4">
          {location.lat.toFixed(4)}°, {location.lon.toFixed(4)}°
        </p>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-sm">
          <Stat label="Feels Like" value={formatTemp(current.feels_like, unit)} />
          <Stat
            label="High / Low"
            value={`${formatTemp(current.temp_max, unit)} / ${formatTemp(current.temp_min, unit)}`}
          />
          <Stat label="Humidity" value={`${current.humidity}%`} />
          <Stat
            label="Wind"
            value={`${formatWind(current.wind_speed, unit)} ${windDirection(current.wind_deg)}`}
          />
          <Stat label="Sunrise" value={formatTime(current.sunrise)} />
          <Stat label="Sunset" value={formatTime(current.sunset)} />
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-dark px-3 py-2">
      <p className="text-slate-400 text-xs">{label}</p>
      <p className="text-white font-medium">{value}</p>
    </div>
  );
}
