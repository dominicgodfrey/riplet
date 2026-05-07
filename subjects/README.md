# Subjects

JSON files in this folder are **bundled subjects** — they ship with the app and appear on the Home screen at startup. They are read-only at runtime; to edit one, use the **Duplicate & edit** button in the app, which forks it into a user subject in localStorage.

## How to add a bundled subject

1. Create a new file `subjects/<slug>.json` (e.g. `biology.json`).
2. Match the schema below.
3. Restart the dev server (`npm run dev`). The subject will appear on Home.

## Schema (v1)

```jsonc
{
  "schemaVersion": 1,
  "id": "<slug>",                        // stable, used as localStorage key suffix
  "name": "<Display name>",
  "description": "<Short one-liner>",
  "createdAt": "YYYY-MM-DD",
  "updatedAt": "YYYY-MM-DD",
  "source": "bundled",
  "categoriesOrder": [                   // controls Home chapter ordering
    "Category A",
    "Category B"
  ],
  "terms": [
    {
      "id": 1,                           // unique within subject, stable
      "term": "Term name",
      "definitions": ["Primary definition."],
      "category": "Category A",
      "tags": [],
      "images": [],
      "aliases": [],                     // alt strings accepted as exact-match
      "notes": ""
    }
  ]
}
```

The loader also accepts the legacy short-key shape (`t`, `d`, `c`) on terms for backward compatibility with `psych_quiz.jsx`-style data.

## Notes

- Changing `id` after the subject has been used resets per-subject progress (mastery, history) for that subject.
- Bundled subjects can be exported via the Export button on Home, then re-imported with `source: "imported"`.
- For non-developer subject creation, use the **+ New Subject** button on the Home screen — those are stored in localStorage, not here.
