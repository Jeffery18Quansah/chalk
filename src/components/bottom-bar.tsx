import { GearIcon, ListBulletsIcon, PlusIcon, SunIcon, type Icon } from "@phosphor-icons/react";
import { Link } from "@tanstack/react-router";

import { haptic } from "@/lib/haptics";
import { paths } from "@/paths";

interface TabInterface {
  to: string;
  label: string;
  icon: Icon;
}

const tabs: TabInterface[] = [
  { to: paths.today, label: "Today", icon: SunIcon },
  { to: paths.orders.list, label: "Orders", icon: ListBulletsIcon },
  { to: paths.settings, label: "Settings", icon: GearIcon },
];

export default function BottomBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page pb-[max(env(safe-area-inset-bottom),12px)]"
    >
      <div className="mx-auto grid h-[84px] max-w-md grid-cols-[1fr_1fr_1fr_auto] items-center gap-2 pr-5 pl-2">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            // Orders keeps its filter in the address (?show=…), so match the path only.
            activeOptions={{ exact: true, includeSearch: false }}
            onClick={() => haptic()}
            className="grid min-h-14 content-center justify-items-center gap-1.5 text-xs font-semibold text-ink-faint transition-transform duration-150 active:scale-90 data-[status=active]:text-brand-text"
          >
            {({ isActive }) => (
              <>
                <tab.icon size={24} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
                {tab.label}
              </>
            )}
          </Link>
        ))}

        <Link
          to={paths.orders.add}
          aria-label="Add order"
          onClick={() => haptic()}
          className="flex h-[52px] items-center gap-2 rounded-full bg-action pr-6 pl-[18px] text-base font-semibold text-action-ink shadow-[0_6px_20px_rgb(91_33_80/0.28)] transition-transform duration-150 active:scale-95 active:bg-brand-deep active:text-white"
        >
          <PlusIcon size={22} weight="bold" aria-hidden="true" />
          Add
        </Link>
      </div>
    </nav>
  );
}
