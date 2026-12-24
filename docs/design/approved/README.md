# docs/design/approved

One folder per screen with the picture Craig approved. An approved picture binds the layout.

Most screens are built from these on made-up data; each screen's README says what is still a placeholder.

## The look of 24 Dec 2026

Sixteen pages were redrawn in one look and approved together (Craig, 24 Dec 2026, "All pages are right";
[plate.md](../plate.md)). In each of their folders:

- `1440.png` is the LCK at 1440, `1440-lec.png` the LEC, `390.png` and `390-lec.png` the phone. An extra
  state is named the same way (`1440-stats.png`, `390-first-lec.png`).
- `page.html` is the pictures' source. It loads [shared.js](shared.js), the look's one made-up season,
  and draws the LEC with `?r=lec`.
- The pictures and sources from before this look are still there, listed in the folder's README under
  `Drawn before the reskin`. Their facts hold; their look and layout are the new picture's when that state
  is built.

Home and Pick Team are the two pages every part is copied from. The round's working papers (the looks that
lost, the fix lists, the reviewers' findings) are in
[proposals/2026-12-23-reskin/](../proposals/2026-12-23-reskin/).
