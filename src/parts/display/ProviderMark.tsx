import { byFileName } from "../util/byFileName";
import { cx } from "../util/cx";
import "./ProviderMark.css";

/** Each sign-in provider's own logo, `logos/google.svg`, drawn on its key's own colour. */
const LOGOS = byFileName(import.meta.glob<string>("./logos/*.svg", { eager: true, query: "?url", import: "default" }));

/** A provider's logo on its sign-in key, unseen by a screen reader as the key names it. */
export const ProviderLogo = ({ provider, className }: { provider: string; className: string }) => <img className={className} src={LOGOS[provider.toLowerCase()]} alt="" />;

/** How an account signs in: its provider's logo on its own colour, named to a screen reader (Settings). */
export const ProviderMark = ({ provider }: { provider: string }) => (
  <span className={cx("provider-mark", `provider-mark--${provider.toLowerCase()}`)} role="img" aria-label={provider} title={provider}>
    <ProviderLogo provider={provider} className="provider-mark__logo" />
  </span>
);
