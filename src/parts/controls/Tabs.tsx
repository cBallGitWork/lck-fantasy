import type { ReactNode } from "react";
import { cx } from "../util/cx";
import "./Tabs.css";

const tabId = (id: string) => `${id}-tab`;
const panelId = (id: string) => `${id}-panel`;

/**
 * A page's or a card's sections: words in a row, the chosen one with a 2px underline. A tab list
 * whose tabs each control the one `TabPanel` given the same `id`; the keyboard reaches each with Tab.
 */
export function Tabs<T extends string>({
  id,
  tabs,
  nameOf = (tab) => tab,
  chosen,
  onChoose,
  label,
  closePhone,
  display,
  band,
}: {
  /** Shared with this switch's `TabPanel`, such as from `useId()`. */
  id: string;
  /** Each tab by its id: what `chosen` and `onChoose` hold, and any address keeps. */
  tabs: readonly T[];
  /** The word a tab shows, and any mark after it (Settings' dot); left out where the tabs are names from data, each its own word. */
  nameOf?: (tab: T) => ReactNode;
  chosen: T;
  onChoose?: (tab: T) => void;
  label?: string;
  /** On the phone the tabs sit closer together, for a card's long row of them. */
  closePhone?: boolean;
  /** A page's own tabs in the new look: display capitals, the chosen one underlined in ink, as tall as their row (plate.md, Rules 17). */
  display?: boolean;
  /** A page's display tabs on a band, the chosen one underlined in the band's ink (plate.md, Parts). */
  band?: boolean;
}) {
  return (
    <div className={cx("tabs", closePhone && "tabs--close-phone", (display || band) && "tabs--display", band && "tabs--band")} role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab}
          type="button"
          role="tab"
          id={tab === chosen ? tabId(id) : undefined}
          className={cx("tabs__tab key-bare", tab === chosen && "tabs__tab--on")}
          aria-selected={tab === chosen}
          aria-controls={panelId(id)}
          onClick={() => onChoose?.(tab)}
        >
          {nameOf(tab)}
        </button>
      ))}
    </div>
  );
}

/** The chosen tab's section, named by that tab. */
export function TabPanel({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={className} role="tabpanel" id={panelId(id)} aria-labelledby={tabId(id)}>
      {children}
    </div>
  );
}
