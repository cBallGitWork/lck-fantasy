import type { ReactNode } from "react";
import type { Go } from "../../paths";
import { GoLink } from "../controls/GoLink";
import { LinkGo } from "../controls/LinkGo";
import "./PageHead.css";
import { WeekStep } from "../controls/WeekArrow";

interface HeadFigure {
  label: string;
  value: ReactNode;
  /** Where the figure leads (`Highest 131 ›`). */
  go?: Go;
}

export interface WeekNav {
  label: string;
  /** The week before and after; absent where there is none. */
  prev?: Go;
  next?: Go;
}

/**
 * The page head: title and hangul (`Leagues 리그`); ‹ week ›; the key figure, its tags, and up to
 * three figures beside it in mid grey with the figure in `--text` (`Average 79  Highest 136 ›`).
 */
export function PageHead({
  title,
  hangul,
  link,
  line,
  week,
  sub,
  figure,
  tags,
  figures = [],
  children,
}: {
  title: string;
  /** The page's name in hangul, quiet beside the title; or a node of its own, as Home's team banner. */
  hangul?: ReactNode;
  /** A link on the title's line (`Price changes ›`). */
  link?: { label: string; go: Go };
  /** What else stands on the title's line, after it (Pick Team's week, deadline and views, in PageHead.css's classes for them). */
  line?: ReactNode;
  week?: WeekNav;
  /** A plain line under the title, where there are no week arrows (`Split 1 Week 4`). */
  sub?: ReactNode;
  /** The page's one key figure, 44px. */
  figure?: ReactNode;
  tags?: ReactNode;
  figures?: HeadFigure[];
  /** Anything that sits under the head, such as the live bar. */
  children?: ReactNode;
}) {
  if (figures.length > 3) throw new Error(`PageHead takes up to three figures, not ${figures.length}`);
  return (
    <header className="page-head">
      <div className="page-head__title-line">
        <h1 className="page-head__title">
          {title}
          {typeof hangul === "string"
            ? hangul && (
                <span className="page-head__hangul" lang="ko">
                  {hangul}
                </span>
              )
            : hangul}
        </h1>
        {link && <LinkGo go={link.go}>{link.label}</LinkGo>}
        {line}
      </div>
      {week && (
        <WeekStep prev={week.prev} next={week.next} className="page-head__week">
          {week.label}
        </WeekStep>
      )}
      {sub !== undefined && <div className="page-head__sub">{sub}</div>}
      {(figure !== undefined || tags !== undefined || figures.length > 0) && (
        <div className="page-head__key-line">
          {figure !== undefined && <b className="page-head__figure num">{figure}</b>}
          {tags}
          {figures.length > 0 && (
            <span className="page-head__figures">
              {figures.map((f) => {
                // One span, so the link's flex keeps the space between the word and the figure.
                const body = (
                  <span>
                    {f.label} <b className="num">{f.value}</b>
                  </span>
                );
                return f.go ? (
                  <GoLink key={f.label} className="page-head__fig page-head__fig--link" go={f.go}>
                    {body}
                    <i>›</i>
                  </GoLink>
                ) : (
                  <span key={f.label} className="page-head__fig">
                    {body}
                  </span>
                );
              })}
            </span>
          )}
        </div>
      )}
      {children}
    </header>
  );
}
