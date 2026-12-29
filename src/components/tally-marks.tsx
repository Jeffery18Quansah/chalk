interface TallyMarksInterface {
  count: number;
  rush: number;
}

const rushColour = "#FFD23F";
const chalkColour = "#FFFFFF";

/**
 * Chalk tally marks, the way people count on a blackboard: one stroke per order,
 * the fifth crosses the first four. Past five the bundle stays and the number tells the rest.
 * Rush orders are yellow and come first.
 */
export default function TallyMarks({ count, rush }: TallyMarksInterface) {
  const upright = Math.min(count, 4);
  const xs = Array.from({ length: upright }, (_, index) => 18 - (upright - 1) * 3.5 + index * 7);

  return (
    <svg viewBox="0 0 34 22" fill="none" strokeWidth="3" strokeLinecap="round" aria-hidden="true" className="mt-[3px] h-[22px] w-[34px]">
      {xs.map((x, index) => (
        <path key={index} data-stroke d={`M${x} 3l-1.5 16`} stroke={index < rush ? rushColour : chalkColour} />
      ))}
      {count >= 5 && <path data-stroke d="M3 15L31 6" stroke={rush >= 5 ? rushColour : chalkColour} />}
    </svg>
  );
}
