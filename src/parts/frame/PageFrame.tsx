import type { ReactNode } from "react";
import { PATHS, SCREEN_NAME } from "../../paths";
import { GoLink } from "../controls/GoLink";
import "./Columns.css";
import { cx } from "../util/cx";
import { useOnline } from "../util/online";
import { useSignIn } from "../util/signIn";
import { RIOT_NOTICE, WORDS } from "../words";
import "./PageFrame.css";
import { SponsorNote } from "./SponsorNote";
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

/** The foot's links, on every page: Help beside Privacy and Terms (spec/12, Help). */
const FOOT_LINKS = ["help", "privacy", "terms"] as const;

/**
 * `Skip to content` (unseen until focused), the top bar, then the page: the main column and, when
 * given, the 360px side column, 32px apart. The side column is on the right on every page. The
 * columns are Columns.css's. Every page's foot carries Riot's notice, after `All sponsors are made up.`
 * unless the page says it already: the top bar's `presented by` is an ad on every page (spec/13).
 */
export function PageFrame({
  screen,
  active,
  account,
  side,
  wideSide,
  stickMain,
  stackNarrow,
  sponsorNoted,
  seriesLive,
  onLogIn,
  children,
}: {
  /** A visitor's `Log in ›` opens the page's own sheet (TopBar). */
  onLogIn?: () => void;
  /** The screen's folder name (`src/screens/<screen>`), marked on the page for tests. */
  screen: string;
  active?: TopBarItem;
  /** The account menu's team name; null for a visitor, as it is for anyone known signed out. On a
   *  deployment every page shows the server's name for the signed-in manager instead (`useSignIn`). */
  account: string | null;
  side?: ReactNode;
  /** Transfers' frame: a 424 side column, and the main column kept on screen while the side scrolls (approved/transfers/). */
  wideSide?: boolean;
  /** The main column kept on screen while the side scrolls (Points, approved/points/; Transfers, with `wideSide`). */
  stickMain?: boolean;
  /** One column, the side under the main, already on a window narrower than the top bar, as 200% zoom on a desk (Pick Team, Transfers). */
  stackNarrow?: boolean;
  /** The page ends its own sponsor slot with `All sponsors are made up.` (SideSponsor, SponsorNote), so the foot doesn't repeat it. */
  sponsorNoted?: boolean;
  /** A series is live now, so the top bar's Live carries its dot (UI-012); a page that doesn't know draws none. */
  seriesLive?: boolean;
  children: ReactNode;
}) {
  const { signedOut, teamName, admin } = useSignIn();
  // The server's name for the signed-in manager wins over the page's, which may be made up or not read yet.
  const shownAccount = signedOut ? null : teamName === undefined ? account : teamName;
  return (
    <>
      <a className="page-frame__skip" href={`#${MAIN_ID}`}>
        {WORDS.skip}
      </a>
      <TopBar active={active} account={shownAccount} admin={admin} seriesLive={seriesLive} onLogIn={onLogIn} />
      <OfflineLine />
      <div
        className={cx("page-frame", side !== undefined && "page-frame--two columns", wideSide && "page-frame--wide-side", (wideSide || stickMain) && "page-frame--stick", stackNarrow && "page-frame--stack-narrow")}
        data-screen={screen}
      >
        <main id={MAIN_ID} className="page-frame__main" tabIndex={-1}>
          {children}
        </main>
        {side !== undefined && <aside className="page-frame__side">{side}</aside>}
      </div>
      <footer className="page-frame__foot quiet">
        <nav className="page-frame__foot-links" aria-label={WORDS.foot}>
          {FOOT_LINKS.map((key) => (
            <GoLink key={key} go={{ to: PATHS[key] }} className="page-frame__foot-link">
              {SCREEN_NAME[key]}
            </GoLink>
          ))}
        </nav>
        {!sponsorNoted && <SponsorNote />}
        <p>{RIOT_NOTICE}</p>
      </footer>
    </>
  );
}
