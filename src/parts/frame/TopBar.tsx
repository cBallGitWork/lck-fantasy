import { PATHS, PRODUCT, SCREEN_NAME } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Menu, type MenuItem } from "../controls/Menu";
import { cx } from "../util/cx";
import { LOG_IN, WORDS } from "../words";
import { Placeholder } from "./Placeholder";
import "./TopBar.css";

const TOP_BAR_ITEMS = ["home", "pickTeam", "transfers", "points", "leagues", "stats", "hub", "live"] as const;

/** Shown last, to an admin alone (spec/15, Playing along). */
const ADMIN_ITEM = "admin";

export type TopBarItem = (typeof TOP_BAR_ITEMS)[number] | typeof ADMIN_ITEM;

/** A visitor's items: only what needs no team (front door picture, Craig 17 Nov 2026). */
const VISITOR_ITEMS: readonly TopBarItem[] = ["stats", "hub"];

/** The team-name ▾ menu: Settings, and Help (spec/12, Help). */
export const ACCOUNT_MENU: MenuItem[] = linksTo(["settings", "help"]);

/** A menu row per screen, named and linked as the top bar names it. */
function linksTo(keys: readonly (TopBarItem | "settings" | "help")[]): MenuItem[] {
  return keys.map((key) => ({ label: SCREEN_NAME[key], go: { to: PATHS[key] } }));
}

/**
 * The same on every screen: Flol, the eight items (Live's dot only while a series is live, UI-012), `presented by` the
 * sponsor, then the account menu. A visitor (`account` null) gets Stats and Schedule, then `Log in ›`.
 * An admin has Admin after them. On a window narrower than the bar the items and the sponsor give way to `Menu ▾`, which lists the
 * items (approved/pick-team/390.png).
 */
export function TopBar({
  active,
  account,
  accountMenu,
  admin = false,
  seriesLive = false,
  onLogIn,
}: {
  active?: TopBarItem;
  /** A series is live now: Live carries its dot. */
  seriesLive?: boolean;
  account: string | null;
  /** The signed-in account is an admin. */
  admin?: boolean;
  /** A visitor's `Log in ›` opens the page's own Log in sheet (the front door, spec/09); else it is a link. */
  onLogIn?: () => void;
  /** The account menu's items: Settings and Help, until a picture settles more. */
  accountMenu?: MenuItem[];
}) {
  const menu = accountMenu ?? ACCOUNT_MENU;
  const shared: readonly TopBarItem[] = account === null ? VISITOR_ITEMS : TOP_BAR_ITEMS;
  const items: readonly TopBarItem[] = admin ? [...shared, ADMIN_ITEM] : shared;
  return (
    <nav className={cx("top-bar", admin && "top-bar--admin")} aria-label={PRODUCT}>
      <GoLink className="top-bar__word" go={{ to: PATHS.home }}>
        {PRODUCT}
      </GoLink>
      {items.map((key) => (
        <GoLink
          key={key}
          go={{ to: PATHS[key] }}
          className={cx("top-bar__item", key === active && "top-bar__item--on", key === "live" && seriesLive && "top-bar__item--live")}
          current={key === active}
        >
          {SCREEN_NAME[key]}
        </GoLink>
      ))}
      <span className="top-bar__space" />
      <span className="top-bar__presented quiet">
        {WORDS.presentedBy} <Placeholder word={WORDS.sponsor} width="sponsorTopW" height="target" />
      </span>
      <Menu label={WORDS.menu} items={linksTo(items)} className="top-bar__menu" />
      {account === null && onLogIn !== undefined ? (
        <button type="button" className="top-bar__me top-bar__me--key" onClick={onLogIn}>
          {LOG_IN}
        </button>
      ) : account === null ? (
        <GoLink className="top-bar__me" go={{ to: PATHS.pickTeam }}>
          {LOG_IN}
        </GoLink>
      ) : (
        <Menu label={`${account} ▾`} items={menu} className="top-bar__me" />
      )}
    </nav>
  );
}
