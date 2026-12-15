---
code: XXX-00
name: Feature name
module: XXX
status: missing
priority: P1
size: M
personas: [PER-00]
scenarios: [SCN-00]
gaps: [GAP-00]
depends_on: []
wave: 1
released: true
repos: [app]
decisions: []
---

# XXX-00 Feature name

## In short

Two or three sentences: what the feature is and what changes for the person using it.

## Who needs it and when

- **Personas:** PER-00 (name), PER-00 (name).
- **Scenario:** one short paragraph taken from `SCN-00`: who the person is, what they are trying to get done, and the moment this feature matters. Illustrative; no real names.

## Today

What exists in the code now, with evidence (`path:line`, or `R01 §n`). End with the status in one line, for example: "Status: stub. The screen exists; the table is never filled."

## The gap

Why today's state is not enough. Tie each point to a scenario dead end (`SCN-00` step n) or a benchmark, and name the gap code (`GAP-00`). For a feature that is already built and complete, write "None. This file records the feature as built." and keep the rest as the reference for how it must behave.

## Where

| Who | Where they meet it |
| --- | --- |
| Visitor | page or route |
| Signed-in user | page or route |
| Admin | page or route |

API and data in one or two lines: endpoints added or changed, tables touched.

## Rules

- **XXX-00-R1.** A testable statement of what the product does.
- **XXX-00-R2.** …

## Data and integrity

- **Source:** where each piece of data comes from, and who keeps it current.
- **Shown with:** what a person sees next to the data (source, date, unit), per CONVENTIONS §6.
- **Private:** what must never be shown or sent.
- **When the source is down or empty:** what the person sees.

## Out of scope

What this feature does not do, and which feature code covers it if any.

## Dependencies

- **Features:** `XXX-00` (why).
- **Other repos:** exactly what is needed in another repository, or "none".
- **Outside the product:** third-party services, data that someone must supply, legal review.

## Open decisions

- **DEC-00.** The question. Options: A, B. Recommended default: A, because …
- Or "None."

## Done when

- [ ] **XXX-00-D1.** An observable result with a clear pass or fail.
- [ ] **XXX-00-D2.** …

## Risks

One to three lines each: what could go wrong and how the rules above limit it. Or "None noted."
