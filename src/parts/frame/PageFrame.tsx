import type { ReactNode } from "react";
import { PATHS, SCREEN_NAME, type Go } from "../../paths";
import { BackKey } from "../controls/BackKey";
import { GoLink } from "../controls/GoLink";
import "./Columns.css";
import { cx } from "../util/cx";
import { useOnline } from "../util/online";
import { useSignIn } from "../util/signIn";
import { RIOT_NOTICE, WORDS } from "../words";
import "./PageFrame.css";
import { TopBar, type TopBarItem } from "./TopBar";

/** The main column's id, which `Skip to content` jumps to. */
const MAIN_ID = "main";

/** `Offline, reconnecting` under the top bar while the connection is down, on every page (spec/12, Craig, 9 Dec 2026). */
function OfflineLine() {
  const online = useOnline();
  return (
    <p className="page-frame__offline quiet" role="status">
      {online ? "" : WORDS.offline}
    </p>
  );
}

/** The pages the top bar doesn't hold, by their folder, each with the page `‹ Back` goes to where nothing in Flol opened it. Series
 *  draws its own in its head, and a card has its ✕. */
const BEHIND: Partial<Record<string, Go>> = {
  profile: { to: PATHS.home },
  following: { to: PATHS.home },
  settings: { to: PATHS.home },
  help: { to: PATHS.home },
  legal: { to: PATHS.home },
  admin: { to: PATHS.home },
  "price-changes": { to: PATHS.stats },
};

/** The foot's links, on every page: Help beside Privacy and Terms (spec/12, Help). */
const FOOT_LINKS = ["help", "privacy", "terms"] as const;

/** Every page's foot: Riot's notice, then Help, Privacy and Terms. `region` is the address of the region whose pages they are,
 *  loaded as pages, where the page is in none (the home page at bare flol.gg). */
export function PageFoot({ more, className, region }: { more?: ReactNode; className?: string; region?: string }) {
  return (
    <footer className={cx("page-frame__foot", className)}>
      <p>{RIOT_NOTICE}</p>
      <nav className="page-frame__foot-links" aria-label={WORDS.foot}>
        {FOOT_LINKS.map((key) =>
          region === undefined ? (
            <GoLink key={key} go={{ to: PATHS[key] }} className="page-frame__foot-link">
              {SCREEN_NAME[key]}
            </GoLink>
          ) : (
            <a key={key} href={`${region}${PATHS[key]}`} className="page-frame__foot-link">
              {SCREEN_NAME[key]}
            </a>
          ),
        )}
        {more !== undefined && <span className="page-frame__foot-link">{more}</span>}
      </nav>
    </footer>
  );
}

/**
 * `Skip to content` (unseen until focused), the top bar, then the page: the main column and, when
 * given, the 360px side column, 32px apart. The side column is on the right on every page. The
 * columns are Columns.css's. Every page's foot is Riot's notice with Help, Privacy and Terms at its
 * right (plate.md, Frame).
 */
export function PageFrame({
  screen,
  behind = BEHIND[screen],
  active,
  account,
  accountOn,
  footMore,
  footClassName,
  flush,
  side,
  wideSide,
  wide,
  stickMain,
  stackNarrow,
  seriesLive,
  onLogIn,
  children,
}: {
  /** A visitor's `Log in ›` opens the page's own sheet (TopBar). */
  onLogIn?: () => void;
  /** The screen's folder name (`src/screens/<screen>`), marked on the page for tests. */
  screen: string;
  /** `‹ Back` over the page, and where it goes with nothing to go back to; the page's folder settles it but for one league. */
  behind?: Go;
  active?: TopBarItem;
  /** The account menu's team name; null for a visitor, as it is for anyone known signed out. On a
   *  deployment every page shows the server's name for the signed-in manager instead (`useSignIn`). */
  account: string | null;
  /** The page opens from the account menu (Settings, your own profile): the team's name carries the top bar's rule. */
  accountOn?: boolean;
  /** What this page's foot holds after Help, Privacy and Terms (Settings' privacy email). */
  footMore?: ReactNode;
  /** The page's own class on the foot (Settings: the foot ends clear of its save bar). */
  footClassName?: string;
  /** The page ends at the foot, with no room under the main column (Settings: the foot's rule is the last field's). */
  flush?: boolean;
  side?: ReactNode;
  /** Transfers' frame: a 424 side column, and the main column kept on screen while the side scrolls (approved/transfers/). */
  wideSide?: boolean;
  /** The page fills a window up to the top bar's widest, its head, save bar and foot with it (Transfers). */
  wide?: boolean;
  /** The main column kept on screen while the side scrolls (Points, approved/points/; Transfers, with `wideSide`). */
  stickMain?: boolean;
  /** One column, the side under the main, already on a window narrower than the top bar, as 200% zoom on a desk (Pick Team, Transfers). */
  stackNarrow?: boolean;
  /** A series is live now, so the top bar's Live carries its dot (UI-012); a page that doesn't know draws none. */
  seriesLive?: boolean;
  children: ReactNode;
}) {
  const { signedIn, signedOut, teamName, managerId, noTeam: noTeamHere, admin } = useSignIn();
  // The server's name for the signed-in manager wins over the page's, which may be made up or not read yet.
  const shownAccount = signedOut ? null : teamName === undefined ? account : teamName;
  // Signed in with no team in this region: no name, and a Settings key in its place (spec/16; #1170).
  const noTeam = signedIn && noTeamHere === true;
  return (
    <>
      <a className="page-frame__skip" href={`#${MAIN_ID}`}>
        {WORDS.skip}
      </a>
      <TopBar active={active} account={shownAccount} managerId={managerId} accountOn={accountOn} noTeam={noTeam} admin={admin} seriesLive={seriesLive} onLogIn={onLogIn} />
      <OfflineLine />
      <div
        className={cx("page-frame", side !== undefined && "page-frame--two columns", wide && "page-frame--wide", wideSide && "page-frame--wide-side", (wideSide || stickMain) && "page-frame--stick", stackNarrow && "page-frame--stack-narrow", flush && "page-frame--flush")}
        data-screen={screen}
      >
        <main id={MAIN_ID} className="page-frame__main" tabIndex={-1}>
          {behind && active !== "rules" && <BackKey behind={behind} className="page-frame__back" />}
          {children}
        </main>
        {side !== undefined && <aside className="page-frame__side">{side}</aside>}
      </div>
      <PageFoot more={footMore} className={footClassName} />
    </>
  );
}
