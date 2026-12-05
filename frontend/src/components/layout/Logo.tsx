export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path d="M9.5 21.2c0 2 2 3 6.5 3s6.5-1 6.5-3.8c0-5.7-13-2-13-7.6 0-2 2-3 6.5-3s6.5 1 6.5 3" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
