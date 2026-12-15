# The method, step by step

Each step names what it reads, what it writes, and how it is checked. Steps 1 to 4 are judgement work; do them in order, because each one cites the one before. Run `node docs/prd/tools/build-index.mjs --check` after every step that writes into the PRD folder.

The example used throughout is invented: a small library app where members book study rooms and borrow books. Its modules might be `BKG` (bookings), `CAT` (catalogue search), `ACC` (accounts) and `ADM` (staff console).

## Contents

- Step 0. Find out what the project is
- Step 1. Research notes
- Step 2. Users and scenarios
- Step 3. Gap analysis
- Step 4. Feature catalogue
- Step 5. Pilot round
- Step 6. Feature files
- Step 7. Defect register
- Step 8. Contradiction review and rulings
- Step 9. Product PRD, summary and release plan
- Step 10. Proposed screens (optional)
- Step 11. Tracker and reading page
- Adding or changing features later
- Keeping the set honest

## Step 0. Find out what the project is

Read before asking. Most of what a PRD needs is in the code: the README, the package or build files, the routes and pages, the data model and migrations, the tests, the environment example files (names only; never open real `.env` files or print secrets), the git log for what changed lately, and any design or spec documents.

Write down, with `path:line`:

- what the product does today, screen by screen and endpoint by endpoint;
- who signs in and with which roles;
- where data comes from and where it goes (other systems, other repositories);
- what is half-built: screens with fixed data, endpoints nothing calls, switches that are off;
- what tests exist and how they run.

Then ask the owner only what the code cannot tell, in one short batch: who the users are and what they come to do; the business goal and any due date; what must never happen (legal, privacy, brand); which other repositories or teams are involved; who decides open questions. Record each answer with its date as the owner's direction. Anything the owner does not know becomes a `DEC` later, not a guess.

Then run the starter step (`scripts/init.mjs`), fill the CONVENTIONS modules table with a first cut (you may revise it until the catalogue is locked) and write the product rules (§6) from the owner's answers and any design documents, each with its source.

## Step 1. Research notes

For a project of any size, write what you found as numbered notes in `docs/research/` (`01-code-inventory.md`, `02-...`), so PRD files can cite `R01 §3` instead of restating it. A useful first set:

- **Code inventory**: every screen, endpoint, job and table, with status as read (built, partial, stub) and `path:line`.
- **Users and context**: what the code and documents say about who uses it.
- **Benchmarks** (only if the owner wants comparison): what comparable products do, each claim with a link and the date it was seen. Mark what was checked in a browser and what was read second-hand.

Reading is cheap work: a lighter model or a subagent can do it. Judgement (steps 2 to 4) needs the strongest model available.

## Step 2. Users and scenarios: `01-users-and-scenarios.md`

Personas `PER-nn` and scenarios `SCN-nn`, in the format of `users-scenarios-gaps.md`. Each scenario is a numbered walk through the product, and every step is marked by what the product does today: works, works with a caveat (GAP), dead end (GAP), or not covered. Personas are illustrative and say so; nothing about real users is invented.

Check: every dead end and caveat names a gap code.

## Step 3. Gap analysis: `02-gap-analysis.md`

Gaps `GAP-nn`, each with what is missing, who it hurts, where it bites (scenario step), evidence, severity, and "Closed by" (filled after step 4). A gap with neither a scenario step nor a benchmark is left out and listed as such. Also record what the product already does well, so no feature breaks it, and what looked like a gap but is not.

Check: every gap is cited by a scenario step or a benchmark.

## Step 4. Feature catalogue: `03-feature-catalogue.md`

One table per module, one row per feature, in the format of `catalogue-and-decisions.md`. It covers every feature that exists today (status from the code) and every feature needed to close a gap. Then the counts, the dependency check, the waves, the open decisions `DEC-nn` and notes for writers.

Check by script, before the lock:

- codes unique, dependencies exist, no cycle;
- no feature depends on one in a later wave;
- no P0 feature depends on a lower-priority feature that is not built;
- every gap is closed by a feature in wave 1 or later, and every missing feature closes a gap;
- the waves section lists every non-zero-wave feature once.

Then **lock** the catalogue: write "locked" and the date in its title. From now on only the conductor changes it, and each change is dated in the catalogue's dependency section.

## Step 5. Pilot round

