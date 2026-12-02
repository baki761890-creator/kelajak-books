interface KelajakLogoProps {
  className?: string;
  inverted?: boolean;
}

/**
 * Kelajak Books brand lockup featuring the "Kelajak Markazi" geometric emblem
 * (architectural open-book portal + rising center beacon) integrated alongside "Kelajak Books".
 */
export function KelajakLogo({ className = '', inverted = false }: KelajakLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 ${className}`}>
      <svg
        width="30"
        height="30"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="1.5"
          y="1.5"
          width="33"
          height="33"
          rx="8"
          className="fill-[#1E3A8A]"
        />
        {/* Architectural arch / Kelajak Markazi portal */}
        <path
          d="M9 24.5V16.5C9 11.5294 13.0294 7.5 18 7.5C22.9706 7.5 27 11.5294 27 16.5V24.5"
          stroke="#FBF9F5"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        {/* Open book pages forming the center horizon */}
        <path
          d="M10.5 25.5C13 23.8 15.5 23.8 18 25.5C20.5 23.8 23 23.8 25.5 25.5"
          stroke="#FBF9F5"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Kelajak Markazi central beacon star */}
        <path
          d="M18 11.5L19.35 15.15L23 16.5L19.35 17.85L18 21.5L16.65 17.85L13 16.5L16.65 15.15L18 11.5Z"
          fill="#F59E0B"
        />
      </svg>
      <span
        className={`font-serif text-xl font-semibold tracking-tight ${
          inverted ? 'text-stone-100' : 'text-[var(--text-primary)]'
        }`}
      >
        Kelajak{' '}
        <span
          className={`font-normal ${
            inverted ? 'text-blue-300' : 'text-[var(--accent-link)]'
          }`}
        >
          Books
        </span>
      </span>
    </span>
  );
}
