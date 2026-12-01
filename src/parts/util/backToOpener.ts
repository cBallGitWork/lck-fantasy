import { useRouter } from "@tanstack/react-router";

/** A page drawn over the page that opened it (a card): ✕ goes back to that page, whichever it was (plate.md, Modal). */
export function useBackToOpener(): () => void {
  const router = useRouter();
  return () => router.history.back();
}
