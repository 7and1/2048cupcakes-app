# 2048 Cupcakes Web App

A polished static Web App for `2048cupcakes.app`.

## What is included

- Mobile-first 2048 Cupcakes game.
- Classic, Daily Challenge, and 90-second Blitz modes.
- Local high score saving.
- One-step undo.
- Once-per-run Frosting Shuffle.
- Hint engine with board evaluation.
- Achievements and daily mini quest.
- Theme switcher: Cupcakes, Donuts, Pizza, Candy.
- Sound toggle using Web Audio.
- Share score button.
- Installable PWA with offline cache.
- SEO support pages: How to Play, Strategy, Cupcake Tiles, Unblocked, Privacy, Terms.
- Original UI, text, tile names, and generated cupcake tile assets.

## Preview and QA

This package uses root-relative URLs and a service worker, so it should be previewed from a real static host or a remote preview server rather than by double-clicking the HTML files.

In this workspace, follow the local operating contract and use the configured OpenClaw preview/browser lane for QA instead of starting a local Mac preview server.

If you export the package to another environment, any ordinary static host or web server works as long as it serves the folder at the site root.

Run the lightweight validation chain before publishing or opening a pull request:

```bash
bash scripts/validate.sh
```

## Deployment

Upload the full folder to any static hosting provider such as Cloudflare Pages, Vercel, Netlify, GitHub Pages with a root custom domain, or an ordinary Nginx/Apache static site.

For `2048cupcakes.app`, point the domain to the hosting provider and keep these files at the site root.

See `DEPLOYMENT.md` for Cloudflare Pages notes and runtime verification.

## Open source safety

- Read `SECURITY.md` before adding third-party scripts, analytics, ads, or backend features.
- Read `CONTRIBUTING.md` before changing project structure, public pages, or rendering code.
- Do not commit deployment receipts, local archives, `.env` files, credentials, browser state, or private operational notes.
- Keep generated or AI-assisted asset provenance in `assets/README.md` when adding new images.

## Notes before public launch

- Update canonical URLs if you deploy to a different domain.
- Add analytics only after updating the privacy policy.
- Keep the current original tile names and graphics. Do not copy cupcake images, old tile legends, or brand names from other 2048 Cupcakes clones.
- Test AdSense or ad placements carefully so they do not interfere with swiping on mobile.

## License

The included source code, UI copy, and generated project assets are provided under the MIT License in `LICENSE`.
