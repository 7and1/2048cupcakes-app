# 2048 Cupcakes Agent Notes

## Project Shape

- Static PWA for `2048cupcakes.app`.
- Main game files: `index.html`, `styles.css`, `app.js`, `service-worker.js`, `manifest.webmanifest`, `_headers`.
- SEO/support pages live in top-level folders with `index.html`: `how-to-play/`, `strategy/`, `cupcake-tiles/`, `unblocked/`, `privacy/`, and `terms/`.
- Visual assets live under `assets/`.
- There is no package manifest, build step, or dependency install requirement in this workspace.

## Editing Rules

- Keep the app as plain static HTML, CSS, and JavaScript unless the operator explicitly asks for a framework migration.
- Keep root-relative URLs because the app is intended to deploy at the domain root.
- When adding, removing, or renaming public pages/assets, update all relevant surfaces together:
  - navigation links and canonical URLs
  - `sitemap.xml`
  - `service-worker.js` `STATIC_ASSETS`
  - `manifest.webmanifest` icons when assets change
  - `_headers` only when cache or security policy behavior changes
- Preserve original copy, tile names, and generated assets. Do not copy branding, tile legends, or cupcake imagery from older 2048 Cupcakes clones.
- Keep mobile swipe gameplay usable. Do not place ads, overlays, fixed bars, or large controls where they interfere with the board.
- Use ASCII in new project docs unless a file already requires emoji or other Unicode for game content.

## Validation

- For small static edits, at minimum run the narrow relevant checks, such as:
  - `node --check app.js` after JavaScript changes when Node is available
  - `python3 -m json.tool manifest.webmanifest >/dev/null` after manifest changes
  - `rg` checks for changed URLs, asset names, cache entries, and canonical links
- For web/UI changes, browser QA is required before launch or deploy recommendation.
- Do not start a local Mac dev server for preview. If preview evidence is needed, use the configured OpenClaw preview/browser route from the parent operating contract.
- Do not install dependencies locally. If a tool is missing and validation cannot proceed, report the exact command and error as environment-blocked.

## Deployment Notes

- The site is suitable for static hosting such as Cloudflare Pages, Vercel, Netlify, GitHub Pages with a root custom domain, or Nginx/Apache static hosting.
- For `2048cupcakes.app`, keep these files at the site root.
- Update canonical URLs and privacy policy before adding analytics or ad scripts.
