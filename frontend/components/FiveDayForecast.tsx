'use client';

import Image from 'next/image';
import type { ForecastDay } from '@/lib/types';
import type { TempUnit } from '@/lib/units';
import { formatTemp } from '@/lib/units';

interface Props {
  forecast: ForecastDay[];
  unit: TempUnit;
}

function formatDay(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);

  if (target.getTime() === today.getTime()) return 'Today';
  if (target.getTime() === today.getTime() + 86400000) return 'Tomorrow';
  return d.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function FiveDayForecast({ forecast, unit }: Props) {
  return (
    <div className="glass p-5">
      <h3 className="text-slate-300 text-sm font-medium mb-4 uppercase tracking-wider">5-Day Forecast</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
        {forecast.map((day) => (
          <div
            key={day.date}
            className="glass-dark flex flex-col items-center py-4 px-2 text-center"
          >
            <p className="text-slate-300 text-xs font-medium mb-1">{formatDay(day.date)}</p>
            <Image
              src={`https://openweathermap.org/img/wn/${day.icon}@2x.png`}
              alt={day.description}
              width={50}
              height={50}
            />
            <p className="text-white font-bold text-lg">{formatTemp(day.temp_max, unit)}</p>
            <p className="text-slate-400 text-sm">{formatTemp(day.temp_min, unit)}</p>
            <p className="text-slate-400 text-xs capitalize mt-1 leading-tight">{day.description}</p>
            {day.pop > 0 && (
              <p className="text-blue-400 text-xs mt-1">💧 {Math.round(day.pop * 100)}%</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
