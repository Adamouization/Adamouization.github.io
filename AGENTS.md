# Working on the retro blog

## Build and preview

- This is a Hexo 7 static site. Run `npm install` from the root; the npm scripts use the local Hexo CLI. `.github/workflows/pages.yml` uses Node 18 and `package-lock.json` for its npm cache key, then runs `npm install` and `npm run build` on pushes to `master`.
- Run `npm run build` to generate `public/`, or `npm run clean && npm run build` for a clean check. `npm run clean` removes `public/` and Hexo's `db.json` cache. Both are ignored; edit their sources.
- Run `npm run server` and open `http://localhost:4000/`. Use `npm run server -- --draft` to include drafts. Preview and validation do not require `npm run deploy`; that script invokes the Git deployer, while the Pages workflow uploads `public/` as an artifact.
- There are no npm test or lint scripts. Run `git diff --check` and a clean build; preview the changed routes. For shared theme changes, check the front page, `/page/2/`, a dated post, and a listing such as `/archives/`. Check nested-page assets and links as well as the home page.

## Content and theme

- `_config.yml` controls site-wide settings and selects the checked-in `bootstrap386` theme. Posts are Markdown in `source/_posts/`, page content is in `source/<page>/index.md`, and front matter templates are in `scaffolds/`.
- Keep post titles, dates, categories, and tags in front matter; `<!--more-->` sets the listing excerpt. Put post images in a sibling folder matching the post filename stem and follow the existing `./Post-Stem/image.ext` links. Match filename case for Linux Pages builds. Post URLs use `/:year/:month/:day/:title/`; check inbound links before changing dates or renaming files.
- In `themes/bootstrap386/`, `_config.yml` controls menus and widgets; `layout/` holds EJS templates, `_partial/` and `_widget/` sit under `layout/`, and `source/` holds browser assets. `scripts/` runs at build time, including the generator for `public/downloads/posts/*.txt`. Use Hexo's `url_for(...)` or the existing `config.root` convention for site assets and links on nested pages.
- The bundled Bootstrap 3.1.1 JS uses jQuery 2.0.3. Preserve its `data-toggle` and `*.bs.collapse` hooks; put local CSS changes in the theme's custom stylesheets. `gallery.js` wraps images inside `.content` in links; use `nofancybox` for images inside existing interactive elements.

## Responsive controls, displays, and otters

- Check navigation on both sides of the 767/768px collapse breakpoint. `navigation-keys.js` scopes bare function keys to the nav and skips editable fields and dialogs. For interactive changes, check touch, keyboard focus and Escape, reduced motion, and forced colors as applicable. Keep ARIA state in sync with the controls and keep hover-only animation optional.
- Display modes use `<html data-display>` and palette variables in `retro-display.css`. `retro-display-init.js` restores `retro-display` before paint, with DOS as the markup fallback. Keep mode IDs aligned in the navigation, early initializer, CSS, and achievements tracker; Otter Edition stays hidden until unlocked. Preserve the `retro:otter` and `retro:otter-unlocked` events and the storage fallback.
- The homepage otter lives in `layout/index.ejs` and `retro-home.js`; the peek and extra sidebar panels are front-page-only, while the reading companion belongs to individual posts. For otter or display changes, check a fresh session, the unlock flow, and persistence after reload.
