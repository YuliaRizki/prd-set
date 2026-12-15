# PRD tools

Run from the repository root with plain Node 18 or later; nothing to install. The markdown files in the PRD folder are the source; `INDEX.md` and `prd.html` are generated, never edited by hand. The commands below assume the PRD folder is `docs/prd`.

- `node docs/prd/tools/build-index.mjs` checks the set and writes `INDEX.md`; add `--check` to check without writing. Exit code 1 means a problem was found.
- `node docs/prd/tools/build-html.mjs` writes `prd.html`, the whole set as one offline page.

## Settings: `prd.config.json`

| Key | Meaning |
| --- | --- |
| `project` | Required. The product name shown on the reading page |
| `title` | The page title; empty means "`project` PRD set" |
| `language` | The page's language code, `en` by default |
| `repoRoot` | The repository root, relative to the PRD folder (`../..` for `docs/prd`), or absolute. `path:line` citations are checked against it |
| `repoName` | This repository's name. A citation written `name:path:line` with this name is checked; any other prefix names another repository and is skipped |
| `research` | Research notes shown in full on the page: a list of `{ "id": "research-ui", "path": "docs/research/ui-notes.md" }`, paths from the repository root |
| `ignore` | Folder names to skip when the repository has no git and the tools walk the folder to list files |

## What the check fails on

- `prd.config.json` missing, not valid JSON, or without `project`; a `research` entry without `id` and `path`.
- A catalogue feature table whose header lacks a required column (Code, Name, Status, Pri, Wave, Size, Personas, Scenarios, Gaps, Depends on, Decisions); catalogue features while the CONVENTIONS modules table is empty.
- A catalogue feature with no file, or a file with no catalogue row; a code used twice.
- A file name that does not start with its code; a file with no frontmatter or no `code`.
- Frontmatter that differs from its catalogue row, or a key missing. `released` and `repos` are checked only when the catalogue has those columns.
- An unknown `depends_on`, a dependency cycle, or a dependency on a later wave.
- A PER, SCN, GAP or DEC code not defined in `01` to `03`.
- A rule or done-when number that is misnumbered, duplicated or belongs to another feature, or a file that cites another feature's rule or done-when number.
- A section of `_template.md` missing from a feature file.
- In `05-release-plan.md`: a catalogue feature on no `Features:` line or on more than one, or a code on a `Features:` line that is not a feature.
- In `00-summary.md` and `05-release-plan.md`: an undefined PER, SCN, GAP or DEC code, an unknown feature code, or a cited rule or done-when number; in `00-summary.md` a missing `<!-- status-counts -->` marker.
- In `04-defect-register.md`: a duplicate `DEF` entry, an entry whose **Feature** line does not name exactly one catalogue feature, a summary-table row with no entry, or a `DEF` code cited in a feature file but not defined there.
- In `build-status.json` (when it exists): invalid JSON, a feature or `DEF` code that does not exist, a state that is not one of the five, a date that is not `YYYY-MM-DD`, a `commit` that is not 7 to 40 lowercase hex characters, a feature `batch` not listed in `batches`, an incomplete `needs_owner` or `batches` entry.

## What it warns on, without failing

- A `path:line` in this repository whose file is missing or whose line is past the end. Paths are from the repository root; a file at the root is written `./name.ext:line`, because a bare name that exists twice (a root `README.md` and the PRD folder's) is skipped. Citations prefixed with another repository's name, and bare file names that are not unique, are skipped. Files are listed by git, or by a walk of the folder when there is no git.
- `DEF` codes cited while the register does not exist; a register entry missing from its summary table; a defect listed under a feature in the tracker that belongs to another feature; a commit on a feature that is not merged.
- A `mockups/README.md` section whose mock file is missing, a mock file no section embeds, a README with no `## NN Title` section.
- A feature in `05-release-plan.md` that depends on a feature placed in a later section that is not merged yet.

## The reading page

`build-html.mjs` writes, in this order: the summary (its `<!-- status-counts -->` marker replaced by counts made from `build-status.json`), the release plan (each `Features:` line replaced by a table of names, waves and build states), the build tracker, a "How to read this page" guide, the product PRD, users and scenarios, gaps, known defects, the feature index, every feature with its own defects, the research notes named in the config, the proposed screens, the open decisions and the conventions. It has a sidebar, a feature filter and in-page links for every code.

Mocks are embedded as sandboxed `srcdoc` frames with scripts and outside references removed (the build prints what it removed). A Content-Security-Policy keeps the page and the frames from loading anything, so the page opens straight from disk and can be sent as one file. Missing files are skipped with a note.

Shared code: `lib.mjs` (parsing and the tracker's rules) and `md.mjs` (the markdown subset the set uses). The page's style and script are `prd-page.css` and `prd-page.js`; change the colours in `:root` to match the project.

## The build tracker

`build-status.json` is updated on every build event (see the skill's `references/build-tracker.md`). The page's tracker shows days left when `target` is set, counts by state out of all features, defects fixed (counted only once the feature is merged), the owner's open questions, and one table per wave. A feature missing from the file is `not_started`, except wave 0 features, which show as "already built".
