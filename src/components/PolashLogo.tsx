interface PolashEmblemProps {
  size?: number;
  className?: string;
}

/** Warm six-petal Polash flower emblem. */
export function PolashEmblem({ size = 32, className = '' }: PolashEmblemProps) {
  const petals = [0, 60, 120, 180, 240, 300];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={className}
      role="img"
      aria-label="Polash"
    >
      <defs>
        <linearGradient id="polash-emblem-gradient" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#f0653e" />
          <stop offset="55%" stopColor="#dd5327" />
          <stop offset="100%" stopColor="#e8923a" />
        </linearGradient>
      </defs>
      <g fill="url(#polash-emblem-gradient)">
        {petals.map((angle) => (
          <ellipse
            key={angle}
            cx="24"
            cy="11.5"
            rx="6"
            ry="10"
            opacity="0.92"
            transform={`rotate(${angle} 24 24)`}
          />
        ))}
      </g>
      <circle cx="24" cy="24" r="6.4" fill="#fff8ef" />
      <circle cx="24" cy="24" r="3.2" fill="#e8923a" />
    </svg>
  );
}

interface PolashLogoProps {
  size?: number;
  className?: string;
}

/** Compact emblem used standalone (next to wordmarks in the UI). */
export function PolashLogo({ size = 28, className = '' }: PolashLogoProps) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center ${className}`} aria-hidden="true">
      <PolashEmblem size={size} />
    </span>
  );
}
