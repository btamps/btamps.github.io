# billytamplin.com — Billy Tamplin's portfolio

Static site (plain HTML, CSS, JS — no build step) hosted on GitHub Pages from the `master` branch.
**Anything pushed to `master` goes live on billytamplin.com within a minute or two.** Work on a branch and only merge to `master` when Billy approves.

## Layout
- `index.html` — homepage (light/dark mode, work grid)
- `work/<project>/` — case study pages (no dark mode toggle on these)
- `tools/<tool>/` — self-contained interactive tools, each one `index.html` with its own CSS and JS
- `css/site.css` — shared styles; bump the `?v=` query string on the `<link>` when you change it so browsers reload it
- `resume/`, `contact/` — résumé page and contact form (Web3Forms)
- `images/`, `assets/` — images, favicon

## Tools
- `tools/social-studio/` — Kitebase Social Studio, a self-serve on-brand social graphic generator for a fictional brand (Kitebase). Canvas-based; templates, sizes, themes and platform safe zones are defined as data at the top of the script (`SIZES`, `PLATFORMS`, `THEMES`, `TPL`). The platform UI overlay draws on a separate canvas (`#ov`) and is never exported.

## Working style
- Billy designs in Figma first; match Figma when a frame is provided.
- Keep pages fast and dependency-free. Test at phone width (375px) and desktop.
- Preview locally with `python3 -m http.server 8000` and open http://localhost:8000
- Spell "ecommerce" without a hyphen.