Before writing every file, write about five features of different kinds yourself, or with one writer: one built, one partial, one missing, one with two paths (a stopgap and a target design), and one that touches another repository if there is one. Collect the friction: places where the template or the conventions did not fit, catalogue values the writer disagrees with, codes the writer wanted to create. Fix the template and CONVENTIONS from that list, make the catalogue changes, then name the pilot files as worked examples in CONVENTIONS §5.

This round is what makes the other files consistent. Skipping it means every writer invents their own fix for the same friction.

## Step 6. Feature files: `features/<CODE>-<slug>.md`

One file per catalogue feature, from `_template.md`, following CONVENTIONS. For a built feature, rules are read from the code with `path:line` and the test that covers each, or "no test". For a partial feature, "Today" says what exists and new rules are marked "(new)". Writers never change catalogue values or create codes; they report.

Each writer ends with a report (see `review-and-splitting.md`): files and line counts, catalogue values they disagree with, uncertainties, surprising code that is not a rule, proposed codes, defect leads. Check: `--check` passes and every `path:line` was opened.

## Step 7. Defect register: `04-defect-register.md`

Defects are bugs in built code, found while reading it. Collect the leads from the writers' reports, then check each one in the code before it is recorded. Format and classes in `defect-register.md`. Leads that did not hold go under "Reported but not confirmed"; leads nobody could check go under "Not checked". A class A or B defect in a wave 0 feature moves that feature out of wave 0 (CONVENTIONS §2).

## Step 8. Contradiction review and rulings

One reviewer reads every file of the set and looks for statements that cannot both be true: two features owning the same screen or neither owning it, a wave 0 file asserting behaviour a defect or a later rule changes, numbers that differ between files, a dependency used but not declared. The review edits nothing; it lists findings with exact quotes and the file that should change. The conductor then rules on each, and the files are fixed. Procedure in `review-and-splitting.md`.

For a small set this is still worth one pass: read the files side by side and search for each shared term.

## Step 9. Product PRD, summary and release plan

- `README.md`, the product PRD: outline in `summary-and-release-plan.md`. It points to the other files and does not repeat them.
- `00-summary.md`: two pages for readers who are not building, with goals and success measures counted from data the product stores, and the `<!-- status-counts -->` marker.
- `05-release-plan.md`: what reaches people in which release, entry conditions, blocking decisions, switches, what "released" means. Every catalogue feature on exactly one `Features:` line.

## Step 10. Proposed screens (optional)

Static HTML mock-ups for the screens that change most, with `mockups/README.md` saying for each what changes, why, what it costs and what is open. Rules in `mockups.md`. Mock-ups are proposals: they never decide anything the PRD does not say, and anything beyond the PRD is marked as such.

## Step 11. Tracker and reading page

`build-status.json` starts with the owner's open questions under `needs_owner` and no features. Build the page with `node docs/prd/tools/build-html.mjs`, open `prd.html`, and check the summary, release plan, tracker and features show. Tell the owner where the page is. From here on, the tracker is updated on every build event (`build-tracker.md`).

## Adding or changing features later

1. Read the catalogue, CONVENTIONS and the files the change touches.
2. **New feature:** take the next free number in its module (never a dropped one). Add its row to the catalogue, any new `PER`, `SCN`, `GAP` or `DEC` to files `01` to `03` with the next free numbers, and a dated note under the catalogue's dependency section saying what was added and why. Write its file from the template. Put it on one `Features:` line in `05-release-plan.md`.
3. **Changed feature:** change the catalogue row first, then the frontmatter to match. Append new rules and done-when items; do not renumber. If the change contradicts another file, fix that file in the same change or record the conflict as a `DEC`.
4. **Dropped feature:** set `status: dropped` in the row and the file, keep the file, move it to "Later" or a "Dropped" section of the release plan, and say why.
5. Run `--check`, rebuild the page, and tell the owner what changed and which decisions are new.

A large change (a new module, a new direction from the owner) gets its own small pilot and review, as in steps 5 and 8.

## Keeping the set honest

- Every statement is true and sourced: `path:line`, a research note, a scenario step, or the owner's words with a date. A judgement is marked "judgement".
- When the code and a PRD disagree, the PRD records what the code does under "Today" and the rule says what it must do. A PRD never claims something is built because a branch or a plan says so.
- An open question is a numbered `DEC` with options and a recommended default, so the build can go on and the owner can change course later.
