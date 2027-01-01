import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { CoverMedia } from './UiPrimitives';

export function ImageCarousel({
  images,
  alt,
  heightClass = 'h-44',
  onImageClick,
}: {
  images: string[];
  alt: string;
  heightClass?: string;
  onImageClick?: (index: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (images.length <= 1 || paused) return;
    const t = window.setInterval(() => setIdx((i) => (i + 1) % images.length), 2800);
    return () => window.clearInterval(t);
  }, [images.length, paused]);

  if (!images.length) {
    return (
      <div className={`relative w-full ${heightClass} overflow-hidden`}>
        <CoverMedia src={null} alt={alt} fallbackTitle={alt} variant="teal" />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${heightClass} overflow-hidden group cursor-pointer bg-emerald-950/30`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onClick={() => onImageClick?.(idx)}
    >
      {images.map((url, i) => (
        <img
          key={`${url}-${i}`}
          src={url}
          alt={`${alt} ${i + 1}`}
          loading={i === 0 ? 'eager' : 'lazy'}
          decoding="async"
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            i === idx ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      ))}
      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label="Previous photo"
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i - 1 + images.length) % images.length); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition hover:bg-black/80"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next photo"
            onClick={(e) => { e.stopPropagation(); setIdx((i) => (i + 1) % images.length); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/55 text-white grid place-items-center opacity-0 group-hover:opacity-100 transition hover:bg-black/80"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <span className="absolute top-2.5 right-2.5 rounded-full bg-black/60 text-white text-[11px] font-bold px-2 py-0.5 backdrop-blur-sm">
            {idx + 1} / {images.length}
          </span>
          <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.slice(0, 8).map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Photo ${i + 1}`}
                onClick={(e) => { e.stopPropagation(); setIdx(i); }}
                className={`h-1.5 rounded-full transition-all ${
                  i === idx ? 'w-4 bg-white' : 'w-1.5 bg-white/55'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
