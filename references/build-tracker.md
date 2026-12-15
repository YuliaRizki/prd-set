# The build tracker: `build-status.json`

The tracker records what the build has done since the PRDs were written. The catalogue's status ("built", "partial") describes the app as it was read before this work; the tracker's state shows the work since. The reading page draws its tracker, the summary's counts and the release plan's build states from this file, so it is updated on every build event and the page is rebuilt each time.

## Format

```json
{
  "updated": "2026-03-04",
  "target": "2026-03-20",
  "needs_owner": [
    { "what": "Set the cancellation cut-off (DEC-01)", "blocks": "BKG-03 going live" }
  ],
  "batches": [
    { "id": 1, "title": "Bookings core", "started": "2026-03-02", "state": "building" }
  ],
  "features": {
    "BKG-03": {
      "state": "merged",
      "batch": 1,
      "date": "2026-03-04",
      "commit": "a1b2c3d",
      "defects_fixed": ["DEF-01"],
      "open": ["BKG-03-D4 needs a browser test tool; checked by hand"]
    },
    "ACC-01": { "state": "blocked", "date": "2026-03-03", "open": ["Waits for DEC-02"] }
  }
}
```

| Field | Type | Meaning |
|---|---|---|
| `updated` | `YYYY-MM-DD` | Required. When the file was last edited |
| `target` | `YYYY-MM-DD` or `null` | The due date, only if the owner gave one. The page then shows days left |
| `needs_owner[]` | `{ what, blocks }` | Something only the owner can settle, and what waits on it. Shown high on the page |
| `batches[]` | `{ id, title, started, state }` | A group of features built together |
| `features{}` | keyed by feature code | One entry per feature the build has touched |
| `.state` | `not_started`, `building`, `checking`, `merged`, `blocked` | Where it stands |
| `.batch` | a batch `id` | The batch it belongs to |
| `.date` | `YYYY-MM-DD` | When it reached this state |
| `.commit` | 7 to 40 lowercase hex characters | The merge commit, shown as 7 |
| `.defects_fixed[]` | `DEF-nn` | Defects fixed by this feature's build; counted once the state is `merged` |
| `.open[]` | text | Points still open; codes in the text link inside the page |

A feature missing from `features` counts as `not_started`, except wave 0 features, which show as "already built". Any other top-level key (for example `states`) is ignored.

Wave 0 features were built before this work, so they need no entry. Add one only when the build touches a wave 0 feature (to fix one of its defects, say), and then record that build. If the owner reports as "merged" a feature the catalogue calls wave 0, check which is true: either the feature was built in this work, and the catalogue's status or wave was wrong (the conductor corrects it), or the merge was a later change to it.

## Build events, and what to do on each

| Event | Change |
|---|---|
| A batch starts | Add the batch; add each feature with `state: building`, `batch`, `date` |
| A feature is ready for an independent check | `checking`, new `date` |
| The check finds failures | Back to `building`, with each failing done-when item under `open` |
| A feature is merged | `merged`, `date`, `commit`, `defects_fixed`; keep what is still open under `open` |
| Work stops on something outside the team | `blocked`, with the reason under `open`, and a `needs_owner` entry if the owner must act |
| The owner answers a question | Remove it from `needs_owner`; record the answer in the catalogue's decision row ("Decided YYYY-MM-DD: …") and change the features it affects |
| A batch finishes | The batch's `state` |

Each time: set `updated` to today, run `node docs/prd/tools/build-index.mjs --check`, then `node docs/prd/tools/build-html.mjs`, and tell the owner what changed in a line, with the page's path. If the page is shared somewhere (an artifact, a file share), republish it from the new build.

## Rules

- "Merged" means the code is on the main branch; whether a feature is live is the release plan's business. If the owner means "live" by finished, record that as a decision.
- A feature reaches `merged` only after its done-when items have been checked by someone other than its builder, or the `open` list says which were not.
- Never put secrets, passwords, tokens or personal data in the tracker; it is shown on the page.
- After a release, the owner may re-baseline: the catalogue's status and wave are updated to what was built (built features become wave 0), and the tracker keeps its history.
