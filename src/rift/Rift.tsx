import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../parts";
import { measure } from "../theme/tokens";
import { RiftMap } from "./RiftMap";
import "./Rift.css";

/** Whether the Rift a tile stands on is a phone's (narrower than `measure.riftPhone`). */
export const PhoneRift = createContext(false);

/** The Rift: the square map, as big as the first screen allows, with the starters' tiles stood on it. */
export function Rift({
  fillNarrow,
  children,
}: {
  /** As wide as its column, never held to the screen's height, on a window narrower than the top bar: at 200% zoom on a desk a Rift held to the screen's height crowds its tiles onto each other (Pick Team). */
  fillNarrow?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const rift = ref.current;
    if (!rift || typeof ResizeObserver === "undefined") return;
    const watch = new ResizeObserver(([entry]) => entry && setPhone(entry.contentRect.width < measure.riftPhone));
    watch.observe(rift);
    return () => watch.disconnect();
  }, []);
  return (
    <div ref={ref} className={cx("rift", phone && "rift--phone", fillNarrow && "rift--fill-narrow")}>
      <RiftMap />
      <PhoneRift.Provider value={phone}>{children}</PhoneRift.Provider>
    </div>
  );
}
