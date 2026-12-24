import type { ReactNode } from "react";
import { Cake, Crest, cx, Hint, MeDot, PlayerPhoto, selectable, Tag } from "../parts";
import "./Lineup.css";
import type { RoleKey, SlotKey } from "./roles";
import { LINEUP_ORDER } from "./roles";
import { MarkBadge, type Mark } from "./MarkBadge";
import { SlotName } from "./SlotName";
import { ROLE_NAME, teamPlays } from "./words";

export interface LineupCardProps {
  slot: SlotKey;
  /** The strip's words in place of the slot's: a bench card's order and role, `1. Mid`. */
  strip?: string;
  /** The role a Flex plays, said after his team: `DK · Top`. */
  plays?: RoleKey;
  name: string;
  team: string;
  /** His media-day portrait for the split; his team's crest until it is saved. */
  photo?: string;
  mark?: Mark;
  me?: boolean;
  /** A tag at the portrait's foot, such as `Not starting`. */
  news?: string;
  /** The tag's hover, where it has one: Coach Diff's line on Home's `×3`. */
  newsHint?: string;
  /** The line above the footer: the week's fixtures or series points. */
  next?: ReactNode;
  /** The footer: Form and price on Pick Team, points on Points. */
  footer?: ReactNode;
  selected?: boolean;
  /** `dim` while another card is being moved; `fit` where it could go. */
  state?: "dim" | "fit";
  onSelect?: () => void;
}

/**
 * One card in Card view (not the Player card screen), as approved/pick-team/1440-cards.png: the role
 * strip, the portrait (a crest for the Coach, or until his photo is saved) with the C in its corner and
 * a news tag at its foot, name, team (a Flex's role after it), next, footer.
 */
export function LineupCard(p: LineupCardProps) {
  const mark = p.mark && <MarkBadge mark={p.mark} size="card" className="lineup-card__mark" />;
  return (
    <div className={cx("lineup-card", p.selected && "lineup-card--selected", p.state && `lineup-card--${p.state}`)} {...selectable(p.onSelect, p.selected)}>
      <div className="lineup-card__role">{p.strip ?? <SlotName slot={p.slot} label={ROLE_NAME[p.slot]} />}</div>
      <div className="lineup-card__photo">
        {p.slot === "coach" ? <Crest team={p.team} size="crestPortrait" /> : <PlayerPhoto photo={p.photo} name={p.name} team={p.team} crest="crestPortrait" />}
        {mark}
        {p.news && (
          <span className="lineup-card__news">
            <Tag>{p.newsHint ? <Hint line={p.newsHint}>{p.news}</Hint> : p.news}</Tag>
          </span>
        )}
      </div>
      <div className="lineup-card__name" title={p.name}>
        {p.name}
        {p.me && <MeDot />}
        <Cake name={p.name} />
      </div>
      <div className="lineup-card__team quiet">{p.plays ? teamPlays(p.team, p.plays) : p.team}</div>
      {p.next !== undefined && <div className="lineup-card__next">{p.next}</div>}
      {p.footer !== undefined && <div className="lineup-card__foot">{p.footer}</div>}
    </div>
  );
}

/** Card view: the seven starters in one row, in the LCK broadcast's order. */
export function Lineup({ cards }: { cards: LineupCardProps[] }) {
  const bySlot = new Map(cards.map((c) => [c.slot, c]));
  return (
    <div className="lineup">
      {LINEUP_ORDER.map((slot) => {
        const card = bySlot.get(slot);
        return card ? <LineupCard key={slot} {...card} /> : null;
      })}
    </div>
  );
}
