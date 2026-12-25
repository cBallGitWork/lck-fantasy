import { MainAction, Modal } from "../../parts";
import { rowsDeleted, type DeleteRow, type Deleting } from "./settings";
import "./deleteSheet.css";
import { deleteTeam, deleteTeamTitle, erased, stays, WORDS } from "./words";

/**
 * The Delete sheet: what goes (the teams named once, in the sentence), who each private league passes to, then Back
 * and the delete. Deleting the account takes every region's team; deleting this region's team alone (spec/12, a manager
 * with a team in another region too) keeps the other team and the person's own lines, as follows.
 */
export function DeleteSheet({
  deleting = "account",
  teamName,
  otherTeamName,
  region,
  rows,
  onBack,
  onDelete,
  onDownload,
}: {
  deleting?: Deleting;
  teamName: string;
  /** The manager's team in the other region, if they have one. */
  otherTeamName?: string;
  /** This region's name, as the team key reads it: `LCK`. */
  region: string;
  rows: DeleteRow[];
  onBack: () => void;
  onDelete: () => void;
  onDownload: () => void;
}) {
  const teamOnly = deleting === "team" && otherTeamName !== undefined;
  const goes = teamOnly || otherTeamName === undefined ? [teamName] : [teamName, otherTeamName];
  return (
    <Modal kind="sheet" title={teamOnly ? deleteTeamTitle(region) : WORDS.deleteTitle} onClose={onBack}>
      <p className="settings__lead">
        {erased(goes)}
        {teamOnly && ` ${stays(otherTeamName)}`}
      </p>
      <ul className="settings__list">
        {rowsDeleted(rows, teamOnly ? "team" : "account").map((row) => (
          <li key={row.what} className="settings__list-row">
            <b className="settings__list-what">{row.what}</b>
            {row.detail && <span className="quiet">{row.detail}</span>}
          </li>
        ))}
      </ul>
      <p className="settings__warn quiet">
        {WORDS.backups}{" "}
        <button type="button" className="settings__inline-key key-bare" onClick={onDownload}>
          {WORDS.download}
        </button>{" "}
        {WORDS.keepCopy}
      </p>
      <div className="settings__sheet-keys">
        <button type="button" className="settings__text-key key-bare" onClick={onBack}>
          {WORDS.back}
        </button>
        <MainAction onClick={onDelete}>{teamOnly ? deleteTeam(region) : WORDS.deleteAccount}</MainAction>
      </div>
    </Modal>
  );
}
