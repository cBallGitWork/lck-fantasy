#!/usr/bin/env python3
"""PreToolUse guard: talk is talk. Craig, 5 Nov 2026, on another project: "yesterday i thought id do some fun theory
crafting on scoring, and instead youve tried built it and its destroyed the project flow". So a
command that files, specs, starts or ships work (gh issue create or edit, gh pr create, ready or
merge, gh workflow run, the GitHub tool's writes, and an edit to SPEC.md or spec/) is denied unless
Craig's latest message in this session (last_prompt.py) says to act: one of GO_WORDS, as "build it",
"go ahead", "file it", "save it", "ship it", "merge it" (merge and the verbs after a yes need an object), a bare
"File" or "Save", a message opening with "yes" or with "file" or "save" and an object ("file answers"), one made only of numbered answers
("1 a\n2 b"), or a slash command, which is an instruction by itself.
Without his message on record (a cloud session, whose whole run Craig started) nothing is gated. Reads and git are never gated: a branch, a commit and a push are the session's own
and publish nothing. Stdlib only, Python 3.9+.
"""

from __future__ import annotations

import json
import re
import sys

from hook_payload import BadPayload, field, project_dir, read_payload, report
from last_prompt import state_file

GO_WORDS = re.compile(
    r"\b(build|go ahead|go for it|do it|do that|do them|do all|do both|"
    # "save" is "file" for a design: Craig's "save" before a PR was refused as talk (15 Nov 2026)
    # "the issues" too: Craig's "and go, file the issues" was refused, 18 Nov 2026 (draft-platform#2595)
    r"(file|save) (it|them|that|these|those|all|both|the rest|an issue|issues|the issues?)|"
    # "both" and "all" too: Craig's "merge both PRs" was refused, 18 Nov 2026
    # "open it" too: Craig's "open it" for a PR was refused, 2 Dec 2026
    r"ship|merge (it|them|that|this|these|those|both|all|everything|the|a|an|now|#\d+)|open (a|the) (pr|pull request)|open (it|them|that|this)\b|start (it|them|the build|building)|run it|make it|create|"
    r"sort it|set it up|set up|implement|land|label it|fix (it|that|them|those|the|this|all|everything)|"
    r"just do|get on with|crack on|carry on|proceed|"
    # a yes that names the action: Claude's own reply buttons read so (9 Nov 2026: "Yes, run the lead" was refused)
    # and an object after the newer verbs, so "yes, set pieces matter" stays talk
    # merge too needs one: Craig's "yes merge confilcts are annoying" was a go (9 Nov 2026)
    r"yes,? (do|build|go|fix|ship)|"
    r"yes,? (please,? )?(run|file|merge|start|open|add|make|set) (it|them|that|this|these|those|the|a|an))\b", re.I)
# a whole message that only says yes to Claude's "shall I file these?" (6 Nov 2026: a bare "File" was
# refused as talk, and Craig had to say "File them (this is silly)")
BARE_GO = re.compile(r"^\W*(file|save|yes|yes please|go|go on)\W*$", re.I)
# a message that opens with a go (9 Nov 2026, all refused: "file answers", "yes but multiple workflows in one
# go"): "file" and an object, unless the object is followed by a verb ("file naming is odd" is talk), or "yes"
OPENS_WITH_GO = re.compile(
    r"^\W*(?:(?:ok|okay|please|now|then|and),?\s+)?(?:yes\b|(?:file|save)\s+\w+\b(?!\s+(?:is|are|was|were|looks?|seems?|feels?)\b))", re.I)
# a message made only of numbered answers to Claude's lettered questions: "1a 2b", "1 a\n2 a", "1. a" (9 Nov 2026)
NUMBERED_ANSWERS = re.compile(r"^\s*(?:\d+\s*[.):-]?\s*[a-z]\b[\s,;.]*)+$", re.I)
SLASH_COMMAND = re.compile(r"^\s*/[a-z]")
GH_GATED = {("issue", "create"), ("issue", "edit"), ("pr", "create"), ("pr", "ready"), ("pr", "merge"),
            ("workflow", "run")}
GH = "gh"
BASH_TOOL = "Bash"
EDIT_TOOLS = {"Write", "Edit", "MultiEdit"}
GITHUB_TOOL = "mcp__github__"
GITHUB_READS = ("get_", "list_", "search_", "issue_read", "pull_request_read", "actions_get", "actions_list")
SPEC_INDEX = "SPEC.md"
SPEC_FOLDER = "spec/"
TALK = ("Craig's latest message didn't say to build, file or ship ({what}); it reads as talk, and talk stays "
        "talk (Craig, 5 Nov 2026, on another project: theory-crafting on scoring became a build and "
        "\"destroyed the project flow\"). "
        "Keep it as ideas in chat, or ask him in one line whether to build it.")


def go_said(prompt):
    return bool(GO_WORDS.search(prompt) or BARE_GO.match(prompt) or OPENS_WITH_GO.match(prompt)
                or NUMBERED_ANSWERS.match(prompt) or SLASH_COMMAND.match(prompt))


def gated_bash(command):
    """What this command does that is gated, or None."""
    words = command.split()
    for i, word in enumerate(words):
        if word == GH and tuple(words[i + 1:i + 3]) in GH_GATED:
            return f"gh {' '.join(words[i + 1:i + 3])}"
    return None


def gated(tool, tool_input):
    """What this tool call does that is gated, or None."""
    if tool == BASH_TOOL:
        return gated_bash(field(tool_input, "command", str, ""))
    if tool in EDIT_TOOLS:
        path = field(tool_input, "file_path", str, "")
        if path.endswith(SPEC_INDEX) or "/" + SPEC_FOLDER in path or path.startswith(SPEC_FOLDER):
            return f"an edit to {path}"
        return None
    if tool.startswith(GITHUB_TOOL) and not tool[len(GITHUB_TOOL):].startswith(GITHUB_READS):
        return tool[len(GITHUB_TOOL):]
    return None


def decide(payload):
    """The deny reason, or None."""
    what = gated(field(payload, "tool_name", str, ""), field(payload, "tool_input", dict, {}))
    if not what:
        return None
    try:
        prompt = state_file(field(payload, "session_id", str, "")).read_text(encoding="utf-8")
    except OSError:
        return None  # no message on record: a cloud build, or the first turn's hook didn't write
    return None if go_said(prompt) else TALK.format(what=what)


def main():
    try:
        reason = decide(read_payload())
    except BadPayload as error:
        return report(error, "the call wasn't checked against Craig's latest message")
    if reason:
        print(json.dumps({"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
