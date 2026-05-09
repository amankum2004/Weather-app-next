'use client';

import type { TempUnit } from '@/lib/units';

interface Props {
  unit: TempUnit;
  onChange: (unit: TempUnit) => void;
}

const UNITS: { value: TempUnit; label: string }[] = [
  { value: 'C', label: '°C' },
  { value: 'F', label: '°F' },
  { value: 'K', label: 'K' },
];

export default function UnitSelector({ unit, onChange }: Props) {
  return (
    <div className="flex items-center gap-1 glass-dark rounded-xl p-1" role="group" aria-label="Temperature unit">
      {UNITS.map((u) => (
        <button
          key={u.value}
          onClick={() => onChange(u.value)}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
            unit === u.value
              ? 'bg-blue-500 text-white shadow'
              : 'text-slate-400 hover:text-white'
          }`}
          aria-pressed={unit === u.value}
        >
          {u.label}
        </button>
      ))}
    </div>
  );
}
