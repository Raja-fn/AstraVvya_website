import Image from "next/image";
import type { ReactNode } from "react";

/** Same numbers every time, so the server and browser draw the same sky. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

function makeStars(count: number, seed: number) {
  const r = random(seed * 7919);
  return Array.from({ length: count }, () => ({
    x: r3(r() * 100),
    y: r3(r() * 100),
    radius: r3(0.6 + r() * 1.4),
    delay: r3(-r() * 6),
    gold: r() < 0.25,
  }));
}
const STARS = makeStars(46, 7);

/** Slowly twinkling stars. Put it behind header content. */
export function StarField() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full">
      {STARS.map((s, i) => (
        <circle
          key={i}
          cx={`${s.x}%`}
          cy={`${s.y}%`}
          r={s.radius}
          fill={s.gold ? "#e1c079" : "#fff"}
          className="animate-twinkle"
          style={{ animationDelay: `${s.delay}s` }}
        />
      ))}
    </svg>
  );
}

/** White mandala lines over a dark header. */
export function HeaderPattern({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/images/header_pattern.png"
      alt=""
      fill
      sizes="(min-width: 768px) 60vw, 100vw"
      loading="eager"
      fetchPriority="high"
      className={`pointer-events-none object-cover object-right-top ${className}`}
    />
  );
}

/** Night-sky gradient block with stars, the mandala and rounded bottom. */
export function BrandHeader({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={`relative overflow-hidden rounded-b-sheet bg-header-gradient text-white ${className}`}
    >
      <HeaderPattern className="opacity-35" />
      <StarField />
      <div className="relative">{children}</div>
    </header>
  );
}

const point = (angle: number, r: number) => ({
  x: r3(110 + Math.cos(angle) * r),
  y: r3(110 + Math.sin(angle) * r),
});

/** Gold rings with twelve house marks and a small planet. Decoration. */
export function OrbitRings({
  size = 220,
  opacity = 0.55,
  className = "",
}: {
  size?: number;
  opacity?: number;
  className?: string;
}) {
  const outer = 108;
  const inner = outer * 0.72;
  const core = outer * 0.38;
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 220 220"
      fill="none"
      stroke="#e1c079"
      className={`pointer-events-none ${className}`}
      style={{ opacity }}
    >
      <circle cx="110" cy="110" r={outer} />
      <circle cx="110" cy="110" r={inner} strokeOpacity="0.45" />
      <circle cx="110" cy="110" r={core} />
      <g className="origin-center animate-[spin_60s_linear_infinite]">
        {Array.from({ length: 12 }, (_, i) => {
          const a = (i * Math.PI) / 6;
          const from = point(a, inner);
          const to = point(a, outer);
          const mid = point(a, (outer + inner) / 2);
          return (
            <g key={i}>
              <line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                strokeOpacity="0.45"
              />
              <circle
                cx={mid.x}
                cy={mid.y}
                r={i % 2 ? 1.2 : 2}
                fill="#e1c079"
                stroke="none"
              />
            </g>
          );
        })}
      </g>
      <g className="origin-center animate-[spin_24s_linear_infinite_reverse]">
        <circle cx={110 + core} cy="110" r="7" fill="#e1c079" fillOpacity="0.18" stroke="none" />
        <circle cx={110 + core} cy="110" r="3.5" fill="#e1c079" stroke="none" />
      </g>
      <path
        d="M110 101l2.1 6.9 6.9 2.1-6.9 2.1-2.1 6.9-2.1-6.9-6.9-2.1 6.9-2.1z"
        fill="#e1c079"
        stroke="none"
      />
    </svg>
  );
}
