import type { ReactNode } from "react";
import { Columns, PageFrame, PageHead, SideSponsor } from "../../parts";
import "./leagues.css";
import { WORDS } from "./words";

/** The page: `Leagues 리그` over both columns, the open league, then your leagues, the sponsor and its note in the side column on the right. */
export function LeaguesPage({ account, list, children }: { account: string | null; list: ReactNode; children: ReactNode }) {
  return (
    <PageFrame screen="leagues" active="leagues" account={account} sponsorNoted>
      <PageHead title={WORDS.title} hangul={WORDS.hangul} />
      <Columns className="leagues">
        <div className="leagues__main">{children}</div>
        <aside className="leagues__side">
          {list}
          <SideSponsor />
        </aside>
      </Columns>
    </PageFrame>
  );
}
