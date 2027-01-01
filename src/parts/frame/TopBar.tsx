import { REGION, REGION_KEY, SITE_REGIONS } from "../../../shared/region";
import { PATHS, PRODUCT, profileGo, rulesGo, SCREEN_NAME, type Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { Menu, type MenuItem } from "../controls/Menu";
import { Logo } from "../display/Logo";
import { RegionBadge } from "../display/RegionBadge";
import { WarningTriangle } from "../display/WarningTriangle";
import { cx } from "../util/cx";
import { useTimesLeft } from "../util/regionDeadlines";
import { usePhone } from "../util/usePhone";
import { LOG_IN, WORDS } from "../words";
import { useItemOnTheWay } from "./pages";
import "./TopBar.css";

const TOP_BAR_ITEMS = ["home", "pickTeam", "transfers", "points", "leagues", "stats", "hub", "live", "rules"] as const;

/** The pages in a phone's one row; the rest are under its More (plate.md, The phone; Craig, 25 Dec 2026). */
const PHONE_ROW: readonly TopBarItem[] = ["home", "pickTeam", "transfers", "points"];

/** Shown last, to an admin alone (spec/15, Playing along). */
const ADMIN_ITEM = "admin";

export type TopBarItem = (typeof TOP_BAR_ITEMS)[number] | typeof ADMIN_ITEM;

/** A visitor's items: only what needs no team (front door picture, Craig 17 Nov 2026). */
const VISITOR_ITEMS: readonly TopBarItem[] = ["stats", "hub", "rules"];

/** The team-name ▾ menu's items for everyone: Settings, and Help (spec/12, Help). */
export const ACCOUNT_MENU: MenuItem[] = (["settings", "help"] as const).map((key) => ({ label: SCREEN_NAME[key], go: { to: PATHS[key] } }));

/** The menu for a manager: My profile first, their own page in this region (Craig, 31 Dec 2026); without one, no such item. */
const accountItems = (managerId: string | null | undefined): MenuItem[] =>
  managerId ? [{ label: WORDS.myProfile, go: profileGo(managerId) }, ...ACCOUNT_MENU] : ACCOUNT_MENU;

/** An item's word in the bar: a page's name, but the league's own page reads as its league, `LCK` or `LEC` (Craig, 24 Dec 2026). */
const itemName = (key: TopBarItem) => (key === "hub" ? REGION.name : key === "rules" ? WORDS.rules : SCREEN_NAME[key]);

/** Where an item goes: its page, or Rules to Help's Rules tab (Craig, 24 Dec 2026). */
const itemGo = (key: TopBarItem): Go => (key === "rules" ? rulesGo : { to: PATHS[key] });

/** A small clock face, before a region's time left. */
const Clock = () => (
  <svg className="top-bar__due-sign top-bar__due-clock" viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="6.5" />
    <path d="M8 4v4.4l3 1.6" />
  </svg>
);

/**
 * The region switcher: each region the site opens with its badge, the one you are in underlined. A site
 * that opens one region draws none. Each is a plain link, not the router's: a region is read once as
 * the page loads, so changing it loads the page. What a change carries over is #739. Under each name, its time to the
 * deadline by a clock, or in its last day by a yellow triangle (Craig, 1 Jan 2027).
 */
function RegionSwitch() {
  const left = useTimesLeft();
  if (SITE_REGIONS.length < 2) return null;
  return (
    <div className="top-bar__regions" role="group" aria-label={WORDS.region}>
      {SITE_REGIONS.map(({ key, name, address }) => {
        const here = key === REGION_KEY;
        const due = left(key);
        return (
          <a key={key} href={address} className={cx("top-bar__region", here && "top-bar__region--on")} aria-current={here ? "true" : undefined}>
            <RegionBadge region={key} />
            {name}
            {due && (
              <small className={cx("top-bar__due num", due.soon && "top-bar__due--soon")}>
                {due.soon ? <WarningTriangle className="top-bar__due-sign" /> : <Clock />}
                {due.text} <span className="unseen">{WORDS.toDeadline}</span>
              </small>
            )}
          </a>
        );
      })}
    </div>
  );
}

/** A phone's More: the pages its row doesn't hold, a list on the band over the page. Its key is underlined while you are on one of them, or on the way to it (`lit`). */
function More({ pages, active, lit, seriesLive }: { pages: readonly TopBarItem[]; active?: TopBarItem; lit?: TopBarItem; seriesLive: boolean }) {
  return (
    <Menu
      label={
        <>
          {WORDS.morePages}
          <span className="top-bar__more-arrow" aria-hidden="true">
            ▾
          </span>
        </>
      }
      items={pages.map((key) => ({ label: itemName(key), go: itemGo(key), on: key === active, live: key === "live" && seriesLive }))}
      className={cx("top-bar__item", pages.some((key) => key === lit) && "top-bar__item--on")}
      listClassName="top-bar__more"
    />
  );
}

/**
 * The same on every screen (plate.md, Parts): Flol, the eight pages and Rules with the one you are on bold and
 * underlined (Live's dot only while a series is live, UI-012), the region switcher, then the account
 * menu. A visitor (`account` null) gets Stats, Schedule and Rules, then `Log in ›`; someone signed in with no team gets
 * the same pages, then a Settings key (#1170). An admin has Admin after them. On a window narrower than
 * the one row the pages take a row of their own under it, and on a phone that row is four pages
 * and More, which opens the rest over the page. A visitor's few pages need no More. Nothing slides (plate.md, The phone).
 */
export function TopBar({
  active,
  account,
  managerId,
  accountMenu,
  accountOn = false,
  noTeam = false,
  admin = false,
  seriesLive = false,
  onLogIn,
}: {
  active?: TopBarItem;
  /** A series is live now: Live carries its dot. */
  seriesLive?: boolean;
  account: string | null;
  /** The manager's own page in this region, for My profile; none where they have no team here, or it isn't read yet. */
  managerId?: string | null;
  /** The signed-in account is an admin. */
  admin?: boolean;
  /** A visitor's `Log in ›` opens the page's own Log in sheet (the front door, spec/09); else it is a link. */
  onLogIn?: () => void;
  /** The account menu's items, in place of My profile, Settings and Help. */
  accountMenu?: MenuItem[];
  /** The page opens from the account menu (Settings, your own profile): the team's name carries the rule, as the page you are on does. */
  accountOn?: boolean;
  /** Signed in with no team in this region: no name, and a Settings key where it would sit (#1170). */
  noTeam?: boolean;
}) {
  const shared: readonly TopBarItem[] = account === null ? VISITOR_ITEMS : TOP_BAR_ITEMS;
  const items: readonly TopBarItem[] = admin ? [...shared, ADMIN_ITEM] : shared;
  const folds = usePhone() && account !== null;
  const inRow = folds ? PHONE_ROW : items;
  const underMore = items.filter((key) => !inRow.includes(key));
  // A page followed is underlined at once, while the one you are on stays up till it can draw (Craig, 31 Dec 2026).
  const lit = useItemOnTheWay() ?? active;
  return (
    <nav className="top-bar" aria-label={PRODUCT}>
      <GoLink className="top-bar__word" go={{ to: PATHS.home }}>
        <Logo />
      </GoLink>
      <div className={cx("top-bar__items", folds && "top-bar__items--folds")}>
        {inRow.map((key) => (
          <GoLink
            key={key}
            go={itemGo(key)}
            className={cx("top-bar__item", key === lit && "top-bar__item--on", key === "live" && seriesLive && "top-bar__item--live")}
            current={key === active}
          >
            {itemName(key)}
          </GoLink>
        ))}
        {folds && <More pages={underMore} active={active} lit={lit} seriesLive={seriesLive} />}
      </div>
      <span className="top-bar__space" />
      <RegionSwitch />
      {account === null && noTeam ? (
        <GoLink className={cx("top-bar__me", accountOn && "top-bar__me--on")} go={{ to: PATHS.settings }} current={accountOn}>
          {SCREEN_NAME.settings}
        </GoLink>
      ) : account === null && onLogIn !== undefined ? (
        <button type="button" className="top-bar__me top-bar__me--key" onClick={onLogIn}>
          {LOG_IN}
        </button>
      ) : account === null ? (
        <GoLink className="top-bar__me" go={{ to: PATHS.pickTeam }}>
          {LOG_IN}
        </GoLink>
      ) : (
        <Menu
          label={
            <>
              <span className="top-bar__name">{account}</span>{" "}
              <span aria-hidden="true">▾</span>
            </>
          }
          items={accountMenu ?? accountItems(managerId)}
          className={cx("top-bar__me", accountOn && "top-bar__me--on")}
        />
      )}
    </nav>
  );
}
