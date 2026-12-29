import { daysLeftText, daysStrip } from "@/lib/order-rules";
import { longDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface DaysStripInterface {
  orderedOn: string;
  dueOn: string;
  today: string;
}

/** One block per day from order date to due date, filled as days pass. Days left are written out too. */
export default function DaysStrip({ orderedOn, dueOn, today }: DaysStripInterface) {
  // variables
  const strip = daysStrip(orderedOn, dueOn, today);

  return (
    <div>
      <p className={cn("mt-8 mb-3.5 font-display text-[20px] font-bold", strip.late && "text-late")}>{daysLeftText(dueOn, today)}</p>
      {strip.continuous ? (
        <div aria-hidden="true" className="h-3.5 overflow-hidden rounded-[5px] bg-line">
          <div className={cn("h-full", strip.late ? "bg-late" : "bg-brand-text")} style={{ width: `${(strip.filled / strip.blocks) * 100}%` }} />
        </div>
      ) : (
        <div aria-hidden="true" className="grid gap-[5px]" style={{ gridTemplateColumns: `repeat(${strip.blocks}, 1fr)` }}>
          {Array.from({ length: strip.blocks }, (_, index) => (
            <span key={index} className={cn("h-3.5 rounded-[5px]", index < strip.filled ? (strip.late ? "bg-late" : "bg-brand-text") : "bg-line")} />
          ))}
        </div>
      )}
      <div className="mt-2.5 flex justify-between text-sm text-ink-soft">
        <span>Ordered {longDate(orderedOn)}</span>
        <span>Due {longDate(dueOn)}</span>
      </div>
    </div>
  );
}
