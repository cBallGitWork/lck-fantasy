import { Fragment, type ReactNode } from "react";
import { ArrowLink, CaptainMark, captainHint, cx, gameNo, GoLink, Hint, NONE, Opponents, PlayerName, pointsOrNone, result, SectionHead, ShirtTile, signed, WarningTriangle } from "../../parts";
import { CAPTAIN_MULTIPLIER } from "../../fixtures/week3";
import { cardGo, PATHS } from "../../paths";
import { RoleIcon } from "../../rift";
import { LiveMark } from "./Head";
import type { Panel, PanelPlayer, PlayerSeries, PlayingGame } from "./types";
import { captainSum, WORDS } from "./words";

/** What a series came to (What binds 7): his games in order while it is played, a dropped one quiet; the result and his points once it is over; its time and a dash before. */
function endOf({ local, score, points, games }: PlayerSeries): ReactNode {
  if (games?.length)
    return games.map((game, i) => (
      <Fragment key={i}>
        {i > 0 && " "}
        <span className={cx("live__game-points", game.points !== null && !game.counted && "live__game-points--dropped")}>
          {gameNo(i + 1)} <b>{pointsOrNone(game.points ?? undefined)}</b>
        </span>
      </Fragment>
    ));
  return (
    <>
      {score ? <b>{result(score)}</b> : local} <b className="live__series-points">{score ? pointsOrNone(points) : NONE}</b>
    </>
  );
}

/** The game he is playing (What binds 8): the game, his champion, his K/D/A and the line worth most to him. With the feed down it isn't marked Live. */
function PlayingStrip({ playing, down }: { playing: PlayingGame; down?: boolean }) {
  return (
    <span className="live__strip num">
      {!down && <LiveMark small />} <span>{gameNo(playing.game)}</span> <b>{playing.champion}</b>{" "}
      <b className="live__kda" aria-label={WORDS.kda}>
        {playing.kda}
      </b>
      {playing.line && (
        <span className="live__strip-line">
          {playing.line.word} {signed(playing.line.points)}
        </span>
      )}
    </span>
  );
}

/**
 * A player's row (What binds 6), the one shape in every group: his shirt on a tile of his team's colour with the
 * Captain's C on its corner, the icon of the role he plays, team then name, his week's points at the right with the
 * Captain's sum before them; under that each of his week's series. It opens his card.
 */
function Row({ player, down }: { player: PanelPlayer; down?: boolean }) {
  return (
    <GoLink go={cardGo(player.id, player.role === "coach")} className="live__row">
      <ShirtTile team={player.team} size="row" className="live__tile">
        {player.mark === "C" && (
          <Hint onKey line={captainHint(player.by ?? CAPTAIN_MULTIPLIER)} className="live__c-at">
            <CaptainMark size="fact" className="live__c" />
          </Hint>
        )}
      </ShirtTile>
      <span className="live__player">
        <span className="live__who">
          <RoleIcon role={player.role} solid className="live__icon" />
          <PlayerName team={player.team} id={player.id} name={player.name} />
          <span className="live__pts num">
            {player.sum && player.points !== undefined && <small>{captainSum(player.sum.before, player.sum.by)}</small>} <b>{pointsOrNone(player.points)}</b>
          </span>
        </span>{" "}
        <Opponents spread className="live__week-series num" series={player.series.map((s) => ({ day: s.day, opponent: s.opponent, end: endOf(s) }))} />
        {player.playing && <PlayingStrip playing={player.playing} down={down} />}
      </span>
    </GoLink>
  );
}

/** One group of your players under its band; `go` puts Points › on it. */
function Group({ title, players, go, down }: { title: string; players: readonly PanelPlayer[]; go: boolean; down?: boolean }) {
  return (
    <section>
      <SectionHead band noteClass="live__go" note={go ? <ArrowLink go={{ to: PATHS.points }}>{WORDS.points}</ArrowLink> : undefined}>
        {title}
      </SectionHead>
      {players.map((p) => (
        <Row key={p.id} player={p} down={down} />
      ))}
    </section>
  );
}

/**
 * The panel (What binds 6 to 9): your players in the series being played, then the rest of your week; one list of
 * them all with none of yours playing. With the live feed down, a bar at its top says so (What binds 17).
 */
export function PointsPanel({ panel: { players, rest }, down }: { panel: Panel; down?: boolean }) {
  const playing = players.length > 0;
  return (
    <aside className="live__panel">
      {down && (
        <p className="live__down on-plate" role="status">
          <WarningTriangle /> {WORDS.downTitle}
        </p>
      )}
      {playing && <Group title={WORDS.now} players={players} go={rest.length === 0} down={down} />}
      {(rest.length > 0 || !playing) && <Group title={playing ? WORDS.rest : WORDS.yours} players={rest} go />}
    </aside>
  );
}
