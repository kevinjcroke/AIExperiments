# AI Experiments

A collection of independent side-project experiments. Each lives in its own folder with its own README and tooling.

**Live site:** https://kevinjcroke.github.io/AIExperiments/ (deployed by `.github/workflows/pages.yml` on every push to `main`; the landing page is `site/index.html`).

| Experiment | Description |
| --- | --- |
| [`stl-food-wheel/`](stl-food-wheel/) | St. Louis World Food Wheel — spin a 3D game-show wheel of countries and get verified local restaurants for the winner. [Play it](https://kevinjcroke.github.io/AIExperiments/stl-food-wheel/) |
| [`KravMagaPhysical/`](KravMagaPhysical/) | Red Stripe Ready: plan the Krav Maga red-stripe physical test. Lock in what you can do, and the other events rebalance to what you need to pass. [Use it](https://kevinjcroke.github.io/AIExperiments/KravMagaPhysical/) |
| [`ssat-flashcards/`](ssat-flashcards/) | Upper Hand: SSAT Upper Level flashcards built from 110 real released NAEP and MCAS test questions (50 math, 60 reading), with explanations, national answer stats and mastery tracking. [Study](https://kevinjcroke.github.io/AIExperiments/ssat-flashcards/) |
| [`dojo-dues/`](dojo-dues/) | Dojo Dues: compare family dojo membership options (term × monthly or paid in full), with the cheapest highlighted, the APR you earn by paying in full, and renewals over 12 or 24 months. [Compare](https://kevinjcroke.github.io/AIExperiments/dojo-dues/) |

## Adding an experiment to the site

1. Build it into its own folder with a relative base (e.g. Vite `--base=./`).
2. Add a build step and a `cp` into `_site/<folder>` in `.github/workflows/pages.yml`.
3. Add a card for it in `site/index.html`.
4. Give it a link-preview image and Open Graph tags, and update the landing page's image. The steps are in [`CLAUDE.md`](CLAUDE.md#every-app-needs-a-link-preview-image); the renderer is `tools/og-image/render.cjs`.
