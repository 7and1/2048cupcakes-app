# Security Policy

2048 Cupcakes is a static browser game. It does not require accounts, a backend,
or secret runtime configuration in the public repository.

## Supported Surface

Security reports should focus on the current static app surface:

- `index.html` and support pages
- `app.js`
- `styles.css`
- `service-worker.js`
- `manifest.webmanifest`
- `_headers`
- static files under `assets/`

## Reporting a Vulnerability

Please report security issues privately to the project maintainer before opening
a public issue. Include:

- the affected file or URL
- reproduction steps
- expected impact
- browser and device details when relevant

Do not include secrets, private user data, exploit payloads against third-party
systems, or unrelated infrastructure details.

## Security Boundaries

- Do not commit API tokens, account IDs, cookies, private keys, `.env` files, or
  production credential material.
- Frontend code is public by design. Any value that must remain secret must stay
  out of this repository and out of browser-delivered JavaScript.
- Local game state is stored in the player's browser local storage. It is not a
  secure storage boundary and must not be used for secrets.
- Third-party analytics, ads, or tag managers must not be added until the
  privacy policy and CSP/security headers are reviewed.

## Current Hardening

The static header config includes:

- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` denying camera, microphone, and geolocation
- `X-Frame-Options: DENY`
- `frame-ancestors 'none'` in CSP
- `object-src 'none'`
- `base-uri 'self'`

The app intentionally uses no remote scripts, no remote fonts, and no external
runtime dependencies.

## CSP Notes

The current CSP allows inline script and inline style because the static HTML
contains structured data and the game updates some visual state at runtime. Do
not tighten CSP by trial and error. If stricter CSP is desired, first refactor
inline structured data and runtime style updates, then validate in a browser.
