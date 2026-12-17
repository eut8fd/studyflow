export function Logo({ size = 32 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="logo">
      <rect width="32" height="32" rx="9" fill="var(--accent)" />
      <path d="M9 20.5c2.2 1.6 4.6 2.3 7.1 2.3 3.6 0 6-1.7 6-4.3 0-2.4-1.9-3.4-5.3-4.1-2.6-.5-3.6-1-3.6-2 0-1 1-1.7 2.7-1.7 1.6 0 3.1.5 4.5 1.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
