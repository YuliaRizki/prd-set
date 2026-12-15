# Scaling the work: alone, or across writer sessions with one reviewer

## Small project (up to about 15 features): alone

Do every step yourself, in order, in one session. Use subagents only for wide reading (the code inventory, a second pair of eyes on the contradiction review). Still do the pilot round (two or three files before the rest) and still do a contradiction pass: read the files side by side and search the set for every shared term, screen name and number. The checks catch format; only reading catches two files that disagree.

## Large project: a conductor, writers and one reviewer

Roles:

- **Conductor** (this session, the strongest model). Owns CONVENTIONS, the template, files `01` to `03`, the catalogue lock, every code, every ruling, the defect register's acceptance, the tracker and the reading page. Writes the briefs, reads every report, applies or rules on every finding.
- **Researchers** (a lighter model is fine). Read the code and outside sources and write `docs/research/` notes with `path:line`. They do not judge.
- **Writers** (one per group of related modules, about 8 to 15 files each). Write feature files only.
- **Defect checker** (one). Turns the writers' leads into the register, checking each in the code.
- **Reviewer** (one, the strongest model, with subagents for reading). Reads the whole set for contradictions after the writers finish. Edits nothing.

Order: research → conductor writes `01` to `03` and locks the catalogue → pilot writer (about five files of different kinds) → conductor fixes template, CONVENTIONS and catalogue from the pilot's friction list → writers in parallel → defect checker → reviewer → conductor rulings, applied by the conductor or by the writers who own the files → summary, release plan, mock-ups → tools and the reading page.

Parallel writers must not share files. Each writer edits only the feature files of their modules. Shared files (CONVENTIONS, `01` to `05`, `README.md`, the tracker) change only through the conductor. Commit nothing until the conductor has checked the round, unless the owner said otherwise.

When working across sessions, leave reports in a shared notes folder outside the repository (one file per session), not in messages, so the conductor can read them in full and later rounds can find them.

## Writer brief (fill in and send)

```text
You write the PRD files for modules <MOD, MOD> in <repo>/docs/prd/features/, following
docs/prd/CONVENTIONS.md and docs/prd/_template.md exactly. Read first: CONVENTIONS, the template,
03-feature-catalogue.md (your rows and §"Notes for PRD writers"), 01 and 02 for the PER, SCN and GAP codes
your rows cite, the research notes they cite, and the worked examples named in CONVENTIONS §5.

Your features: <codes>. For each: open the code it concerns; cite path:line for every statement about
today; for a built feature read each rule from the code and name its test or "no test"; mark new rules
"(new)". Every frontmatter value equals the catalogue row. Do not change the catalogue, CONVENTIONS, the
template or another writer's files. Do not create PER, SCN, GAP or DEC codes. Do not cite another
feature's rule numbers. Never open or print .env files or secrets.

Before you finish: run node docs/prd/tools/build-index.mjs --check (it must print OK for your files), and
open every path:line you cite. Commit nothing.

Report to <notes folder>/writer-<group>-report.md: files with line count, status and rule/done-when
ranges; catalogue values you disagree with (do not change them); uncertainties per file; surprising code
that is not a rule; defect leads with path:line; codes you propose and why.
```

## Defect checker brief

```text
Turn the defect leads in <notes folder>/writer-*-report.md (and any others listed) into
docs/prd/04-defect-register.md, in the format of the skill's references/defect-register.md. Open every
lead in the code first; record only what holds. Keep your ledger (lead, verdict, why) in
<notes folder>/defect-register-ledger.md. Record the commit you read. Class each defect and give the fix
wave by the rules. Check numbering, fields and counts by script, then run --check. Change no other file.
Report counts by class, the class A and B defects in wave 0 features (these move features), and leads
that did not hold.
```

## Contradiction review

Brief:

```text
Read the whole PRD set in <repo>/docs/prd: CONVENTIONS, README, 00 to 05, every feature file, the
mock-ups README and the visible text of each mock-up. Use subagents to read in parallel; read
CONVENTIONS, the catalogue and README yourself, and open every line you quote. Edit nothing.

Find statements that cannot both be true. Look especially for:
- two features that each say the other owns a screen, a job or a fix, or neither does;
- a wave 0 or built rule that a defect, a later rule or another feature changes;
- the same value (a number, a name, a status word, a field name) given differently in two files;
- a dependency one file relies on that the catalogue does not list, or a wave order it breaks;
- a done-when item that can pass only if another feature's done-when fails;
- counts in README, 00 or 03 that differ from the tables;
- mock-ups that show what a rule forbids.

Write <notes folder>/contradiction-review.md: a summary with counts, then each finding numbered, under
"Blocks a build", "Should fix" or "Note". Each finding gives every place (file:line), the exact text,
why they cannot both stand, and which file should change. End with what you checked and found clean,
and what you could not cover.
```

The conductor then writes a ruling for each finding (which side wins, which files change), applies them or hands each writer the rulings for their files, re-runs the checks, and records catalogue changes with the date.

## Build phase (after the set is written)

- Each batch of features gets builders who read the feature files, build, and run the project's tests. A builder never changes a PRD silently: a rule that cannot be built as written is reported, and the conductor amends the PRD.
- After a merge, someone other than the builder checks the feature's done-when items on the main branch and reports pass, fail, partial or not checkable for each.
- The conductor updates the tracker on every build event and rebuilds the page (`build-tracker.md`).
