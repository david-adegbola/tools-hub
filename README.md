# David's Tools (`tools-hub`)

A zero-build, registry-driven website for small web calculators and utilities. Every new app lives in its own folder under `apps/` and is listed automatically on the home page via `apps.json`.

## Run locally

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Add a new tool (2 steps)

1. Create a folder under `apps/<your-tool-slug>/` with an `index.html` (you can import `../../shared/tokens.css` and `../../shared/form-validation.js` to match the hub styling and accessible form validation).
2. Add an entry to `apps.json`:

```json
{
  "slug": "your-tool-slug",
  "name": "Your Tool Name",
  "category": "Utilities",
  "summary": "One-sentence description of what this tool calculates or solves.",
  "path": "./apps/your-tool-slug/",
  "tags": ["Tag 1", "Tag 2"],
  "status": "live",
  "added": "2026-12-19"
}
```

The hub page reads `apps.json` on load, generates category filter buttons automatically, and indexes the tool for live search.

## Deploy

- **GitHub Pages:** Push to a GitHub repo and enable Pages from the `main` branch root.
- **Vercel / Netlify:** Import the repo with no build command and output directory `.`.
