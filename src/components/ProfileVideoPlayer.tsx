import { useState } from 'react';
import { Play } from 'lucide-react';

interface Props {
  youtubeId?: string;
  posterUrl?: string;
  title?: string;
}

export default function ProfileVideoPlayer({
  youtubeId,
  posterUrl = '/assets/hero.jpeg',
  title = 'Video Profil SKB Tenggarong Seberang',
}: Props) {
  const [playing, setPlaying] = useState(false);

  if (!playing) {
    return (
      <button
        type="button"
        onClick={() => setPlaying(true)}
        aria-label={`Putar ${title}`}
        className="group relative aspect-video w-full overflow-hidden rounded-2xl border border-line-band bg-band-elevated text-left shadow-2xl cursor-pointer"
      >
        <img
          src={posterUrl}
          alt={title}
          loading="lazy"
          className="h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105 group-hover:opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-accent text-accent-ink shadow-xl transition-transform duration-300 group-hover:scale-110">
            <Play className="ml-1 h-8 w-8 fill-current" />
          </span>
          <p className="mt-4 font-heading text-lg font-bold text-white">{title}</p>
          <p className="mt-1 text-xs text-white/75">Klik untuk memutar dokumentasi profil lembaga</p>
        </div>
      </button>
    );
  }

  if (youtubeId) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-2xl border border-line-band bg-black shadow-2xl">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }

  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl border border-line-band bg-black shadow-2xl">
      <video className="h-full w-full object-cover" controls autoPlay playsInline>
        <source src="/assets/profile.mp4" type="video/mp4" />
        Browser Anda tidak mendukung pemutaran video HTML5.
      </video>
    </div>
  );
}
