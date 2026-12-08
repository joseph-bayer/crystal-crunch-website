# Crystal Crunch website

The home page for [Pokémon Crystal Crunch](https://github.com/joseph-bayer/crystal-crunch): links to
the patch, the [Starter Injector](https://joseph-bayer.github.io/crystal-crunch-starter-injector/)
and the posts, and a daily checklist of everything you can do in the game today.

The checklist follows the device's local time and keeps ticked boxes in the browser
(`localStorage`) until local midnight, when the game's day rolls over too.

## Data

`public/data/<release>/daily.json` is each release's checklist, written by crystal-crunch's
`utils/export_website_data.py`:

```sh
python utils/export_website_data.py --release 2.1.1 --out <website>/public/data/2.1.1
```

The events come from crystal-crunch's `utils/website/daily_events.json`, kept by hand and checked
against the game's scripts by its `tests/test_website_events.py`. The page loads the release named
by `RELEASE` in `src/links.ts`.

## Commands

Node 22.18 or later, and `npm install` once.

```sh
npm test         # the day logic and the data's format
npm run typecheck
npm run dev      # the page, served from the source while you work on it
npm run build    # the page, built into dist/
npm start        # serves the built page locally
```

## Publishing

`.github/workflows/pages.yml` typechecks, tests, builds and publishes `dist/` to GitHub Pages on
every push to `main`. Set the repository's Pages source to "GitHub Actions" once, in
Settings > Pages.

Before the first publish, fill in the PokéCommunity and Hackdex links in `src/links.ts`, and the
site's address in `index.html` (the canonical link, `og:url` and the JSON-LD).
