import { useState } from "react";
import type { OpenForm } from "./forms";

/**
 * The sheet open over the page. It belongs to the league it opened over, so Open league, moving to another, closes it.
 * One opened before any league is open (a link's Join, the leagues still loading) belongs to the first that opens.
 */
export function useSheet(leagueId: string | undefined, first: OpenForm) {
  const [sheet, setSheet] = useState<{ on: string | undefined; form: OpenForm }>({ on: leagueId, form: first });
  const adopted = sheet.on === undefined && leagueId !== undefined;
  if (adopted) setSheet({ ...sheet, on: leagueId });
  const on = adopted ? leagueId : sheet.on;
  const open = (form: OpenForm) => setSheet({ on: leagueId, form });
  return { form: on === leagueId ? sheet.form : null, open, close: () => open(null) };
}
