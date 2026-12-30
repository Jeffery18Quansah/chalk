import { GearIcon, ListBulletsIcon, SunIcon, type Icon } from "@phosphor-icons/react";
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

/** The three main screens. */
export default function BottomBar() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-page/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto grid h-16 max-w-md grid-cols-3">
        {tabs.map((tab) => (
          <Link
            key={tab.to}
            to={tab.to}
            // Orders keeps its filter in the address (?show=…), so match the path only.
            activeOptions={{ exact: true, includeSearch: false }}
            onClick={() => haptic()}
            className="flex h-full flex-col items-center justify-center gap-1 text-xs font-semibold text-ink-faint transition-transform duration-150 active:scale-90 data-[status=active]:text-brand-text"
          >
            {({ isActive }) => (
              <>
                <tab.icon size={23} weight={isActive ? "fill" : "regular"} aria-hidden="true" />
                {tab.label}
              </>
            )}
          </Link>
        ))}
      </div>
    </nav>
  );
}
