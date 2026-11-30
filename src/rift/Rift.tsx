import { createContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cx } from "../parts";
import { measure } from "../theme/tokens";
import { RiftMap } from "./RiftMap";
import "./Rift.css";

/** Whether the Rift a tile stands on is a phone's (narrower than `measure.riftPhone`). */
export const PhoneRift = createContext(false);

/** The Rift: the square map, as big as the first screen allows, with the starters' tiles stood on it. */
export function Rift({ children }: { children: ReactNode }) {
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
    <div ref={ref} className={cx("rift", phone && "rift--phone")}>
      <RiftMap />
      <PhoneRift.Provider value={phone}>{children}</PhoneRift.Provider>
    </div>
  );
}
