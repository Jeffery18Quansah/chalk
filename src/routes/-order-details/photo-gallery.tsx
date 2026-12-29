import { useRef, useState } from "react";

import { cn } from "@/lib/utils";

interface PhotoGalleryInterface {
  paths: string[];
  urls: Record<string, string> | undefined;
  title: string;
}

/** An order's photos side by side: swipe between them, with dots showing which one is in view. */
export default function PhotoGallery({ paths, urls, title }: PhotoGalleryInterface) {
  // state
  const [current, setCurrent] = useState(0);

  // hooks
  const stripRef = useRef<HTMLDivElement>(null);

  // functions
  const onScroll = (event: React.UIEvent<HTMLDivElement>) => {
    const strip = event.currentTarget;
    setCurrent(Math.round(strip.scrollLeft / strip.clientWidth));
  };

  const goTo = (index: number) => {
    const strip = stripRef.current;
    strip?.scrollTo({ left: index * strip.clientWidth, behavior: "smooth" });
  };

  return (
    <div>
      <div
        ref={stripRef}
        role="region"
        aria-label={`Photos of ${title}, ${paths.length} in all. Swipe to see more.`}
        tabIndex={0}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory overflow-x-auto rounded-sheet [scrollbar-width:none] focus-visible:-outline-offset-2 [&::-webkit-scrollbar]:hidden"
      >
        {paths.map((path, index) => (
          <div key={path} className="h-[260px] w-full shrink-0 snap-center bg-brand-soft">
            {urls?.[path] ? (
              <img src={urls[path]} alt={`Photo ${index + 1} of ${title}`} className="size-full object-cover" loading={index === 0 ? "eager" : "lazy"} />
            ) : (
              <span aria-hidden="true" className="block size-full animate-pulse" />
            )}
          </div>
        ))}
      </div>

      <div className="mt-3.5 flex items-center justify-center gap-1">
        {paths.map((path, index) => (
          <button
            key={path}
            type="button"
            aria-label={`Show photo ${index + 1}`}
            aria-current={index === current}
            onClick={() => goTo(index)}
            className="grid size-7 place-items-center"
          >
            <span className={cn("h-2 rounded-full transition-all duration-200", index === current ? "w-5 bg-brand-text" : "w-2 bg-line")} />
          </button>
        ))}
      </div>
    </div>
  );
}
