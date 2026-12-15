# prd-set: a Claude Code skill for build-ready PRD sets

`prd-set` teaches Claude Code to write and maintain a full set of product requirements for a software project, researched from the project's own code:

- users and scenarios, with each scenario step marked by what the product does today;
- a gap analysis tied to those scenarios;
- a feature catalogue with permanent codes, priorities, sizes, build waves, dependencies and numbered owner decisions;
- one build-ready PRD per feature, with testable rules and observable "done when" items;
- a defect register of bugs in code that is already built;
- a contradiction review across all files;
- a two-page summary with goals and success measures, and a release plan;
- a build tracker, updated on every build event;
- one self-contained reading page (`prd.html`) that shows the whole set, the tracker and any proposed screens, and works offline.

Small checking tools keep the set consistent. They check that codes are unique, dependencies exist and have no cycles, frontmatter matches the catalogue, `path:line` citations point at real lines, and every feature sits in exactly one release. The tools are plain Node scripts with nothing to install.

The writing rules: plain words; every statement true and sourced; nothing invented; open questions recorded as numbered decisions, each with a recommended default.

## Install

The skill is a folder with a `SKILL.md`. Install it as a user-level skill so it works in every project:

```bash
git clone https://github.com/YuliaRizki/prd-set.git ~/.claude/skills/prd-set
```

Or copy the folder by hand to `~/.claude/skills/prd-set/`. To use it in one project only, put it in that project's `.claude/skills/prd-set/` instead. Restart Claude Code, or start a new session, so it picks the skill up.

Requirements: Claude Code, and Node 18 or later for the tools.

## Use

In a project, type:

```text
/prd-set
```

Or ask in your own words, for example "write PRDs for this app" or "make a feature catalogue for this repo". Claude reads the code first and asks only what the code cannot tell it. Then it creates `docs/prd/` and works through the method in `SKILL.md`.

Later, in the same project:

- **Add or change a feature:** "add a feature for waiting lists to the PRD set". It takes the next free code, updates the catalogue and release plan, and writes the file.
- **Record build progress:** "BKG-03 is merged in a1b2c3d, it fixed DEF-01". It updates `build-status.json` and rebuilds the page.

Check the set or rebuild the page yourself at any time, from the project root:

```bash
node docs/prd/tools/build-index.mjs --check
```

```bash
node docs/prd/tools/build-html.mjs
```

Then open `docs/prd/prd.html` in a browser.

### Starting by hand

The skill's starter step copies the conventions, the feature template, the config file, an empty tracker and the tools into a project:

```bash
node ~/.claude/skills/prd-set/scripts/init.mjs /path/to/project --name "Product name"
```

It refuses to overwrite existing files. To refresh only the tools in a project that already has a set:

```bash
node ~/.claude/skills/prd-set/scripts/init.mjs /path/to/project --update-tools
```

## What is in this repository

| Path | What it is |
| --- | --- |
| `SKILL.md` | The method Claude follows, and when to use it |
| `references/` | Formats and procedures, read when needed: the method in detail, users and gaps, catalogue and decisions, defect register, summary and release plan, build tracker, mock-ups, and scaling across sessions |
| `assets/starter/` | Files copied into a project: `CONVENTIONS.md`, `_template.md`, `prd.config.json`, `build-status.json`, `tools/` |
| `scripts/init.mjs` | The starter step |
| `evals/` | A test case in the layout `claude plugin eval` reads |

## Scaling

For a small project, Claude does every step itself. For a large one, the skill describes how to split the work. One conductor session owns the catalogue and every code. Writer sessions each take a group of modules, one session checks the defects, and one reviewer reads the whole set for contradictions. `references/review-and-splitting.md` has the briefs.

## Licence

MIT. See [LICENSE](LICENSE).
