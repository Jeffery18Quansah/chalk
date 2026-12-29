import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import gsap from "gsap";

import type { BoardDay } from "@/lib/order-rules";
import TallyMarks from "@/components/tally-marks";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, DrawSVGPlugin);

interface WeekBoardInterface {
  days: BoardDay[];
  selectedDate: string | undefined;
  onSelect: (date: string) => void;
}

/** The next seven days on a darker board, each with its count and chalk tally marks. */
export default function WeekBoard({ days, selectedDate, onSelect }: WeekBoardInterface) {
  // hooks
  const scope = useRef<HTMLDivElement>(null);

  // effect
  useGSAP(
    () => {
      // Each stroke is drawn in, like chalk on a board.
      gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-stroke]", { drawSVG: 0, duration: 0.25, stagger: 0.025, ease: "power1.out" });
      });
    },
    { scope, dependencies: [days.map((day) => `${day.count}-${day.rush}`).join()] },
  );

  return (
    <div ref={scope} role="group" aria-label="Orders due in the next 7 days" className="-mx-1.5 mt-5 grid grid-cols-7 rounded-[18px] bg-brand-deep p-1 text-white">
      {days.map((day, index) => (
        <button
          key={day.date}
          type="button"
          aria-pressed={selectedDate === day.date}
          aria-label={`${day.label}: ${day.count} due${day.rush > 0 ? `, ${day.rush} rush` : ""}`}
          onClick={() => onSelect(day.date)}
          className={cn(
            "grid min-h-[90px] content-start justify-items-center gap-0.5 rounded-[14px] py-[9px]",
            index === 0 && "bg-brand",
            selectedDate === day.date && "inset-ring-2 inset-ring-chalk",
          )}
        >
          <span className="text-xs font-semibold text-[#EBD8E6]">{day.label}</span>
          <b className="font-display text-[21px] leading-tight tabular-nums">{day.count}</b>
          <TallyMarks count={day.count} rush={day.rush} />
        </button>
      ))}
    </div>
  );
}
