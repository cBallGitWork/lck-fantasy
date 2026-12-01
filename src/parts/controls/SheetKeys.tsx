import type { ReactNode } from "react";
import { BACK } from "../words";
import "./SheetKeys.css";

/** A sheet's foot: Back (or the sheet's own word for it), a text link (as in the Transfers confirm), then the sheet's main action. */
export function SheetKeys({ onBack, back = BACK, children }: { onBack: () => void; back?: string; children: ReactNode }) {
  return (
    <div className="sheet-keys">
      <button type="button" className="sheet-keys__back key-bare" onClick={onBack}>
        {back}
      </button>
      {children}
    </div>
  );
}
