'use client';

import { ExternalLink } from 'lucide-react';
import type { MapData } from '@/lib/types';

interface Props {
  mapData: MapData;
  locationName: string;
}

export default function MapEmbed({ mapData, locationName }: Props) {
  const embedSrc = mapData.embedUrl || mapData.osmUrl;

  return (
    <div className="glass p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-slate-300 text-sm font-medium uppercase tracking-wider">Map</h3>
        <a
          href={mapData.googleMapsLink}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-blue-400 hover:text-blue-300 text-xs transition"
        >
          Open in Google Maps <ExternalLink className="w-3 h-3" />
        </a>
      </div>
      <div className="rounded-xl overflow-hidden border border-white/10">
        <iframe
          src={embedSrc}
          title={`Map of ${locationName}`}
          width="100%"
          height="300"
          loading="lazy"
          className="block"
          aria-label={`Interactive map showing ${locationName}`}
        />
      </div>
      {!mapData.embedUrl && (
        <p className="text-slate-500 text-xs mt-2 text-center">
          Showing OpenStreetMap. Add a Google Maps API key for enhanced maps.
        </p>
      )}
    </div>
  );
}
