import { KOREAN } from "../../../shared/region";

/** A name's hangul, quiet beside it (`Leagues 리그`), read out as Korean; nothing in the LEC, which has no hangul (spec/16), or with none to show. */
export function Hangul({ children, className }: { children: string | null | undefined; className?: string }) {
  if (!KOREAN || !children) return null;
  return (
    <span className={className} lang="ko">
      {children}
    </span>
  );
}
