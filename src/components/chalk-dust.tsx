/** A few faint chalk smudges for the brand band, like a board that's been wiped. Decorative only. */
export default function ChalkDust() {
  return (
    <svg viewBox="0 0 390 260" preserveAspectRatio="xMaxYMin slice" aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full">
      <g fill="none" stroke="#FFFFFF" strokeLinecap="round" opacity=".06">
        <path d="M250 30c40-14 90-12 130 4" strokeWidth="26" />
        <path d="M280 92c30-8 62-6 96 6" strokeWidth="14" />
        <path d="M-10 210c60-18 120-16 170 2" strokeWidth="18" />
      </g>
      <g fill="var(--chalk)" opacity=".18">
        <circle cx="352" cy="62" r="1.6" />
        <circle cx="331" cy="118" r="1.2" />
        <circle cx="368" cy="140" r="1" />
        <circle cx="300" cy="48" r="1" />
      </g>
    </svg>
  );
}
