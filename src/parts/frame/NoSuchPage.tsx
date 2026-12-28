import type { Go } from "../../paths";
import { ArrowLink } from "../controls/ArrowLink";
import { Empty } from "../display/States";
import { PageFrame } from "./PageFrame";
import type { TopBarItem } from "./TopBar";

/** An address that names nothing (`/player/nobody`, `/points/99`): the page's frame, one line saying so, and one link on where there is one. */
export function NoSuchPage({
  screen,
  active,
  account,
  title,
  go,
  word,
}: {
  /** The screen's folder name, as PageFrame's. */
  screen: string;
  active?: TopBarItem;
  account: string | null;
  title: string;
  /** Where the link goes; none, no link. */
  go?: Go;
  /** The link's word: `Stats ›`. */
  word?: string;
}) {
  return (
    <PageFrame screen={screen} active={active} account={account}>
      <Empty wholePage title={title}>
        {go && <ArrowLink go={go}>{word}</ArrowLink>}
      </Empty>
    </PageFrame>
  );
}
