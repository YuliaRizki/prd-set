# The feature catalogue and open decisions: file 03

`03-feature-catalogue.md` is the source of truth for every feature's code, name, status, priority, size, wave and dependencies, and for the open decisions. Feature files copy their frontmatter from it; the check fails when they differ.

## Layout

```markdown
# 03 Feature catalogue (locked YYYY-MM-DD)

Date, who locked it, and one line per later amendment.

## How to read this file

- One table per module (CONVENTIONS §2). Together they cover every feature that exists today and every feature needed to close a gap.
- Status, priority, size, wave: as in CONVENTIONS §3, and any project-specific reading of them.
- Descriptions are one line: the outcome, plus the key constraint a writer must not miss. "Judgement" marks proposals no research states.

## 1. BKG: Bookings

| Code | Name | Description | Status | Pri | Wave | Size | Personas | Scenarios | Gaps | Depends on | Decisions |
|---|---|---|---|---|---|---|---|---|---|---|---|
| BKG-01 | Room list | Rooms with size and free slots (`src/pages/rooms.tsx`). | built | P1 | 0 | S | PER-01 | SCN-01 | — | — | — |
| BKG-03 | Member cancels a booking | A member cancels their own booking up to a cut-off; the slot frees at once. | missing | P1 | 1 | M | PER-01 | SCN-01 | GAP-01 | ACC-01 | DEC-01 |

## n. Counts
## n+1. Dependency check
## n+2. Release order (waves)
## n+3. Open decisions
## n+4. Notes for PRD writers
```

### The feature table

- The tools find a feature table by its header row. Required columns: **Code, Name, Status, Pri** (or Priority), **Wave, Size, Personas, Scenarios, Gaps, Depends on, Decisions**. Optional: **Description**, **Released** (`yes` or `no`) and **Repos**. Column order is free.
- Leave out **Released** and **Repos** when the project has one repository and no unreleased branch; the frontmatter then leaves out `released` and `repos` too. Include them when work spans repositories or sits on a branch not yet released.
- Empty lists are written `—`. Lists are comma-separated codes.
- A feature row's Code must use a module from the CONVENTIONS modules table.

### Counts

A table by module and status, one by priority, and one by wave with status and priority columns. Never type them from memory: `node docs/prd/tools/build-index.mjs` writes counts by module and status and one table per wave into `INDEX.md`, so copy from there (or count with a short script) and recount after every amendment.

### Dependency check

State what was checked and when: every dependency exists, no cycle, no dependency on a later wave, no P0 feature depends on a lower-priority unbuilt feature, the waves section lists every non-zero-wave feature once, every gap is closed in wave 1 or later. Then list, dated, every change made after the lock and why. Name the chains worth knowing (`BKG-03` → `ACC-01`).

### Release order (waves)

One paragraph per wave: its name, its features in build order ("ACC-01, then BKG-03"), and the reasoning. Wave 0 is everything built, released and with no rule left to build. Waves order the building; the release plan (`05`) orders what reaches people, and the two may differ.

## Open decisions

One table. The tools read rows whose first cell is a `DEC-nn` code; the columns are found by header.

```markdown
## 18. Open decisions

Each has a recommended default that the build can proceed on (CONVENTIONS §7).

| Code | Question | Options | Recommended default | Features |
|---|---|---|---|---|
| DEC-01 | How long before a booking can a member still cancel? | A: any time before it starts. B: up to 2 hours before. | A until the owner sets a cut-off, because no research gives a number. | BKG-03 |
```

Rules:

- A question only the owner can answer: business, legal, money, a number no source gives, a direction between two designs.
- Every decision has a **recommended default** with its reason, so building never waits. The tracker's `needs_owner` lists the ones that block a release.
- A decided question stays in the table with "Decided YYYY-MM-DD: B" at the start of its default, and the features change to match.
- Codes are never reused. New decisions take the next number, with a dated line saying when they were added.
- The heading must start `## Open decisions` (a number before it is fine): the reading page shows that section on its own.

## Notes for PRD writers

The rules most often at stake in this project, which features own shared mechanisms, and the reminder that writers report and never change catalogue values or create codes.
