# PRD conventions

Every file in this PRD folder follows this page. If something here is unclear, ask the conductor before writing; do not invent a variant. Two sections are this project's own and are filled in when the set starts: the modules (§2) and the product rules (§6).

## 1. What the set contains

| Path | What it is |
| --- | --- |
| `00-summary.md` | Two pages for readers who are not building: what the product is, its goals and success measures, where the build stands, the decisions that hold up the most, what it will never do. Its status counts are generated from `build-status.json` when `prd.html` is built |
| `README.md` | The product PRD: goals, users, scope, product rules, non-functional needs, setup items, open decisions, risks, how to use the set |
| `05-release-plan.md` | The releases: contents, entry conditions, blocking decisions and switches. Every catalogue feature is on exactly one `Features:` line; `build-index.mjs --check` checks it |
| `01-users-and-scenarios.md` | Personas (`PER-nn`) and real-life scenarios (`SCN-nn`), each scenario step marked by what the product does today |
| `02-gap-analysis.md` | Gaps (`GAP-nn`), each tied to a scenario dead end or a benchmark |
| `03-feature-catalogue.md` | The locked feature list: one row per feature, plus the open decisions (`DEC-nn`) and the release waves. The source of truth for every feature's code, name, status, priority, size, wave and dependencies |
| `04-defect-register.md` | Confirmed defects in code that is already built (`DEF-nn`), each with its place in the code, its class and the wave in which it is fixed |
| `INDEX.md` | One row per feature, generated from the feature files' frontmatter. Never edited by hand |
| `features/<CODE>-<slug>.md` | One PRD per feature, written from `_template.md` |
| `_template.md` | The feature PRD template |
| `build-status.json` | The build tracker, updated on every build event |
| `prd.config.json` | The project's name and settings for the tools |
| `tools/` | `build-index.mjs` checks the set and writes `INDEX.md`; `build-html.mjs` writes `prd.html`, the whole set as one offline reading page |
| `mockups/` | Proposed screens as static HTML, with a `README.md` that says for each what changes and why. Proposals, not decisions |

## 2. Codes

Codes are permanent. A code is never renamed and never reused, even if the feature is dropped (a dropped feature keeps its file with `status: dropped`).

| Kind | Form | Example |
| --- | --- | --- |
| Feature | `<MODULE>-<nn>` | `BKG-04` |
| Rule inside a feature | `<FEATURE>-R<n>` | `BKG-04-R2` |
| "Done when" item inside a feature | `<FEATURE>-D<n>` | `BKG-04-D1` |
| Persona | `PER-<nn>` | `PER-02` |
| Scenario | `SCN-<nn>` | `SCN-05` |
| Gap | `GAP-<nn>` | `GAP-11` |
| Open decision | `DEC-<nn>` | `DEC-03` |
| Defect in built code | `DEF-<nn>` | `DEF-07` |
| Setup item (product PRD only) | `SET-<nn>` | `SET-02` |
| Research note | `R<nn>` plus section | `R01 §6` means `docs/research/01-*.md` section 6 |

**Defect or rule?** A `DEF` is code that breaks a rule the feature already has, or is plainly a bug: fixing it changes no rule. Where the built behaviour itself is wrong and the feature file recorded it as built, the feature gets a "(new)" rule instead. A built feature whose code tells the user something untrue, or exposes data it should not, leaves wave 0: its status becomes `partial` and it takes the wave of the fix. Feature files do not cite `DEF` numbers they do not need; the register names the feature.

A defect's fix wave may be earlier than its feature's wave: it is then a small fix on its own. Where a rule or "Done when" item in a wave 0 file records behaviour that a registered defect will change, the item says so in one clause, so a tester does not assert the defect.

### Modules

Each module is three capital letters. The tools read this table: keep one row per module in the form shown, in the order the reading page should list them.

| Module | Covers |
| --- | --- |

<!-- Fill in when the set starts, one row per module, for example a row reading: | `BKG` | Bookings: search, hold, confirm and cancel a booking | -->

## 3. Status, priority, size, wave and mode

**Status** says what exists in the code today, as read from the code:

| Status | Meaning |
| --- | --- |
| `built` | Works end to end from the code as read |
| `partial` | Works, but a part is missing or not wired |
| `stub` | The screen or endpoint exists but the data is empty, fixed or goes nowhere |
| `missing` | Nothing exists |
| `dropped` | Decided against; file kept for the record |

**Priority** says how soon it matters:

| Priority | Meaning |
| --- | --- |
| `P0` | Needed before the product is shown to its users: wrong or unsourced content, a promise the product does not keep, a dead end in a core journey, data exposed that should not be |
| `P1` | Needed for a core scenario to finish |
| `P2` | A clear advantage over comparable products |
| `P3` | Later |

For a `built` feature, priority says how much it matters to keep it working.

**Size** is a rough size of the work that remains: `S` (days), `M` (one to two weeks), `L` (more, or crosses repositories). For a `built` feature, `S` means "keep the PRD as the reference and add tests".

**Released** (optional column) marks features whose code sits, or will be built, on a branch or in a repository that is not released yet. `released: false` means that; everything else is `released: true`, including features not built yet. A project that has no such branch leaves the column and the key out.

**Repos** (optional column) names the repositories a feature touches. A single-repository project leaves the column and the key out.

