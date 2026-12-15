# Proposed screens: `mockups/`

Static HTML mock-ups of the screens the PRDs change most. They help the owner see a proposal before it is built. They are proposals, not decisions: the PRD rules decide, and a mock-up never adds a rule.

## Files

- One self-contained HTML file per screen, numbered: `01-room-list.html`, `02-room-list-mobile.html`, `03-cancel-booking.html`.
- Each file opens on its own in a browser and loads nothing from the network: no web fonts, scripts, images or style sheets from elsewhere. Use inline CSS, system fonts, and `data:` images or inline SVG. The reading page strips scripts and outside references anyway and prints what it removed.
- Colours and type follow the project's own design tokens or style files, named in the README.
- A phone version is a separate file ending `-mobile.html`, either with the same number as its section or with the desktop file's name under another number (`01-room-list.html` and `02-room-list-mobile.html`). Without one, the page offers a 390 px view of the desktop file.

## On every mock-up

- A strip at the top: "Proposal, not built".
- Sample data is marked "Sample" and is plainly invented; it is never presented as real figures.
- A dashed box is a note for reviewers, not page content. A dashed box headed "Proposal beyond the PRD" marks something no feature rule asks for yet.
- The product rules (CONVENTIONS §6) hold on mock-ups as on the product: no untrue claims, sources where the product would show them.

## `mockups/README.md`

The tools read one `## NN Title` section per screen, which must name its file (`NN-name.html`). Other `##` sections are shown before the first screen or after the last.

```markdown
# Proposed screens

How to read them: the strip, the marks, the sample data, the widths checked (1200 px and 390 px).

| File | Screen | Features |
|---|---|---|
| `01-room-list.html` | Room list with free slots | BKG-01, BKG-02 |

## 01 Room list with free slots

**Files:** `01-room-list.html` (desktop) and `02-room-list-mobile.html` (phone). **Features:** BKG-01, BKG-02.

**Today.** What the screen does now, with `path:line`.

**Proposed.** What changes, as a short list.

**Why it is better.** The scenario step it fixes (SCN-01 step 2), and any benchmark with its source. Say which references were checked first-hand.

**What it costs.** The features and sizes from the catalogue; anything beyond the PRD with its own size.

**Risks or open points.** What the mock-up could not settle.

## What these mock-ups could not check

## Proposed beyond the PRD: needs the owner's decision
```

Check each mock-up at 1200 px and 390 px wide before handing it over, and run `--check`: it warns on a section whose file is missing and on a file no section embeds.
