---
name: prd-set
description: Writes and maintains a build-ready PRD set for a software project, researched from its code. The set has users and scenarios, a gap analysis, a coded feature catalogue with waves and numbered owner decisions, one testable PRD file per feature, a defect register, a summary with success measures, a release plan and a build tracker. Bundled checking tools turn it into a single offline reading page. Use it when the user types /prd-set, or asks for PRDs, product requirements, feature specs, a spec or requirements set, or a feature catalogue for a codebase. Also use it to add or change features in an existing set (a `docs/prd` folder with `03-feature-catalogue.md`), or to update its build tracker and reading page after a build event such as a feature starting, being checked, merged or blocked, or an owner decision.
---

# PRD set

A PRD set turns "what should this product do next" into files a builder can pick up one at a time: every feature has a permanent code, testable rules, observable done-when items, its dependencies and the owner's open questions. Every statement is true and sourced, so the set can be trusted. A checker keeps the files consistent, and one reading page lets the owner follow the build.

## Principles (why the set works)

- **Research before writing.** Read the code first and ask the owner only what the code cannot tell. A PRD that guesses at today's behaviour sends builders the wrong way.
- **True and sourced.** Every statement about today cites `path:line`, a research note, a scenario step, or the owner's words with a date. Nothing is invented: no users, quotes, figures or targets. Personas are illustrative and say so.
- **Open questions become numbered decisions** (`DEC-nn`), each with options and a recommended default. The build never waits, and the owner can still change course.
- **Codes are permanent.** Features (`BKG-03`), rules (`BKG-03-R2`) and done-when items (`BKG-03-D1`) are never renamed or reused, so tests, reports and the tracker can cite them.
- **Plain words.** Short sentences. One feature, one outcome.
- **One owner of the catalogue.** Only the conductor (you, or the session running the work) allocates codes and changes catalogue values. Writers report disagreements; they do not fix them.

## Pick the entry point

1. **No PRD set yet**: run the full method below.
2. **Add or change features in an existing set**: read `references/method.md` § "Adding or changing features later".
3. **A build event** (a feature started, sent for checking, merged or blocked, a batch started, or an owner decision): update `build-status.json` as `references/build-tracker.md` says, then run the check and rebuild the page.

For 2 and 3, read the project's own `docs/prd/CONVENTIONS.md` first. It may hold project rules that override the defaults here.

## The method (new set)

Full detail, inputs and checks for each step are in `references/method.md`.

0. **Find out what the project is.** Read the code, docs and git history; never open `.env` files or print secrets. Ask the owner one short batch of questions about what the code cannot tell. Then run the starter step:
   `node <this skill>/scripts/init.mjs <project-root> --name "Product name"`
   This creates `docs/prd/` with the conventions, template, config, an empty tracker and the tools. It refuses to overwrite anything. Fill in the CONVENTIONS modules table (§2) and product rules (§6).
1. **Research notes** in `docs/research/`, numbered, so PRDs cite them instead of restating them.
2. **Users and scenarios** (`01`): personas, and scenarios whose steps are marked works, caveat, or dead end. See `references/users-scenarios-gaps.md`.
3. **Gap analysis** (`02`): each gap tied to a scenario step or a benchmark.
4. **Feature catalogue** (`03`): codes, status, priority, size, waves, dependencies and open decisions. Check by script, then lock it. See `references/catalogue-and-decisions.md`.
5. **Pilot round.** Write about five features of different kinds. Fix the template and conventions from the friction they show, then name them as worked examples.
6. **One file per feature** in `features/`, from `_template.md`, following `CONVENTIONS.md`.
7. **Defect register** (`04`): leads from the writing, each checked in the code before it is recorded. See `references/defect-register.md`.
8. **Contradiction review** across all files, then rulings applied. See `references/review-and-splitting.md`.
9. **Product PRD** (`README.md`), **summary with goals and success measures** (`00`), and **release plan** (`05`). See `references/summary-and-release-plan.md`.
10. **Proposed screens** (optional) in `mockups/`. See `references/mockups.md`.
11. **Tracker and reading page.** Seed `build-status.json` with the owner's open questions, then build the page and check it shows the summary, release plan, tracker and features.

After every step that writes into `docs/prd`, run:

```bash
node docs/prd/tools/build-index.mjs --check
```

It must print OK. Fix the problems it lists. Warnings point at citations or mock-ups worth a look. To write `INDEX.md`, drop `--check`. To build the reading page:

```bash
node docs/prd/tools/build-html.mjs
```

That writes `docs/prd/prd.html`, one offline file. The tools need only Node 18 or later. Their settings are in `docs/prd/prd.config.json`, and `docs/prd/tools/README.md` lists every check.

## Scale

- **Small project (up to about 15 features):** do it alone, in order, in one session. Still run the pilot (two or three files first) and a contradiction pass.
- **Large project:** be the conductor. Researchers read the code, writers each take a group of modules, one session checks the defects, and one reviewer reads everything for contradictions. Writers never share files. Reports go to a notes folder outside the repository. Briefs and the review procedure are in `references/review-and-splitting.md`. Use lighter models for reading, and the strongest for the catalogue, the rulings and the review.

## Formats at a glance

| File | Format in |
|---|---|
| `CONVENTIONS.md` (writing rules, codes, statuses, frontmatter) | `assets/starter/CONVENTIONS.md`, copied into the project |
| `_template.md` (feature file sections) | `assets/starter/_template.md`, copied into the project |
| `01`, `02` | `references/users-scenarios-gaps.md` |
| `03` and decisions | `references/catalogue-and-decisions.md` |
| `04` | `references/defect-register.md` |
| `README.md`, `00`, `05` | `references/summary-and-release-plan.md` |
| `build-status.json` | `references/build-tracker.md` |
| `mockups/` | `references/mockups.md` |
| `prd.config.json` and the checks | `assets/starter/tools/README.md` |

## Before you report

- `--check` prints OK, and the page is rebuilt.
- Every open question is a `DEC` with a recommended default, or a `needs_owner` entry in the tracker.
- Commit or push only if the owner asked; follow the repository's own branch rules.
- Tell the owner in a few lines: what was written or changed, the decisions waiting on them, and the path to `prd.html`.
