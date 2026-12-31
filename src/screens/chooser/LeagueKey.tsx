import { cx } from "../../parts";
import { PATHS } from "../../paths";
import type { HomeRegion, SiteRegion } from "./regions";
import { finishYour, pickYour, WORDS } from "./words";

/**
 * A region's one key: to its pick-a-team page, with the squad started there if there is one; to its Schedule while it is by
 * invite only. Outlined beside a squad started in the other region (`beside`). Every link loads the page, since a region is
 * read as the page loads.
 */
export function LeagueKey({ region: { name, address }, read: { picking, kept }, beside }: { region: SiteRegion; read: HomeRegion; beside: boolean }) {
  if (picking?.inviteOnly) {
    return (
      <a className="chooser__key chooser__key--opens key-outlined" href={`${address}${PATHS.hub}`}>
        {WORDS.opens}
        <small className="chooser__key-note">{WORDS.scheduleAndStats}</small>
      </a>
    );
  }
  const words = beside ? (kept ? WORDS.finish : WORDS.pick) : kept ? finishYour(name) : pickYour(name);
  return (
    <a className={cx("chooser__key", beside ? "chooser__key--beside key-outlined" : "main-action__key main-action__key--link")} href={`${address}${PATHS.createTeam}`}>
      {words}
    </a>
  );
}
