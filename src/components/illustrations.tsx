import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useRef, type ReactNode } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);

// Small chalkboard drawings for empty, error and setup states. They never show a trade
// (DESIGN.md: trade drawings only on First open and "What do you make?"), and never use
// yellow, which means rush. Chalk strokes (data-chalk) are drawn in when they appear.

const chalk = "#FFFFFF";
const chalkAccent = "var(--chalk)"; // follows the theme (src/index.css)

interface IllustrationInterface {
  children: ReactNode;
  className?: string;
}

/** The board, its ledge and a stick of chalk. What's drawn on it is passed in. */
function Board({ children, className }: IllustrationInterface) {
  // hooks
  const ref = useRef<SVGSVGElement>(null);

  // effect
  useGSAP(
    () => {
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-chalk]", { drawSVG: 0, duration: 0.45, stagger: 0.12, ease: "power1.inOut", delay: 0.1 });
      });
    },
    { scope: ref },
  );

  return (
    <svg ref={ref} viewBox="0 0 160 124" aria-hidden="true" className={cn("mx-auto block h-auto w-40", className)}>
      <ellipse cx="80" cy="114" rx="62" ry="6" fill="var(--surface)" />
      <rect x="18" y="10" width="124" height="84" rx="12" fill="var(--brand)" />
      <rect x="24" y="16" width="112" height="72" rx="8" fill="var(--brand-deep)" opacity=".35" />
      <rect x="14" y="94" width="132" height="7" rx="3.5" fill="var(--brand-deep)" />
      <rect x="104" y="89" width="20" height="6" rx="3" fill={chalk} transform="rotate(-6 114 92)" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">{children}</g>
    </svg>
  );
}

/** No orders yet: a chalk plus, waiting for the first one. */
export function NoOrdersIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <path data-chalk d="M80 34v32M64 50h32" stroke={chalk} strokeWidth="5" />
      <path data-chalk d="M44 74c10-4 22-4 32 0" stroke={chalkAccent} strokeWidth="3" opacity=".9" />
    </Board>
  );
}

/** Nothing due soon: a short list, every line ticked. */
export function AllClearIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      {[32, 50, 68].map((y) => (
        <g key={y}>
          <path data-chalk d={`M40 ${y}l5 5 9-10`} stroke={chalkAccent} strokeWidth="4" />
          <path data-chalk d={`M64 ${y}h56`} stroke={chalk} strokeWidth="3.5" opacity=".85" />
        </g>
      ))}
    </Board>
  );
}

/** A search with no results: a chalk magnifier over an empty board. */
export function NoMatchIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <circle data-chalk cx="74" cy="46" r="17" stroke={chalk} strokeWidth="4.5" />
      <path data-chalk d="M87 59l15 15" stroke={chalk} strokeWidth="5" />
      <path data-chalk d="M68 46h12" stroke={chalkAccent} strokeWidth="3.5" />
    </Board>
  );
}

/** Nothing waiting to be handed over: an empty bag with handles. */
export function HandOverIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <path data-chalk d="M56 40h48l-5 36H61z" stroke={chalk} strokeWidth="4" />
      <path data-chalk d="M68 40v-5a12 12 0 0 1 24 0v5" stroke={chalkAccent} strokeWidth="4" />
    </Board>
  );
}

/** Nothing delivered yet: one big tick, like the logo. */
export function DeliveredIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <circle data-chalk cx="80" cy="51" r="25" stroke={chalk} strokeWidth="3.5" opacity=".7" />
      <path data-chalk d="M68 52l9 9 17-19" stroke={chalkAccent} strokeWidth="5.5" />
    </Board>
  );
}

/** No connection: a cloud with a chalk line through it. */
export function OfflineIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <path data-chalk d="M58 66h44a12 12 0 0 0 0-24 18 18 0 0 0-34-4 13 13 0 0 0-10 28z" stroke={chalk} strokeWidth="4" />
      <path data-chalk d="M52 30l58 44" stroke={chalkAccent} strokeWidth="4.5" />
    </Board>
  );
}

/** Notifications: a bell, ringing. */
export function BellIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <path data-chalk d="M66 62V48a14 14 0 0 1 28 0v14l5 6H61z" stroke={chalk} strokeWidth="4" />
      <path data-chalk d="M76 73a5 5 0 0 0 8 0" stroke={chalk} strokeWidth="4" />
      <path data-chalk d="M50 40c-3 5-3 12 0 17M110 40c3 5 3 12 0 17" stroke={chalkAccent} strokeWidth="3.5" />
    </Board>
  );
}

/** Something that isn't there: a chalk question mark. */
export function LostIllustration({ className }: { className?: string }) {
  return (
    <Board className={className}>
      <path data-chalk d="M68 40a12 12 0 1 1 18 10c-4 3-6 5-6 10" stroke={chalk} strokeWidth="5" />
      <path data-chalk d="M80 70v1" stroke={chalkAccent} strokeWidth="6" />
    </Board>
  );
}
