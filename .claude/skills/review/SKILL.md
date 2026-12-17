---
name: review
description: Reviews a pull request or the current changes of the gamedev-organizer project with the built-in code-review skill and reports the findings briefly in German, each with a proposed fix. Use it when the user types /review, or asks in German for a review ("review PR 3", "schau dir den PR an", "prüf meine Änderungen").
---

# Review

Runs the built-in review and turns its findings into a short German report, so the user can decide what to fix.

## 1. Run the review

Invoke the skill `code-review` with the user's arguments passed through unchanged: a PR number, branch or path, and options such as a level (`low` ... `xhigh`) or `--comment`. With no arguments it reviews the current diff. Do not pick `max` or `ultra` yourself; only the user does.

If the user asked to post the findings to GitHub (`--comment`), the comments there stay in English like the rest of the repo; only the report in the chat is German.

## 2. Report in German

Keep it short: say what was found, not how the review worked.

~~~markdown
# Review: <PR #N or "aktuelle Änderungen"> – <N> Fund(e)

1. **<Short title>** ([file.ts:73](path#L73))
   <One or two sentences: what goes wrong, and when.>
   *Vorschlag:* <the fix in one line>.

Soll ich <1 / alle / keinen> beheben?
~~~

- Order by severity, most severe first.
- Say whether a finding is new in this change or was there before, if the review says so.
- With no findings: one line saying so, and what was reviewed.

## 3. Fix only on request

Stop after the report. When the user says which findings to fix:

- Fix them on the branch under review, each with a test that fails without the fix (check this by undoing the fix briefly).
- Run the checks from the `feature-step` skill's "Verify" section for the parts you touched.
- Report in two or three lines and give the commit command. Do not commit; the user does.
