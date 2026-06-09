# 2048cupcakes.app Public Project State

- Project type: static Cloudflare Pages deployment for `2048cupcakes.app`
- Source of truth: the public static site files in this repository
- Deploy strategy: GitHub Actions direct upload to Cloudflare Pages
- Production domain target: `https://2048cupcakes.app/`
- Secondary domain target: `https://www.2048cupcakes.app/`
- Notes:
  - Deployment credentials must live in GitHub Secrets, not in repository files.
  - Private deployment receipts and provider-specific state are intentionally not tracked.
  - Browser QA should be rerun against the live Pages or custom-domain URL after each production deploy.
