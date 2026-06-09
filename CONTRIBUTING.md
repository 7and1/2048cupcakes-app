# Contributing

Thanks for improving 2048 Cupcakes. Keep the project small, static, and easy to
inspect.

## Project Rules

- Keep the app as plain HTML, CSS, and JavaScript.
- Do not add a framework, package manager, bundler, or dependency install step
  unless the maintainer explicitly approves it.
- Keep root-relative URLs because the app is intended to deploy at the domain
  root.
- Preserve the original tile names, copy direction, and generated assets.
- Do not copy cupcake images, tile legends, brand names, or visual identity from
  older 2048 Cupcakes clones.
- Do not place ads, overlays, fixed bars, or large controls where they interfere
  with mobile swiping on the board.

## Security Rules

- Never commit `.env` files, tokens, cookies, private keys, deployment receipts,
  or local credential material.
- Treat browser storage as user-controlled data.
- Prefer `textContent`, `createElement`, and `appendChild` for rendering.
- Do not introduce `eval`, `new Function`, `document.write`, or unreviewed
  `innerHTML`.
- Do not add third-party scripts without a privacy, CSP, and security review.

## Validation

Run the lightweight validation script before opening a pull request:

```bash
bash scripts/validate.sh
```

For UI changes, also validate the rendered page in a real browser at desktop and
mobile widths. Check for horizontal overflow, overlapping text, broken focus
states, and swipe interference on the board.

## Public Pages and Assets

When adding, removing, or renaming a public page or asset, update all relevant
surfaces together:

- navigation links
- canonical URLs
- `sitemap.xml`
- `service-worker.js` `STATIC_ASSETS`
- `manifest.webmanifest` icons when icon assets change
- `_headers` only when cache or security behavior changes
