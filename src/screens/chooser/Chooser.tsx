import { LOG_IN, Logo, PageFoot } from "../../parts";
import { PRODUCT } from "../../paths";
import "./chooser.css";
import { Hero } from "./Hero";
import { NEAR, type HomeRegions } from "./regions";
import { Steps } from "./Steps";
import { Weeks } from "./Weeks";

export interface ChooserProps {
  regions: HomeRegions;
  onLogIn: () => void;
}

/**
 * The home page at bare flol.gg (spec/16, One account, two regions; docs/design/approved/home-page/): what Flol is, the LCK and
 * the LEC side by side with a key each, how it works in three steps, and each league's week. Its title, steps and keys never
 * wait for the server. The page is in no region, so its links load each region's own pages, the foot's the site's first's.
 */
export function Chooser({ regions, onLogIn }: ChooserProps) {
  return (
    <div className="chooser" data-screen="chooser">
      <nav className="chooser__top" aria-label={PRODUCT}>
        <Logo />
        <button type="button" className="chooser__log-in arrow-link key-bare hit-target" onClick={onLogIn}>
          {LOG_IN}
        </button>
      </nav>
      <main id="main" tabIndex={-1}>
        <Hero reads={regions} />
        <Steps />
        <Weeks reads={regions} />
      </main>
      <PageFoot region={NEAR.address} className="chooser__foot" />
    </div>
  );
}
