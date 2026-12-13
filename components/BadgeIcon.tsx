/**
 * The team badge: shield + fist + recycling arrows.
 * Pure inline SVG so it costs no extra request and scales cleanly.
 */
export default function BadgeIcon({
  size = 28,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="tk-badge" x1="8" y1="4" x2="40" y2="44">
          <stop offset="0" stopColor="#E8590C" />
          <stop offset="1" stopColor="#FFC107" />
        </linearGradient>
      </defs>
      <path
        d="M24 3.5 41 9v13.2c0 10.4-6.9 18.9-17 22.3-10.1-3.4-17-11.9-17-22.3V9l17-5.5Z"
        fill="url(#tk-badge)"
      />
      <path
        d="M24 6.6 38.2 11v11.2c0 8.7-5.7 15.9-14.2 18.9C15.5 38.1 9.8 30.9 9.8 22.2V11L24 6.6Z"
        fill="#121212"
        fillOpacity="0.9"
      />
      {/* recycling arrows */}
      <g stroke="#FFC107" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M18.4 14.6l2.6-4.2 2.6 4.2" fill="none" />
        <path d="M17 18.2l2.7-3.3M13.6 22.8h5.2" fill="none" />
        <path d="M29.6 14.6l2.6 4.4h-5.2" fill="none" />
      </g>
      {/* fist */}
      <g fill="#FAF7F2">
        <rect x="17.6" y="24.6" width="12.8" height="8.4" rx="2.4" />
        <rect x="19.2" y="21.8" width="3.1" height="4.2" rx="1.5" />
        <rect x="22.9" y="21.2" width="3.1" height="4.8" rx="1.5" />
        <rect x="26.6" y="21.8" width="3.1" height="4.2" rx="1.5" />
      </g>
      <path d="M17.6 29h12.8" stroke="#2E9E5B" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
