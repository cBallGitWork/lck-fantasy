import { byFileName } from "../util/byFileName";
import { cx } from "../util/cx";
import "./Flag.css";

/** Each country's flag, held as data (`data/flags/<country>.svg`), keyed by its file name. */
const FLAGS = byFileName(import.meta.glob<string>("../../../data/flags/*.svg", { eager: true, query: "?url", import: "default" }));

/** A country's file name: `United Kingdom` is `united-kingdom`, `Türkiye` is `turkiye`. */
const fileOf = (country: string) =>
  country
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, "-");

/** A country's flag (plate.md, A flag): flat, 3:2, a faint light edge, named on hover and to a screen reader; a dashed box
 *  where none is drawn yet. The page gives it its width. */
export function Flag({ country, className }: { country: string; className?: string }) {
  const url = FLAGS[fileOf(country)];
  return (
    <span className={cx("flag", !url && "flag--none", className)} role="img" aria-label={country} title={country}>
      {url && <img className="flag__art" src={url} alt="" />}
    </span>
  );
}
