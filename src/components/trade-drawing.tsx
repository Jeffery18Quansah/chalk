import { useId } from "react";

import type { TradeId } from "@/lib/trades";

// Trade drawings from chalk/preview. Only First open and "What do you make?" may show them.

interface TradeDrawingInterface {
  tradeId: Exclude<TradeId, "other">;
  className?: string;
}

export function TradeDrawing({ tradeId, className }: TradeDrawingInterface) {
  // hooks
  const patternId = useId();

  return (
    <svg viewBox="0 0 100 104" className={className} aria-hidden="true">
      {tradeId === "clothes" && (
        <>
          <defs>
            <pattern id={patternId} width="14" height="14" patternUnits="userSpaceOnUse">
              <circle cx="7" cy="7" r="4.4" fill="#FFD23F" />
              <circle cx="7" cy="7" r="2" fill="#7B1E3A" />
            </pattern>
          </defs>
          <path d="M34 8 12 20 2 50l17 7 4-10v53h54V47l4 10 17-7-10-30L66 8 50 20Z" fill="#7B1E3A" />
          <path d="M34 8 12 20 2 50l17 7 4-10v53h54V47l4 10 17-7-10-30L66 8 50 20Z" fill={`url(#${patternId})`} />
          <path d="m34 8 16 12L66 8l5 11-13 11-8-10-8 10-13-11Z" fill="#7B1E3A" />
          <path d="M50 21v79M23 47V34M77 47V34" stroke="#1E141C" strokeOpacity=".28" strokeWidth="1.6" fill="none" />
          <g fill="#1E141C" fillOpacity=".55">
            <circle cx="54" cy="42" r="1.8" />
            <circle cx="54" cy="58" r="1.8" />
            <circle cx="54" cy="74" r="1.8" />
          </g>
        </>
      )}

      {tradeId === "cakes" && (
        <>
          <path d="M50 8v12" stroke="#FFD23F" strokeWidth="5" strokeLinecap="round" />
          <rect x="28" y="22" width="44" height="34" rx="7" fill="#FFF6E3" />
          <path d="M28 31v-2a7 7 0 0 1 7-7h30a7 7 0 0 1 7 7v5c0 7-9 7-9 0 0 9-10 9-10 1 0 6-9 6-9 0 0 7-8 7-8-1 0 5-8 5-8-3Z" fill="#F48FA8" />
          <rect x="13" y="54" width="74" height="38" rx="8" fill="#FFF6E3" />
          <path d="M13 64v-2a8 8 0 0 1 8-8h58a8 8 0 0 1 8 8v4c0 8-11 8-11 0 0 10-12 10-12 1 0 7-11 7-11 0 0 9-12 9-12 0 0 7-11 7-11-1 0 8-17 7-17-2Z" fill="#F48FA8" />
          <path d="M5 95h90" stroke="#1E141C" strokeOpacity=".45" strokeWidth="5" strokeLinecap="round" />
        </>
      )}

      {tradeId === "food" && (
        <>
          <path d="M38 6c-5 6 5 9 0 15M50 4c-5 6 5 9 0 15M62 6c-5 6 5 9 0 15" stroke="#FFB3C6" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M16 54c0-17 15-27 34-27s34 10 34 27Z" fill="#E8672B" />
          <g fill="#FFD23F">
            <circle cx="33" cy="44" r="3" />
            <circle cx="52" cy="37" r="3" />
            <circle cx="66" cy="47" r="3" />
          </g>
          <g fill="#4C9A2A">
            <circle cx="43" cy="49" r="2.6" />
            <circle cx="60" cy="41" r="2.6" />
          </g>
          <path d="M6 52h88c0 25-19 42-44 42S6 77 6 52Z" fill="#7B1E3A" />
          <path d="M13 66h74" stroke="#FFD23F" strokeWidth="5" />
          <rect x="33" y="91" width="34" height="9" rx="4.5" fill="#3A2118" />
        </>
      )}

      {tradeId === "shoes" && (
        <>
          <path d="M8 34c8 6 20 6 28-1l22 21c8 7 34 5 36 22v6H8Z" fill="#A35A2C" />
          <path d="M8 80h86v5a5 5 0 0 1-5 5H36l-4-3v3H13a5 5 0 0 1-5-5Z" fill="#3A2118" />
          <path d="M41 50l8-7M49 57l8-7" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </>
      )}

      {tradeId === "furniture" && (
        <>
          <path d="M27 60l-5 38M73 60l5 38M33 74h34" stroke="#8A5230" strokeWidth="7" strokeLinecap="round" />
          <rect x="24" y="6" width="52" height="46" rx="13" fill="#2F7F86" />
          <rect x="17" y="50" width="66" height="19" rx="9" fill="#2F7F86" />
          <path d="M27 52h46" stroke="#1E141C" strokeOpacity=".25" strokeWidth="3" />
        </>
      )}
    </svg>
  );
}

const shelfItems = [
  { tradeId: "cakes", x: 12, day: "Sun", rush: false },
  { tradeId: "clothes", x: 120, day: "Thu", rush: true },
  { tradeId: "furniture", x: 226, day: "Mon", rush: false },
] as const;

/** First open: several trades on one shelf, each with its due day. Rush is yellow. */
export function WelcomeShelf() {
  return (
    <svg viewBox="0 0 335 196" className="block w-full" aria-hidden="true">
      <path d="M4 140h327" stroke="#FFB3C6" strokeWidth="7" strokeLinecap="round" />
      {shelfItems.map((item) => (
        <g key={item.tradeId} data-shelf-item>
          <svg x={item.x} y="34" width="98" height="102" viewBox="0 0 100 104">
            <TradeDrawing tradeId={item.tradeId} />
          </svg>
          <g transform={`translate(${item.x + 49} 158)`}>
            <rect x="-30" width="60" height="30" rx="15" fill={item.rush ? "#FFD23F" : "#FFFFFF"} />
            <text y="20" fill="#1E141C" textAnchor="middle" fontFamily="Figtree Variable" fontWeight="700" fontSize="14">
              {item.day}
            </text>
          </g>
        </g>
      ))}
    </svg>
  );
}
