import { byFileName } from "../../parts";

/** Each sign-in provider's own logo, `logos/google.svg`, drawn on its key's own colour. */
const LOGOS = byFileName(import.meta.glob<string>("./logos/*.svg", { eager: true, query: "?url", import: "default" }));

/** A provider's logo on its sign-in key, unseen by a screen reader as the key names it. */
export const ProviderLogo = ({ provider }: { provider: string }) => <img className="pick-team-signed-out__sign-up-logo" src={LOGOS[provider.toLowerCase()]} alt="" />;
