import { copyCode, copyLink } from "./CopyKey";
import { LEAGUE_NAME_MAX } from "./fixtures";
import type { OpenForm } from "./forms";
import { CreatedSheet, CreateSheet, JoinSheet, LeaveSheet, RemoveSheet } from "./Sheets";
import type { LeagueSummary, ScoringWeeks } from "./types";

type Calls = Pick<Parameters<typeof CreateSheet>[0], "onCreate" | "privates"> & Pick<Parameters<typeof JoinSheet>[0], "onJoin">;
type Removing = Extract<OpenForm, { kind: "remove" }>;

/** The sheet open over Leagues, one way on the made-up leagues and on the server's: Create, the league just made, Join, Leave and Remove. Delete stands with the league it is asked of. */
export function LeagueForms({
  form,
  summary,
  privates,
  weeks,
  initialName = "",
  initialCode,
  joinError,
  onCreate,
  onJoin,
  onJoinClosed,
  onLeave,
  onRemove,
  onClose,
}: Calls & {
  form: OpenForm;
  /** The open league's line in your list. */
  summary?: LeagueSummary;
  /** The weeks a league may start in; none once the season has no more. */
  weeks?: ScoringWeeks;
  initialName?: string;
  initialCode?: string;
  joinError?: string;
  /** Join is shut: its error goes with it. */
  onJoinClosed: () => void;
  onLeave: (id: string) => void;
  onRemove: (form: Removing) => void;
  onClose: () => void;
}) {
  switch (form?.kind) {
    case "create":
      return weeks ? <CreateSheet weeks={weeks} nameMax={LEAGUE_NAME_MAX} privates={privates} initialName={initialName} onCreate={onCreate} onClose={onClose} /> : null;
    case "created":
      return <CreatedSheet league={form.league} onCopyCode={() => copyCode(form.league)} onCopyLink={() => copyLink(form.league)} onClose={onClose} />;
    case "join":
      return (
        <JoinSheet
          privates={privates}
          initialCode={initialCode}
          error={joinError}
          onJoin={onJoin}
          onClose={() => {
            onJoinClosed();
            onClose();
          }}
        />
      );
    case "leave":
      return summary ? <LeaveSheet name={summary.name} rank={summary.rank} size={summary.size} onLeave={() => onLeave(form.id)} onClose={onClose} /> : null;
    case "remove":
      return (
        <RemoveSheet
          team={form.team}
          onRemove={() => {
            onClose();
            onRemove(form);
          }}
          onClose={onClose}
        />
      );
    default:
      return null;
  }
}
