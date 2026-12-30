import type { ReactNode } from "react";
import { Hint, HINTS } from "../parts";
import type { WeeksAhead } from "./PlayerTable";
import "./PhoneWeeks.css";

/** Over a phone's lineup: its `Fixtures` choice, and while the next weeks show, their heads over the rows' own columns. */
export const PhoneWeeks = ({ week, ahead, tool }: { week: string; ahead?: WeeksAhead; tool?: ReactNode }) => (
  <>
    {tool && <div className="phone-weeks">{tool}</div>}
    {ahead && (
      <div className="phone-weeks__heads">
        {[week, ...ahead.weeks.map(({ head }) => head)].map((head) => (
          <Hint key={head} line={HINTS.difficulty}>
            {head}
          </Hint>
        ))}
      </div>
    )}
  </>
);
