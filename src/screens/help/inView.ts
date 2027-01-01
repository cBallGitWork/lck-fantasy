import { useEffect, useState } from "react";

/** Brings a place on the page to the top of the window, clear of the phone's picker (its `scroll-margin-top`). */
export const bringToView = (id: string) => document.getElementById(id)?.scrollIntoView();

/** How far down the window a section's top has come, as a share of its height, when it becomes the one in view. */
const READING_LINE = 1 / 8;

/** The section being read: the last whose top has passed the reading line, or the page's last once there is no more to scroll. */
export function sectionAt(tops: readonly { id: string; top: number }[], line: number, atEnd: boolean): string {
  const passed = atEnd ? tops : tops.filter(({ top }) => top <= line);
  return (passed.at(-1) ?? tops[0])?.id ?? "";
}

/** Which of these sections is in view, followed as the page scrolls while `on`. */
export function useSectionInView(ids: readonly string[], on: boolean): string {
  const [section, setSection] = useState(ids[0] ?? "");
  useEffect(() => {
    if (!on) return;
    const look = () => {
      const tops = ids.flatMap((id) => {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        return top === undefined ? [] : [{ id, top }];
      });
      const page = document.documentElement;
      const scrolls = page.scrollHeight > window.innerHeight;
      if (tops.length) setSection(sectionAt(tops, window.innerHeight * READING_LINE, scrolls && Math.ceil(window.scrollY + window.innerHeight) >= page.scrollHeight));
    };
    look();
    window.addEventListener("scroll", look, { passive: true });
    window.addEventListener("resize", look);
    return () => {
      window.removeEventListener("scroll", look);
      window.removeEventListener("resize", look);
    };
  }, [ids, on]);
  return section;
}
