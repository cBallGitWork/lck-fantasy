import { bestOfWords, SectionHead } from "../../parts";
import type { HubRounds } from "./types";
import { starts as startsWords, WORDS } from "./words";

/** Fixtures of a stage not yet started: when it starts and its series length, then its matches by round, each with
 *  its day and time once they are out (spec/12, LCK hub; Craig, 31 Dec 2026). */
export function Rounds({ starts, rounds: { bestOf, matches } }: { starts: string; rounds: HubRounds }) {
  return (
    <section>
      <SectionHead className="lck-hub__title" noteClass="lck-hub__note" note={bestOfWords(bestOf)}>
        {startsWords(starts)}
      </SectionHead>
      <ul>
        {matches.map(({ round, day, local }, i) => (
          <li key={i} className="lck-hub__round">
            <b>{round}</b>
            <span>{day ?? WORDS.noDay}</span>
            <span className="num">{local}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
