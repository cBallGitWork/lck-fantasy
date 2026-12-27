import { describe, expect, test } from "vitest";
import { driveFileId } from "./driveFile";

const ID = "1hnpbrUpBMS1TZI7IovfpKeZfWJH1Aptm";

describe("a Drive file as pasted", () => {
  test.each([
    ["its id", ID],
    ["its id with space round it", `  ${ID}\n`],
    ["its page's link", `https://drive.google.com/file/d/${ID}/view?usp=sharing`],
    ["a link with no https", `drive.google.com/file/d/${ID}`],
    ["a second account's link", `https://drive.google.com/file/u/1/d/${ID}/edit`],
    ["an open link", `https://drive.google.com/open?usp=drive_fs&id=${ID}`],
    ["its download", `https://drive.usercontent.google.com/download?id=${ID}&confirm=t`],
  ])("%s gives the id", (_, pasted) => expect(driveFileId(pasted)).toBe(ID));

  test.each([
    ["nothing", " "],
    ["a word", "2027"],
    ["a folder's link", `https://drive.google.com/drive/folders/${ID}`],
    ["another site's link", `https://example.com/file/d/${ID}/view`],
    ["a site named to look like Drive", `https://drive.google.com.example.com/file/d/${ID}`],
    ["a link with its id cut short", "https://drive.google.com/file/d/1hnp/view"],
  ])("%s gives none", (_, pasted) => expect(driveFileId(pasted)).toBeNull());
});
