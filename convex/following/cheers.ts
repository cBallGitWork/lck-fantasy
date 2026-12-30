// Cheers (spec/14-following.md, Cheers and jeers): a manager sends a cheer or jeer to anyone they
// follow, one per manager followed per gameweek, and it parks on the receiver's profile for the
// gameweek with the sender's name.
import { fillLine, linesThatFit, namedLeague, NAMES_FILLED_ON_READ, type LineSettings, type NamedLeague, type Receiver } from "./fit";
import { followedBy, type Follows } from "./follows";
import type { CheerKind, CheerLine } from "./lines";
import { refuse, refuseFirst } from "../refusal";

export interface Cheer {
  kind: CheerKind;
  /** The sender's manager id. */
  from: string;
  to: string;
  gameweek: number;
  lineId: string;
  /** The line as filled in when sent, so it reads the same all week, but for the names filled in when read (`fillNames`). */
  text: string;
  /** The private league its line names, filled in when read. */
  league: NamedLeague["id"] | undefined;
}

export type CheerProblem =
  | { rule: "notFollowing" }
  | { rule: "alreadySent" }
  | { rule: "lineDoesNotFit"; lineId: string };

export interface CheerSend {
  from: string;
  to: string;
  kind: CheerKind;
  lineId: string;
  /** The current gameweek: the cheer parks for it. */
  gameweek: number;
}

/** Why a cheer can't be sent, whatever its line; empty when it can. */
function cheerProblems(cheers: readonly Pick<Cheer, "from" | "to" | "gameweek">[], follows: Follows, send: CheerSend): CheerProblem[] {
  if (!followedBy(follows, send.from).includes(send.to)) return [{ rule: "notFollowing" }];
  const sent = cheers.some((cheer) => cheer.from === send.from && cheer.to === send.to && cheer.gameweek === send.gameweek);
  return sent ? [{ rule: "alreadySent" }] : [];
}

/** The cheer or jeer a manager sends, with a line that fits the receiver's week as the sender sees it (their shared
 *  leagues); `cheers` are those already sent. Refused when it can't go. */
export function cheerToSend(
  cheers: readonly Pick<Cheer, "from" | "to" | "gameweek">[],
  follows: Follows,
  send: CheerSend,
  lines: readonly CheerLine[],
  receiver: Receiver,
  settings: LineSettings,
): Cheer {
  refuseFirst(cheerProblems(cheers, follows, send));
  const fitting = linesThatFit(lines, send.kind, receiver, settings).find((one) => one.line.id === send.lineId);
  if (!fitting) throw refuse<CheerProblem>({ rule: "lineDoesNotFit", lineId: send.lineId });
  const { from, to, kind, lineId, gameweek } = send;
  const text = fillLine(fitting.line, receiver, settings, NAMES_FILLED_ON_READ)!;
  return { kind, from, to, gameweek, lineId, text, league: namedLeague(fitting.line, receiver)?.id };
}
