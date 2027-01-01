import { Fragment, type ReactNode } from "react";
import { CaptainMark, captainHint, dayInRow, DOT, gameNo, GoLink, ArrowLink, Hint, PlayerName, pointsOrNone, score as scoreText, SectionHead, ShirtTile, signed, VERSUS } from "../../parts";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { cardGo, PATHS } from "../../paths";
import { RoleIcon } from "../../rift";
import { LiveMark } from "./Head";
import type { Panel, PanelPlayer, RestPlayer } from "./types";
import { captainSum, WORDS } from "./words";

/**
 * A player's row (What binds 6, 7 and 14), the same parts in both groups: his shirt on a tile of his team's colour
 * with the Captain's C on its corner, the icon of the role he plays, team then name, a line beneath the name, and at
 * the right his week's points, the Captain's sum written once under them. It opens his card; on a phone it ends in a
 * small arrow.
 */
function Row({ player, big, children }: { player: RestPlayer; big?: boolean; children?: ReactNode }) {
  return (
    <GoLink go={cardGo(player.id, player.role === "coach")} className="live__row">
      <ShirtTile team={player.team} size="row" big={big} className="live__tile">
        {player.mark === "C" && (
          <Hint onKey line={captainHint(player.by ?? CAPTAIN_MULTIPLIER)} className="live__c-at">
            <CaptainMark size="fact" className="live__c" />
          </Hint>
        )}
      </ShirtTile>
      <RoleIcon role={player.role} solid className="live__icon" />
      <PlayerName team={player.team} id={player.id} name={player.name} className="live__who" />
      <span className="live__line num">{children}</span>
      <span className="live__pts num">
        <b>{pointsOrNone(player.points)}</b>
        {player.sum && player.points !== undefined && <small>{captainSum(player.sum.before, player.sum.by)}</small>}
      </span>
      <span className="live__to" aria-hidden="true">
        ›
      </span>
    </GoLink>
  );
}

/** One of your players in the series: its games in order (`G1 4 · G2 1`), a dash for a game with no reading, a coach's points for the series' result (`won +3`, `lost −1`), the live game tagged Live, then his K/D/A in it. */
function PlayerRow({ player }: { player: PanelPlayer }) {
  return (
    <Row player={player} big>
      {player.games.map((points, i) => (
        <Fragment key={i}>
          {i > 0 && DOT}
          <span>
            {gameNo(i + 1)} <b>{pointsOrNone(points)}</b>
          </span>
        </Fragment>
      ))}
      {player.result !== undefined && `${DOT}${player.result > 0 ? WORDS.won : WORDS.lost} ${signed(player.result)}`}
      {player.liveGame && <LiveMark small />}
      {player.kda && (
        <b className="live__kda" aria-label={WORDS.kda}>
          {player.kda}
        </b>
      )}
    </Row>
  );
}

/** One of your other starters: each of his week's series, its day, the other team and the result once played (`Wed v T1 1–2 · Sun v KC`). */
function RestRow({ player }: { player: RestPlayer }) {
  return (
    <Row player={player}>
      {player.series?.map((s, i) => (
        <Fragment key={`${s.day} ${s.opponent}`}>
          {i > 0 && DOT}
          <span>
            {dayInRow(s.day)} {VERSUS} <b>{s.opponent}</b>
            {s.score && (
              <>
                {" "}
                <b>{scoreText(s.score)}</b>
              </>
            )}
          </span>
        </Fragment>
      ))}
    </Row>
  );
}

/**
 * The panel (What binds 6 to 9): your players in the series at its top, with no head; then the rest of your week
 * under its band, Points › at the right. The two groups stand at the panel's two ends. With the live feed down, a bar
 * at its top says so (What binds 17).
 */
export function PointsPanel({ panel, down }: { panel: Panel; down?: boolean }) {
  const points = <ArrowLink go={{ to: PATHS.points }}>{WORDS.points}</ArrowLink>;
  return (
    <aside className="live__panel">
      <section className="live__now">
        {down && (
          <p className="live__down on-plate" role="status">
            <b>{WORDS.downTitle}</b>
            {DOT}
            {WORDS.downNote}
          </p>
        )}
        {panel.players.map((p) => (
          <PlayerRow key={p.id} player={p} />
        ))}
      </section>
      <section className="live__rest">
        {panel.series ? (
          <SectionHead band className="live__rest-name" noteClass="live__rest-go" note={points}>
            {WORDS.rest}
          </SectionHead>
        ) : (
          <div className="live__rest-go live__rest-go--alone">{points}</div>
        )}
        {panel.rest.map((p) => (
          <RestRow key={p.id} player={p} />
        ))}
      </section>
    </aside>
  );
}
