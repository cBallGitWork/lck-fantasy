import { useState } from "react";
import type { OpenForm } from "./rules";

/** The sheet open over the page. It belongs to the league it opened over, so Open league, moving to another, closes it. */
export function useSheet(leagueId: string | undefined, first: OpenForm) {
  const [sheet, setSheet] = useState<{ on: string | undefined; form: OpenForm }>({ on: leagueId, form: first });
  const open = (form: OpenForm) => setSheet({ on: leagueId, form });
  return { form: sheet.on === leagueId ? sheet.form : null, open, close: () => open(null) };
}
