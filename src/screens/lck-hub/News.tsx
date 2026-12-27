import { ArrowLink, Placeholder, SectionHead } from "../../parts";
import type { HubNews } from "./types";
import { moreOn, WORDS } from "./words";

/**
 * News (approved/lck-hub/, What binds 7 and 16): `News` on a band with its source opposite; the source's latest
 * headlines as ruled rows, each a small 16:9 picture, the headline, and under it the date with ↗, linking out; then
 * `More on <source> ↗`.
 */
export function News({ news }: { news: HubNews }) {
  return (
    <aside className="lck-hub__news">
      <SectionHead band className="lck-hub__news-head" noteClass="lck-hub__note" note={news.source}>
        {WORDS.news}
      </SectionHead>
      {news.headlines.map((h) => (
        <a key={h.headline} className="lck-hub__story" href={h.url} target="_blank" rel="noreferrer">
          <span className="lck-hub__thumb">
            <Placeholder word={WORDS.photo} fill />
          </span>
          <span>
            <b className="lck-hub__headline hover-line">{h.headline}</b>
            <span className="lck-hub__story-date">{h.date} ↗</span>
          </span>
        </a>
      ))}
      <div className="lck-hub__more">
        <ArrowLink out={news.moreUrl}>{moreOn(news.source)}</ArrowLink>
      </div>
    </aside>
  );
}
