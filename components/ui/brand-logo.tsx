import { useId } from "react";

const r2 = (n: number) => Math.round(n * 100) / 100;

function star(cx: number, cy: number, r: number, pinch: number): string {
  const k = pinch / Math.SQRT2;
  return `M${r2(cx)} ${r2(cy - r)}Q${r2(cx + k)} ${r2(cy - k)} ${r2(cx + r)} ${r2(cy)}Q${r2(cx + k)} ${r2(cy + k)} ${r2(cx)} ${r2(cy + r)}Q${r2(cx - k)} ${r2(cy + k)} ${r2(cx - r)} ${r2(cy)}Q${r2(cx - k)} ${r2(cy - k)} ${r2(cx)} ${r2(cy - r)}Z`;
}

const at = (deg: number, d: number) => ({
  x: r2(50 + Math.cos((deg * Math.PI) / 180) * d),
  y: r2(50 + Math.sin((deg * Math.PI) / 180) * d),
});
const RING = 31.5;
const planet = at(-45, RING);
const small = at(135, 20);
const from = at(-28, RING);
const to = at(-62, RING);

/** The AstraVvya logo, with the shapes of the app's BrandLogoPainter. */
export function BrandLogo({ size = 96 }: { size?: number }) {
  // Unique, because a gradient inside a hidden copy of the logo won't draw.
  const id = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="AstraVvya logo"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#DC5A1E" />
          <stop offset="1" stopColor="#9A3412" />
        </linearGradient>
      </defs>
      <rect width="100" height="100" rx="22.5" fill={`url(#${id})`} />
      <path
        d={`M${from.x} ${from.y}A${RING} ${RING} 0 1 1 ${to.x} ${to.y}`}
        fill="none"
        stroke="#fff"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <circle cx={planet.x} cy={planet.y} r="4.8" fill="#fff" />
      <path d={star(50, 50, 21.5, 3)} fill="#fff" />
      <path d={star(small.x, small.y, 5.8, 0.8)} fill="#fff" />
    </svg>
  );
}
