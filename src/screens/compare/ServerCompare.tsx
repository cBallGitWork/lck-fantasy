import { useState } from "react";
import { Loading, LoadingPage, NoSuchPage, PageFrame, useBackToOpener } from "../../parts";
import { cardGo, PATHS, SCREEN_NAME } from "../../paths";
import { useCardReads } from "../../server/useCard";
import { CompareHead, CompareSheet } from "./Head";
import { HeadToHead } from "./HeadToHead";
import { PickSecond } from "./PickSecond";
import { canFace } from "./rules";
import { comparePlayerOf, searchRowsOf } from "./server";
import { WORDS } from "./words";

/** Compare on the server (#894): any two priced players, or two coaches, open to a visitor. The address holds the second;
 *  with none, or one the first can't face, the search. An id naming nobody says so (Craig, 8 Dec 2026). */
export function ServerCompare({ id, secondId, onPick }: { id: string; secondId?: string; onPick: (second: { id: string }) => void }) {
  const first = useCardReads(id);
  const other = useCardReads(secondId ?? "");
  const [changing, setChanging] = useState(false);
  const [picked, setPicked] = useState(false);
  const back = useBackToOpener(cardGo(id, first.state === "found" && first.pick.role === "coach"));
  if (first.state === "none") return <NoSuchPage screen="compare" account={first.account} title={WORDS.noSuchPlayer} go={{ to: PATHS.stats }} word={SCREEN_NAME.stats} />;
  if (first.state === "loading") return <LoadingPage page="compare" account={first.account} />;
  const left = comparePlayerOf(first);
  const named = other.state === "found" ? comparePlayerOf(other) : null;
  const right = !changing && named && canFace(left, named) ? named : null;
  const waiting = !changing && secondId !== undefined && other.state === "loading";
  return (
    <PageFrame screen="compare" account={first.account}>
      <CompareSheet left={left} right={right} backOnChange={picked} onChange={() => setChanging(true)} onClose={back}>
        {right ? (
          <HeadToHead left={left} right={right} />
        ) : waiting ? (
          <>
            <CompareHead left={left} right={null} />
            <Loading />
          </>
        ) : (
          <PickSecond
            first={left}
            rows={searchRowsOf(first)}
            canPick={everyone}
            onPick={(second) => {
              setChanging(false);
              setPicked(true);
              onPick({ id: second });
            }}
          />
        )}
      </CompareSheet>
    </PageFrame>
  );
}

/** Every row can be picked: the server has everyone's figures. */
const everyone = () => true;
