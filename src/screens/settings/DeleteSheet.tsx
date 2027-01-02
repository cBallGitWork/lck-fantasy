import { SITE_REGIONS } from "../../../shared/region";
import { Modal, OutlinedKey } from "../../parts";
import { rowsDeleted, type DeleteRow, type Deleting } from "./settings";
import "./deleteSheet.css";
import { deleteTeam, deleteTeamTitle, erased, stays, teamIn, WORDS } from "./words";

/**
 * The Delete sheet: what goes (the teams named once, in the sentence), who each private league passes to, then Back
 * and the delete. Deleting the account takes every region's team; deleting this region's team alone (spec/12, a manager
 * with a team in another region too) keeps the other team and the person's own lines, as follows, each team with its
 * region, as the two may share a name.
 */
export function DeleteSheet({
  deleting = "account",
  team,
  otherTeam,
  elsewhere = [],
  region,
  otherRegion = SITE_REGIONS.find(({ name }) => name !== region)?.name,
  rows,
  onBack,
  onDelete,
  onDownload,
}: {
  deleting?: Deleting;
  /** This region's team; null for someone signed in with none, whose sheet lists their sign-in alone (#1170). */
  team: string | null;
  /** The manager's team in the other region, if they have one. */
  otherTeam?: string;
  /** With no team here, the account's teams in other regions, which Delete account erases too (#1243). */
  elsewhere?: readonly string[];
  /** This region's name, as the team key reads it: `LCK`. */
  region: string;
  /** The other region's, where the other team is: `LEC`. */
  otherRegion?: string;
  rows: DeleteRow[];
  onBack: () => void;
  onDelete: () => void;
  /** Left out with no team anywhere, as there is no data to keep a copy of. */
  onDownload?: () => void;
}) {
  const teamOnly = deleting === "team" && otherTeam !== undefined;
  const goes = team === null ? elsewhere : teamOnly || otherTeam === undefined ? [team] : [team, otherTeam];
  return (
    <Modal kind="sheet" title={teamOnly ? deleteTeamTitle(region) : WORDS.deleteTitle} onClose={onBack}>
      <p className="settings__lead">
        {goes.length === 0 ? WORDS.accountErased : erased(teamOnly ? goes.map((name) => teamIn(name, region)) : goes)}
        {teamOnly && ` ${stays(otherRegion === undefined ? otherTeam : teamIn(otherTeam, otherRegion))}`}
      </p>
      <ul className="settings__list">
        {rowsDeleted(rows, teamOnly ? "team" : "account").map((row) => (
          <li key={row.what} className="settings__list-row">
            <b className="settings__list-what">{row.what}</b>
            {row.detail && <span className="settings__list-detail">{row.detail}</span>}
          </li>
        ))}
      </ul>
      <p className="settings__warn">
        {WORDS.backups}
        {onDownload !== undefined && (
          <>
            {" "}
            <button type="button" className="settings__inline-key key-bare" onClick={onDownload}>
              {WORDS.download}
            </button>{" "}
            {WORDS.keepCopy}
          </>
        )}
      </p>
      <div className="settings__sheet-keys">
        <OutlinedKey onClick={onBack}>{WORDS.back}</OutlinedKey>
        <OutlinedKey ends sends onClick={onDelete}>
          {teamOnly ? deleteTeam(region) : WORDS.deleteAccount}
        </OutlinedKey>
      </div>
    </Modal>
  );
}
