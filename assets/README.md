# Asset Notes

The included app icons and share-card assets are original project assets for
2048 Cupcakes.

The cupcake tile PNG files under `assets/tiles/cupcakes/` are original generated
assets created for this project. They are not copied from older 2048 Cupcakes
clones, Georgetown Cupcake, bakery product photography, or any third-party tile
legend.

## Asset Rules

- Do not copy images, tile legends, or bakery names from older 2048 Cupcakes
  clones.
- Keep generated or AI-assisted assets original to this project.
- Keep source prompts, design notes, or provenance notes with the asset update
  when adding newly generated visuals.
- Update `manifest.webmanifest`, `service-worker.js`, and social meta tags when
  replacing public image assets.

## 2026-06 Tile Asset Update

Generation route:

- Native Codex image generation quality path was used for the 11 cupcake source
  images.
- Each source was generated as one centered cupcake on a flat chroma-key
  background.
- Green `#00ff00` was used for most source backgrounds. Magenta `#ff00ff` was
  used for Matcha Dream and Rainbow Frost to protect green frosting details.
- Background removal was completed locally with
  `~/.codex/skills/.system/imagegen/scripts/remove_chroma_key.py`.
- Public tile outputs were saved as 512x512 transparent PNG files.
- `assets/icon-192.png`, `assets/icon-512.png`, and
  `assets/apple-touch-icon.png` were rebuilt from the original
  `2048-ultimate-cupcake.png` tile on a pink board-style background.
- `assets/share-card.svg` is a deterministic SVG layout with exact text.
  `assets/share-card.png` was rendered from that SVG at 1200x630.

Base prompt family:

```text
Create one original cupcake game tile asset, centered, isolated, polished 2D
illustration with subtle 3D depth, consistent front three-quarter view, soft
bakery lighting, crisp frosting details, no cast shadow, no background scene,
no plate, no wrapper branding, no text, no logo, no watermark, no human hands,
no packaging, no Georgetown Cupcake resemblance, no copied existing 2048
Cupcakes imagery. Put the cupcake on a perfectly flat solid chroma-key
background for background removal. Leave generous padding around the cupcake.
```

Tile concepts:

- Vanilla Pop: vanilla cupcake, white frosting, tiny rainbow sprinkles.
- Berry Swirl: pink berry frosting swirl, small strawberry accent.
- Mocha Cloud: chocolate cupcake, mocha frosting, cocoa curl.
- Lemon Spark: pale yellow frosting, lemon zest, citrus accent.
- Blueberry Bloom: lavender-blue frosting, blueberry accent.
- Matcha Dream: green matcha frosting, matcha dust.
- Caramel Crown: caramel drizzle, crown-like frosting peak.
- Cherry Velvet: red velvet base, cherry topper.
- Coconut Snow: white coconut flakes, snowy frosting texture.
- Rainbow Frost: rainbow frosting swirl, colorful but not neon.
- Ultimate Cupcake: gold wrapper, crown/star topper, premium 2048 reward feel.

## Future Image Generation

New image assets are optional. The current UI relies on the playable board as
the primary visual object.

If a new image is generated later, prefer assets with a concrete product role:

- app icon variants
- `share-card.png`
- a lightweight brand illustration that does not compete with the board

Do not add decorative images that make the game slower or harder to inspect on
mobile.
