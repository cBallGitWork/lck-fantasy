import type { ReactNode } from "react";
import { cx } from "../util/cx";
import { BACK } from "../words";
import "./SheetKeys.css";

/** A sheet's foot: Back (or the sheet's own word for it), a text link, then the sheet's main action. `wide`, on a sheet whose head stands on the band: Back an outlined key and the action the rest of the width, both tall. */
export function SheetKeys({ onBack, back = BACK, wide = false, children }: { onBack: () => void; back?: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={cx("sheet-keys", wide && "sheet-keys--wide")}>
      <button type="button" className={wide ? "key-outlined" : "sheet-keys__back key-bare"} onClick={onBack}>
        {back}
      </button>
      {children}
    </div>
  );
}
