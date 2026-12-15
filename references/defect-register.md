# The defect register: file 04

`04-defect-register.md` lists confirmed defects in code that is already built. A defect is code that breaks a rule its feature already has, or is plainly a bug: fixing it changes no rule (CONVENTIONS §2). Something missing is a gap, not a defect.

## How it is made

1. Collect leads: the "surprising code" and defect lines of every writer's report, and anything the reviewer found.
2. Open each lead in the code before recording it. Keep a working ledger outside the set (lead, where, verdict, why), so the register only holds what held up.
3. Record what the code was read at: the commit of each repository and branch, or the date and "no git" when there is none.
4. Class each defect, give it a fix wave by the rule below, and name exactly one feature. If the code belongs to no feature in the catalogue, the catalogue is missing a built feature: the conductor adds it (status from the code, with its own file) before the defect is recorded. Never file a defect under a feature that does not own the code.
5. Check by script: numbering is continuous, every entry has all fields, the summary counts equal the table and the entries, every feature code exists. Then run `--check`.

The register is best written by its own session (or its own pass when working alone), after the feature files, so the writer looks at the code fresh rather than through the PRDs.

## Classes

| Class | Meaning |
| --- | --- |
| A | Says something untrue to a user |
| B | Exposes data a user should not see |
| C | Wrong behaviour |
| D | Wording or cosmetic |
| S | Security or release risk that stays inside the system (a secret in the code, an unsafe deploy step) |

The line between B and S: if a user of the product ends up seeing the data, it is B; if the weakness stays inside, it is S.

## Fix waves

- Class A and B go in wave 1. A class A or B defect in a wave 0 feature moves the feature out of wave 0: its status becomes `partial` and it gains a "(new)" rule.
- Class S goes with the first release and is flagged to the owner at once if it is already live.
- Class C goes in the owning feature's wave; a defect in a wave 0 feature, or one that cannot wait, is a small fix on its own in an earlier wave.
- Class D goes in wave 2 or later, unless a new rule in an earlier feature covers it.

## Layout

```markdown
# 04 Defect register

Date. What this file is. Code read: my-app at `1a2b3c4`.

## Summary

Counts by class, the rule for fix waves, and the five defects that matter most, each in two sentences.

## Summary table

| Code | Title | Feature | Class | Fix wave |
| --- | --- | --- | --- | --- |
| DEF-01 | Cancel link shows for bookings that already started | BKG-03 | C | 1 |

## BKG: Bookings

### DEF-01 Cancel link shows for bookings that already started

- **Feature:** BKG-03
- **Where:** `src/components/BookingRow.tsx:57`
- **What the code does:** the link is shown for every booking, and the server then refuses with a 500 error.
- **What it should do:** the link shows only for bookings that have not started; the server answers 409 with a message.
- **Class:** C, wrong behaviour
- **Fix wave:** 1
- **Size:** S

## Added after the first pass

## Reported but not confirmed

- A lead, why it did not hold, with `path:line`.

## Not checked

- A lead nobody could check, and what checking it needs.
```

What the tools read:

- An entry is a heading `### DEF-nn Title`; its **Feature** line must name exactly one catalogue feature.
- Every summary-table row needs an entry; an entry missing from the table is a warning.
- A `DEF` code cited in a feature file must exist here. The page lists each feature's defects under its heading.
- Codes are permanent. A defect found later takes the next number and goes under "Added after the first pass" if the groups are already numbered.
- When a feature is merged with a fix, list the code under that feature's `defects_fixed` in `build-status.json`; the register itself keeps the entry.
