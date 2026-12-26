import { useId, useState, type ReactNode } from "react";
import { usePhone } from "../util/usePhone";
import { Panel } from "./Panel";
import "./Band.css";

type Fold = { title: ReactNode; className?: string; children: ReactNode };

/** A `Panel` on a band that a phone shuts to the band alone (plate.md, Parts, A shut section): a tap opens it. At any other width it is always open. */
export function FoldPanel(section: Fold) {
  const phone = usePhone();
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  if (!phone) return <Panel band {...section} />;
  return <ShutPanel {...section} bodyId={bodyId} open={open} onToggle={() => setOpen(!open)} />;
}

/** The arrow of a band that opens, down while shut: its key's `aria-expanded` turns it. */
export const FoldArrow = () => (
  <svg className="fold__arrow" viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3 5.5l5 5 5-5" />
  </svg>
);

/** The phone's: its band is the key, which says whether the section is open. */
export function ShutPanel({ title, className, children, bodyId, open, onToggle }: Fold & { bodyId: string; open: boolean; onToggle: () => void }) {
  return (
    <Panel
      band
      className={className}
      title={
        <button type="button" className="fold__key key-bare" aria-expanded={open} aria-controls={bodyId} onClick={onToggle}>
          {title}
          <FoldArrow />
        </button>
      }
    >
      <div id={bodyId} hidden={!open}>
        {children}
      </div>
    </Panel>
  );
}