**Wave** is the build wave from `03-feature-catalogue.md`: `0` means built, released and no rule left to build (a wave 0 file has no "(new)" rule; its defects are fixed in the defect's own fix wave); `1` and up are the waves in which the remaining work ships. No feature depends on a feature in a later wave: a built feature that only becomes useful once a later feature ships takes that feature's wave.

**Mode** is derived, never written by hand: `VERIFY` (built and released: check the tests against the PRD), `CONTINUE` (partial or stub, or built but not released), `BUILD` (missing). `INDEX.md` shows it.

## 4. Frontmatter

Every feature file starts with this block. `INDEX.md` is built from it, so the keys and value forms are fixed. Every value must equal the feature's row in `03-feature-catalogue.md`; the index tool checks this. A writer who thinks a value is wrong reports it and does not change it.

```yaml
---
code: BKG-04
name: Cancel a booking
module: BKG
status: partial         # built | partial | stub | missing | dropped
priority: P1            # P0 | P1 | P2 | P3
size: M                 # S | M | L
personas: [PER-01]
scenarios: [SCN-02]
gaps: [GAP-03]          # [] for a built feature with no gap
depends_on: [ACC-01]    # feature codes only; [] if none
wave: 1                 # 0, 1, 2, ...
released: true          # only if the catalogue has a Released column
repos: [web-app]        # only if the catalogue has a Repos column
decisions: [DEC-02]     # [] if none
---
```

## 5. Writing rules

- **Language.** Plain words, short sentences. Keep legal and official names as they are.
- **One feature, one outcome.** If a file needs "and" in its name, it is probably two features.
- **Rules are testable.** Each rule says what the product does, in a way a test could check. No "should be user-friendly".
- **"Done when" items are observable.** Each one can become an automated test or a manual check with a clear pass or fail.
- **Evidence.** State what exists today with `path:line` or a research reference (`R01 §6`). State why the feature is needed with a scenario (`SCN-nn`) or a benchmark. A need with neither is an opinion; leave it out or make it a decision. Paths are from the repository root; write a file at the root as `./README.md:3`, so it is not taken for this folder's `README.md`.
- **Do not copy research.** Refer to it. A feature file says what to build, not what was found.
- **No invented facts.** No invented companies, quotes, user numbers or targets. Personas and scenarios are illustrative and say so. Where a number is needed and not known, write a `DEC-nn`.
- **Numbers.** Say the unit every time (hours, days, percent, a currency).
- **Built features.** Read the rules from the code and cite `path:line` for each. Name the existing test that covers a rule, or say that none exists. If the code does something surprising, report it; do not write it up as a requirement.
- **Partial and stub features.** Separate what exists (under "Today") from what is to be built (under "Rules", marked "(new)" where the rule is not yet met).
- **References between features.** Refer to another feature by its code only (`ACC-01`), never by one of its rule numbers.
- **No new codes.** Feature, persona, scenario, gap and decision codes are allocated in files `01` to `03` by the conductor. If a new one seems needed, propose it in your report.
- **Rule and done-when numbers are always written in full** (`BKG-04-R12`, never `R12`), even inside the feature's own file. A bare `R12` means research note 12.
- **Numbers are kept.** Once a feature is being built, new rules and done-when items are appended; existing ones are not renumbered, because tests and the tracker cite them. A rule that no longer applies stays, marked "(dropped)" with the reason.
- **Citing a numbered item inside a section:** `CONVENTIONS §6 rule 3`, `R01 §8 item 11`, `SCN-02 step 8`.
- **Several scenarios.** "Who needs it and when" tells one main scenario in a short paragraph, then lists the others in a clause each ("Also `SCN-02` step 3: …").
- **Terms.** A feature that needs its own terms defines them in a short "Terms used below" list at the top of "Rules".
- **Two paths.** Where a decision offers a stopgap and a target design, tag each rule and done-when item with its path ("(new, A)", "(new, B)") and say which path the recommended default takes.
- **A dependency that holds for one path only** is written under "Dependencies" in words and stays out of `depends_on`. Any other dependency missing from the catalogue is reported, not added.
- **Rows that do not apply** in the "Where" table are merged into one ("Member, admin | none").
- **Length.** A built feature runs about 100 lines; rules for one screen area may be grouped under one rule number. A partial or missing feature runs 100 to 150 lines. Longer than that usually means the file restates research or designs the code.
- **Testing reality.** Say which test tools the project has (cite the file that runs them). Put decisions that must be unit-tested in plain modules and say so; write every other screen check as a "Done when" item that a person can pass or fail.
- **Worked examples.** After the pilot round, list here one finished file of each kind (built, partial, missing, two paths) for writers to copy.

## 6. Product rules every feature must respect

<!-- Fill in when the set starts: the few rules that hold across the whole product, each with its source
     (a design document, a contract, a law, the owner's words with a date). Typical kinds: what the product
     must never claim, what every figure shown must carry, what data never leaves which system, what an
     empty state must say. Number them; features cite them as "CONVENTIONS §6 rule n". -->

## 7. Open decisions

A decision the business must make gets a `DEC-nn` code in `03-feature-catalogue.md`. The feature file states the question, the options, and a recommended default that the build can proceed on. All decisions are also listed in `README.md`. A feature blocked by a decision says so under "Open decisions"; it is still written in full.
