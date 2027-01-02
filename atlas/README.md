# visual-design-bible: how it works

Mapped at 2027-01-02 from commit 4ba71b8 by Atlas 1.28.0.

## What this is

4 parts, mostly JavaScript (1 file). Work enters through 2 doors; the busiest is Atlas, which reaches 2 parts.

## What changed since 2027-01-01 (01e6bba)

- Atlas's push trigger no longer names `**/*.md`.
- Atlas now also runs scripts/check-specs.mjs.
- DESIGN_BIBLE_TEMPLATE.md is now read by scripts/check-specs.mjs.
- HANDOFF.md is now read by scripts/check-specs.mjs.
- scripts is a new part, drawn from `scripts/**`.
- 1 file added and 3 changed content, across 3 parts.

## What comes in

1. **Atlas.** On a pull request to main; on a push to main; or by hand. Runs scripts/check-specs.mjs. On a pull request, it also runs .githooks/pre-commit.
2. **OpenSSF Scorecard.** On a `branch_protection_rule` event; on a schedule (`23 10 * * 3`), Wednesday at 10:23 UTC; or by hand. Runs no file this map can see.

## What happens through Atlas

1. The workflow runs scripts/check-specs.mjs in scripts.
2. On a pull request, it also runs .githooks/pre-commit.

## Who reads the results

Atlas writes nothing this map can see.

## The other doors

**OpenSSF Scorecard** runs no file this map can see and uploads a SARIF report to code scanning.

## What breaks what

No part is imported by another part, and no part sits on the path of two doors.

## What tends to change together

No two source files changed together often enough to name.

Window: 180 days; a pair counts from 3 shared commits, since the window holds fewer than 30 qualifying commits.

## What no test touches

No test files were found by name.

## Written but never read

No place this map can see is written, so none goes unread.

## Helpers that look duplicated

No two parts export a helper that looks alike.

## Generated, never hand-edited

Nothing in this repository writes to a tracked place this map can see.

## Hand-authored

People write .githooks/, .github/, the repository root and scripts/. Nothing in this repository writes to them.

## Where to start

Atlas reaches .githooks (1 file) and scripts (1 file), but no file it runs leads on into code this map can follow, so there is no path of files to read in order.

## What this map cannot see

- 3 reads use paths built at run time and are not named here.
- Statistics confidence is low: fewer than 30 qualifying commits in the window, and fewer than 25 source files reach 10 revisions.

Regenerate with `npx --yes @dogfood-lab/atlas map`.
