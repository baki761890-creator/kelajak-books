import { useState } from 'react';

interface BookCoverProps {
  coverImage?: string;
  title: string;
  author?: string;
  categoryLabel?: string;
  className?: string;
}

const DEFAULT_COVER = '/src/assets/images/cover_uzbek_prose_1796119773488.jpg';

export function BookCover({
  coverImage,
  title,
  author,
  categoryLabel = 'Ziyouz kutubxonasi',
  className = '',
}: BookCoverProps) {
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  const src = coverImage || DEFAULT_COVER;
  const showFallback = hasError;

  return (
    <div
      className={`relative overflow-hidden aspect-[3/4] w-full bg-[var(--bg-cover-frame)] ${className}`}
    >
      {showFallback ? (
        <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#1E3A8A] via-[#1B337A] to-[#132356] p-5 text-[#FBF9F5]">
          <div className="border-b border-white/20 pb-2">
            <span className="text-[10px] font-medium tracking-widest uppercase opacity-85 line-clamp-1">
              {categoryLabel}
            </span>
          </div>
          <p className="my-auto font-serif text-base sm:text-lg font-semibold leading-snug line-clamp-4">
            {title}
          </p>
          <div className="border-t border-white/20 pt-2">
            <p className="text-xs opacity-85 truncate">{author || 'Ziyouz.com'}</p>
          </div>
        </div>
      ) : (
        <>
          {!isLoaded && (
            <div className="absolute inset-0 animate-pulse bg-[var(--bg-skeleton)]" />
          )}
          <img
            src={src}
            alt={`${title} muqovasi`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
              isLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />

          {/* Measured contrast scrim for crisp book title & author typography */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/35" />

          {/* Subtle spine highlight */}
          <div className="pointer-events-none absolute inset-y-0 left-0 w-2.5 bg-gradient-to-r from-black/35 to-transparent" />

          {/* Editorial typography layer on cover */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-4 pl-5 text-[#FBF9F5]">
            <p className="text-[10px] font-medium tracking-widest uppercase text-white/85 truncate drop-shadow-sm">
              {categoryLabel}
            </p>

            <div className="space-y-1">
              <p className="font-serif text-sm sm:text-base font-semibold leading-snug text-white line-clamp-3 drop-shadow">
                {title}
              </p>
              {author && (
                <p className="text-xs text-white/85 truncate drop-shadow-sm">
                  {author}
                </p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
