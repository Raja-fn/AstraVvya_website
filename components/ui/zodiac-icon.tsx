const M = '<path d="M3 5c2 0 2 2 2 3v10M5 8c0-4 5-4 5 0v10"/>';

const SHAPES = [
  '<path d="M12 21V9c0-5-7-7-8-2-.3 2 1 3 2 3M12 9c0-5 7-7 8-2 .3 2-1 3-2 3"/>',
  '<circle cx="12" cy="15" r="6"/><path d="M5 3c1 4 4 6 7 6s6-2 7-6"/>',
  '<path d="M5 3c4 3 10 3 14 0M5 21c4-3 10-3 14 0M9 5v14M15 5v14"/>',
  '<circle cx="7" cy="9" r="3"/><circle cx="17" cy="15" r="3"/><path d="M4 9c1-6 11-7 16-3M20 15c-1 6-11 7-16 3"/>',
  '<circle cx="7" cy="14" r="3"/><path d="M9.5 12C8 8 8 3 13 3s6 5 4 9-3 9 1 9c1.5 0 2-1 2-2"/>',
  `${M}<path d="M10 8c0-4 5-4 5 0v9c0 2 2 4 4 4M15 11c3-4 7 0 4 4-1 2-4 4-7 5"/>`,
  '<path d="M3 20h18M3 16h6c-3-2-4-5-2-8s8-3 10 0 1 6-2 8h6"/>',
  `${M}<path d="M10 8c0-4 5-4 5 0v8c0 3 3 3 6 3M18.5 16.5L21 19l-2.5 2.5"/>`,
  '<path d="M4 20L20 4M12 4h8v8M6 11l7 7"/>',
  '<path d="M3 5c3 0 4 3 4 6v6M7 11c0-5 6-7 6 0v5c0 3-2 5-4 5"/><circle cx="16" cy="15" r="3"/>',
  '<path d="M3 10l3-3 3 3 3-3 3 3 3-3 3 3M3 17l3-3 3 3 3-3 3 3 3-3 3 3"/>',
  '<path d="M6 3c4 5 4 13 0 18M18 3c-4 5-4 13 0 18M4 12h16"/>',
];

/** Line icon for a sign, 1 (Aries) to 12 (Pisces). Show the name next to it. */
export function ZodiacIcon({
  sign,
  size = 24,
  className = "",
}: {
  sign: number;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
      dangerouslySetInnerHTML={{ __html: SHAPES[sign - 1] ?? "" }}
    />
  );
}
