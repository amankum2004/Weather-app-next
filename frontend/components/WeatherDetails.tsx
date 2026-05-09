'use client';

import { Droplets, Wind, Eye, Gauge, Cloud } from 'lucide-react';
import type { CurrentWeatherData } from '@/lib/types';
import type { TempUnit } from '@/lib/units';
import { formatTemp, formatWind, formatVisibility } from '@/lib/units';

interface Props {
  data: CurrentWeatherData;
  unit: TempUnit;
}

export default function WeatherDetails({ data, unit }: Props) {
  const details = [
    { icon: <Droplets className="w-5 h-5 text-blue-400" />, label: 'Humidity',    value: `${data.humidity}%` },
    { icon: <Wind className="w-5 h-5 text-cyan-400" />,     label: 'Wind Speed',  value: formatWind(data.wind_speed, unit) },
    { icon: <Eye className="w-5 h-5 text-purple-400" />,    label: 'Visibility',  value: data.visibility ? formatVisibility(data.visibility, unit) : 'N/A' },
    { icon: <Gauge className="w-5 h-5 text-orange-400" />,  label: 'Pressure',    value: `${data.pressure} hPa` },
    { icon: <Cloud className="w-5 h-5 text-slate-400" />,   label: 'Cloud Cover', value: `${data.clouds}%` },
    { icon: <Droplets className="w-5 h-5 text-teal-400" />, label: 'Feels Like',  value: formatTemp(data.feels_like, unit) },
  ];

  return (
    <div className="glass p-5">
      <h3 className="text-slate-300 text-sm font-medium mb-4 uppercase tracking-wider">Weather Details</h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {details.map((d) => (
          <div key={d.label} className="glass-dark flex items-center gap-3 px-4 py-3">
            {d.icon}
            <div>
              <p className="text-slate-400 text-xs">{d.label}</p>
              <p className="text-white font-medium text-sm">{d.value}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
