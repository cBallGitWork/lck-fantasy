import type { ReactNode } from "react";

/**
 * A quiet key (plate.md, Rules 17; approved/leagues/, What binds 3): its words bold on the quiet tint between two thin
 * rules, never filled and never outlined. A league's header holds them: Copy link, then Admin, Leave or Done.
 */
export function QuietKey({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button type="button" className="leagues__quiet quiet-box key-bare" onClick={onClick}>
      {children}
    </button>
  );
}
