# Users, scenarios and gaps: files 01 and 02

The tools find a persona or scenario by a heading that starts with its code (`### PER-01 …`, `### SCN-01 …`) and a gap by a paragraph that starts with its bold code (`**GAP-01 …**`). Keep those forms; everything else is free.

## `01-users-and-scenarios.md`

```markdown
# 01 Users and scenarios

## How to read this file

- Personas (`PER-nn`) and scenarios (`SCN-nn`) are illustrative. The names are invented; no persona stands for a real person.
- Each persona says what is research (`R02 §3`) and what is judgement (marked "inference").
- Each scenario step says what the product does today:
  - **Works**: the step succeeds as described.
  - **Works with a caveat (GAP-nn)**: the step succeeds, but something weakens it.
  - **Dead end → GAP-nn**: the person cannot finish the step in the product.
  - **Not covered in this set**: the need is real, but no feature in this set meets it.

## 1. Personas

### PER-01 Ana Lopes, graduate student who books study rooms weekly

- **Goal:** a quiet room for two hours, booked from her phone between classes.
- **Context:** books three to five times a week; usually on a phone (inference).
- **Needs from the product:** see free rooms now, hold one, cancel without calling the desk.
- **Source:** `R02 §2` (booking log fields); device and frequency are inference.

## 2. Scenarios

### SCN-01 A student books a room for a group study session

Ana needs a room for four people tomorrow at 14:00.

1. She opens the room list and filters by size. **Works** (`src/pages/rooms.tsx:40`).
2. She picks a slot and confirms. **Works with a caveat (GAP-02)**: no confirmation email is sent.
3. Her plans change and she tries to cancel. **Dead end → GAP-01**: there is no cancel button.

## 3. Persona by scenario

| Scenario | PER-01 | PER-02 |
| --- | --- | --- |
| SCN-01 | main | |
```

Rules:

- Scenario steps are numbered so files can cite `SCN-01 step 3`.
- A persona's facts come from research or the owner; anything else is labelled inference. No invented quotes or numbers.
- Groups of users that matter but are not modelled get a short list at the end of §1, with the reason.

## `02-gap-analysis.md`

```markdown
# 02 Gap analysis

## How to read this file

- Each gap says what is missing or wrong, who it hurts (`PER-nn`), where it bites (`SCN-nn` step), the evidence, and a severity.
- **Severity:** `blocks a core job`, `weakens trust`, `missed advantage`, `housekeeping`.
- **Closed by** names features in `03-feature-catalogue.md`. It is a cross-reference, not evidence.
- Built code that works wrongly is a defect (`04-defect-register.md`), not a gap.

## 1. <Theme>

**GAP-01 Members cannot cancel a booking themselves**
- **What:** a booking can only be cancelled by staff in the console.
- **Hurts:** PER-01.
- **Bites:** SCN-01 step 3.
- **Evidence:** the only cancel route is staff-only (`src/routes/admin.ts:88`).
- **Severity:** blocks a core job.
- **Closed by:** BKG-03.

## n. What the product already does well

## n+1. Not gaps

## n+2. Considered and left out (no scenario or benchmark)

## n+3. Top gaps, ranked
```

Rules:

- Group gaps by theme; number them across the file.
- A gap needs a scenario step or a benchmark. Without one it goes under "Considered and left out".
- Gaps added after the catalogue lock get the next free number and a dated line under "How to read this file".
