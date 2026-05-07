# Riplet

A local flashcard study app. Two-stage learning (multiple choice → written
answer), per-chapter sessions that resume across reloads, in-app subject
creation, and JSON import/export. Everything lives in your browser — no
backend, no accounts.

## Features

- **Two-stage flow.** Each term goes through multiple choice, then written
  answer. Get both right to master it. Wrong on written? It cycles back to
  multiple choice.
- **Auto-grade or self-grade.** Exact-match answers auto-grade as correct.
  Anything else reveals the definition and lets you decide whether you got it.
- **"I was correct" override.** Misclicked an option or graded yourself too
  harshly? Flip the verdict on either stage with one click.
- **Back one question.** Recover from accidental skips. Up to 50 steps of undo
  per session.
- **Checkpoint every 10 answers.** Two-column review (got these / missed
  these) with full definitions before you continue.
- **Multiple sessions in progress.** Different subjects — and different
  chapters within the same subject — can all be paused and resumed
  independently from the Home screen.
- **Build your own subjects.** A form-based editor for creating, editing, and
  deleting study sets without touching JSON.
- **Import / export JSON.** Share subjects between machines or back them up.
- **Bundled subjects** drop into the `subjects/` folder and appear on Home at
  startup.

## Run it locally

You need Node.js (any LTS version, 18+ is fine).

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

To build for static hosting:

```bash
npm run build
npm run preview
```

## How data is stored

| Where | What |
|---|---|
| `subjects/*.json` | Bundled subjects shipped with the repo. Read-only at runtime; use **Duplicate & edit** on Home to fork one. |
| `localStorage` `riplet:userSubjects` | Subjects you've created or imported in the browser. |
| `localStorage` `riplet:subject:<id>:session:<chapter>` | An in-progress quiz session for one (subject, chapter) pair. Cleared automatically when you finish the chapter. |
| `localStorage` `riplet:subject:<id>:history` | Append-only record of every answer for that subject. Survives session resets. |

Everything is local. Clearing your browser storage wipes user-created subjects
and progress.

## Subject schema

Both bundled JSON files and the in-app editor produce the same shape. Minimum
fields are `id`, `name`, `terms[]`. Each term needs a `term` and at least one
entry in `definitions[]`.

```jsonc
{
  "schemaVersion": 1,
  "id": "biology-cells",
  "name": "Biology — Cells",
  "description": "Cell structure and basic processes.",
  "categoriesOrder": ["Structure", "Processes"],
  "terms": [
    {
      "id": 1,
      "term": "Mitochondrion",
      "definitions": ["Organelle that produces ATP via cellular respiration."],
      "category": "Structure",
      "tags": [],
      "images": [],
      "aliases": ["mitochondria"],
      "notes": ""
    }
  ]
}
```

The loader also accepts the legacy short-key form on terms (`t`, `d`, `c`),
so older data is forward-compatible.

## Adding a bundled subject

1. Drop `subjects/<your-slug>.json` matching the schema above.
2. Restart the dev server. Your subject appears on Home next to the others.

For non-developers, use the **+ New Subject** button on Home — same shape,
no file editing required.

## Project layout

```
src/
├── App.jsx                     # routes between Home / Quiz / Editor views
├── data/
│   ├── loadSubjects.js         # merges bundled + user-created subjects
│   ├── userSubjects.js         # CRUD over localStorage user subjects
│   └── validateSubject.js      # shared schema check (editor + import)
├── state/
│   ├── session.js              # quiz reducer + undo snapshot wrapper
│   ├── persist.js              # localStorage I/O for sessions and history
│   └── selectors.js            # pure derivations (mastered, streak, etc.)
├── lib/
│   ├── shuffle.js              # Fisher-Yates
│   ├── distractors.js          # MC distractor picker
│   ├── grading.js              # exact-match grader
│   ├── exportImport.js         # JSON download / file upload helpers
│   └── useGlobalKey.js         # global keydown hook (Enter-to-advance)
└── components/                 # 13 single-responsibility components
subjects/                       # bundled subject JSON files
```

## Keyboard

- **Enter** — advance after a verdict is shown / continue from a checkpoint /
  return to home from the done screen. While typing in the answer textarea,
  Enter submits.

## Roadmap (later)

- PDF / document → terms pipeline
- Adjustable grading rigidity (strict, lenient, AI-graded)
- Split incorrect feedback (got-right vs. missed)
- Image attachments on terms
- Optional AI grading via a small local proxy server (key stays out of the
  browser bundle)

## License

[MIT](LICENSE) — use, modify, and redistribute freely.
