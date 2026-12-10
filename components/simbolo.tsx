export function Simbolo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <rect width="48" height="48" rx="12" fill="var(--color-marca)" />
      <circle cx="24" cy="24" r="12" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="4.5" />
      <path d="M24 12a12 12 0 1 1-12 12" fill="none" stroke="#fff" strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="24" cy="24" r="3.2" fill="#fff" />
    </svg>
  );
}
