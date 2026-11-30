import "./NewsFlag.css";

/** The yellow warning triangle, as the picture draws it, where the page places it with `className`: a tile's role strip, Home's warning row. */
export function NewsFlag({ flag, className }: { flag: string; className: string }) {
  return (
    <span className={className} role="img" aria-label={flag} title={flag}>
      <svg className="news-flag__icon" viewBox="0 0 16 16" aria-hidden="true">
        <path className="news-flag__sign" d="M8 1.5 15 14.5H1z" strokeWidth="1" strokeLinejoin="round" />
        <rect className="news-flag__mark" x="7.25" y="5.5" width="1.5" height="5" />
        <rect className="news-flag__mark" x="7.25" y="11.5" width="1.5" height="1.5" />
      </svg>
    </span>
  );
}
