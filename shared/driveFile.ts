// A Google Drive file as an admin pastes it, its link or its id: read by the page and the server alike.

/** A file's id alone: letters, digits, - and _, and far longer than any word typed by mistake. */
const FILE_ID = /^[\w-]{25,}$/;

/** A file's link, its id in the path (`/file/d/<id>/view`) or after the `?` (`?id=<id>`). */
const FILE_LINK = /^(?:https?:\/\/)?drive(?:\.usercontent)?\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/([\w-]+)|[^?#]*\?(?:[^#]*&)?id=([\w-]+))/i;

/** The Drive file's id, from its id or its link; null for anything else, such as a folder's link. */
export function driveFileId(pasted: string): string | null {
  const text = pasted.trim();
  const [, inPath, inQuery] = FILE_LINK.exec(text) ?? [];
  const id = inPath ?? inQuery ?? text;
  return FILE_ID.test(id) ? id : null;
}
