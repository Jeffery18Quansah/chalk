import logoSvg from "@/assets/chalk-horizontal-on-plum.svg?raw";

import { cn } from "@/lib/utils";

interface ChalkLogoInterface {
  className?: string;
}

// The logo's tick takes the theme's chalk colour, so each theme keeps its own pairing (plum and pink, teal and coral…).
// The SVG is our own file, drawn inline so CSS can colour it; an <img> can't be coloured.
const themedLogo = logoSvg.replace('stroke="#FFB3C6"', 'stroke="var(--chalk)"');

/** The white "Chalk" logo for coloured headers. */
export default function ChalkLogo({ className }: ChalkLogoInterface) {
  return <span className={cn("block [&>svg]:h-full [&>svg]:w-auto", className)} dangerouslySetInnerHTML={{ __html: themedLogo }} />;
}
