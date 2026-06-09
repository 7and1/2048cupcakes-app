# Deployment

2048 Cupcakes is a static site. It can be deployed to Cloudflare Pages, Vercel,
Netlify, GitHub Pages, or any ordinary static host.

## Build

There is no build step. Serve the repository root as the site root.

Required root files:

- `index.html`
- `styles.css`
- `app.js`
- `service-worker.js`
- `manifest.webmanifest`
- `_headers` when the host supports Cloudflare Pages-style headers
- `robots.txt`
- `sitemap.xml`
- `assets/`
- support page directories such as `how-to-play/`, `strategy/`,
  `cupcake-tiles/`, `unblocked/`, `privacy/`, and `terms/`

## Cloudflare Pages

This repository includes a GitHub Actions workflow for Cloudflare Pages direct
upload. Configure these GitHub repository secrets:

- `CLOUDFLARE_API_TOKEN`
- `CLOUDFLARE_ACCOUNT_ID`

The token should be scoped to the minimum Pages permissions needed for this
project. Do not commit token values or account-specific private notes.

## Custom Domains

If deploying to a different domain, update:

- canonical URLs in HTML pages
- Open Graph URLs and image URLs
- `sitemap.xml`
- privacy policy wording if analytics or ads are added

## Runtime Verification

After deployment, check:

- root page returns `200`
- `styles.css`, `app.js`, `service-worker.js`, and manifest return `200`
- browser loads the board and creates 16 grid cells
- mobile swipe gestures work on the board
- no horizontal overflow at common mobile widths
- service worker updates after `CACHE_NAME` changes
