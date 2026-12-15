# Product PRD, summary and release plan: README, 00 and 05

## `README.md`: the product PRD

The entry point for builders. It points to the detailed files and does not repeat them.

1. A table of the set's files and what each holds.
2. What the product is (one paragraph).
3. Goals and how success is measured (point to `00` §3 and §4).
4. Who it is for (point to `01`).
5. What exists today and what is missing (counts from `03`, the top gaps from `02`).
6. Scope: in and out.
7. Product rules (point to CONVENTIONS §6).
8. Non-functional needs: performance, security, privacy, accessibility, languages, operations. Each one testable and sourced.
9. Architecture: the parts and how they talk, with `path:line`.
10. Release plan (point to `05`).
11. Setup items `SET-nn`: things outside the code that must exist before a release (a mail sender, a domain, a backup schedule), with who supplies them.
12. Open decisions: the `DEC` codes with a one-line question each, as in `03`.
13. Risks.
14. Known defects (point to `04`).
15. How to use this set: reading order, the index and the reading page, how to pick up one feature, how codes work.

## `00-summary.md`: two pages for readers who are not building

```markdown
# <Product> in two pages

For readers who are not building. The full product PRD is README.md; the releases are in 05-release-plan.md.

## 1. What it is
## 2. Who it serves        (a table: who, what they get, with PER and feature codes)
## 3. Goals                (three to five, lettered (a), (b) …)
## 4. Success measures     (a table: goal, measure, how it is counted, first target)
## 5. Where it stands

<!-- status-counts -->

One sentence saying the counts come from build-status.json each time the page is built.

## 6. The decisions that hold up the most   (a table: decision, what waits on it)
## 7. What it will never do                 (the product rules in plain words)
```

Rules:

- **Success measures are counted from data the product stores** (name the table or log), or from a stated outside source. No invented targets: where no rule or decision sets one, write "Baseline: measure for the first months, then the owner sets a target", and add a `DEC` for the owner to confirm the measures.
- **If the product stores nothing a measure could be counted from**, say so in the "How it is counted" cell, name what would have to be recorded, and either make that a rule in the feature concerned or a `DEC` for the owner. Do not propose a measure nobody can count.
- The `<!-- status-counts -->` marker is required; the page replaces it with counts by build state. Never type status counts by hand.
- Cite features and decisions by code only; never cite a rule or done-when number here (the check fails on it).

## `05-release-plan.md`: what reaches people, and when

```markdown
# Release plan

What a release is (by content and entry conditions, not by date unless the owner gave one). How it relates to the build waves.

## How to read this plan

- A feature belongs to the release in which its result first reaches real users.
- Every catalogue feature is on exactly one `Features:` line, or under "Later"; `--check` enforces it.
- What "released" means (for example: live at the public address with this release's switches set).
- Switches: settings that turn a part on or off without new code; names only, never values.

## Release 1: <name>

**Result.** What people can do once it is out, in two or three sentences.

Features: BKG-01, BKG-02, BKG-03, ACC-01

**Before going live.** A numbered list: setup items, settings by name, people who must be named, legal reads.

**Owner decisions that block it.** DEC codes; and those that have a default to go live on.

**Switches.** On and off at release.

**Released means.** An observable test that the release is out.

## Later

Features: ADM-04
```

Rules:

- `Features:` starts a line, followed by codes separated by commas. Only these lines count as membership; codes mentioned elsewhere in a section are free text.
- Put a feature in the release where its result reaches users, even if its code ships earlier and sits switched off.
- A feature blocked by an owner decision stays in the release it belongs to, with the decision under "Owner decisions that block it", as long as its recommended default could ship. Move it to a later release only when no default can ship (the decision is legal, money or a third party), and say so.
- The check warns when a feature depends on one placed in a later release that is not merged yet.
- No dates the owner did not give. A due date for the build goes in `build-status.json` as `target`.
