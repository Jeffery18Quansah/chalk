/** Loading placeholders in the shape of real order cards. */
export default function OrderCardSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="mb-2.5 flex items-center gap-3 rounded-card bg-surface py-2.5 pr-3 pl-2.5">
          <span className="h-[68px] w-[60px] animate-pulse rounded-[13px] bg-line" />
          <span className="flex-1">
            <span className="block h-4 w-2/3 animate-pulse rounded-full bg-line" />
            <span className="mt-2 block h-3.5 w-1/3 animate-pulse rounded-full bg-line" />
          </span>
          <span className="h-11 w-[72px] animate-pulse rounded-full bg-line" />
        </div>
      ))}
    </div>
  );
}
