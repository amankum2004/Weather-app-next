'use client';

import Image from 'next/image';
import { ExternalLink } from 'lucide-react';
import type { VideoItem } from '@/lib/types';

interface Props {
  videos: VideoItem[];
  location: string;
}

export default function VideoResults({ videos, location }: Props) {
  if (!videos.length) return null;

  return (
    <div className="glass p-5">
      <h3 className="text-slate-300 text-sm font-medium mb-4 uppercase tracking-wider">
        Videos about {location}
      </h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {videos.map((v) => (
          <a
            key={v.id.videoId}
            href={`https://www.youtube.com/watch?v=${v.id.videoId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-dark flex gap-3 p-3 hover:bg-white/10 transition rounded-xl group"
            aria-label={`Watch: ${v.snippet.title}`}
          >
            <div className="relative flex-shrink-0 w-24 h-16 rounded-lg overflow-hidden">
              <Image
                src={v.snippet.thumbnails.medium.url}
                alt={v.snippet.title}
                fill
                className="object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-medium line-clamp-2 group-hover:text-blue-300 transition">
                {v.snippet.title}
              </p>
              <p className="text-slate-400 text-xs mt-1">{v.snippet.channelTitle}</p>
            </div>
            <ExternalLink className="w-3 h-3 text-slate-500 flex-shrink-0 mt-1" />
          </a>
        ))}
      </div>
    </div>
  );
}
