# Dyalog Video Library

The front end for searching and browsing Dyalog's APL videos, events and presenters. It is a Svelte 5 single-page app. It reads from the [DCMS](https://github.com/dyalog/dcms) API and runs inside a WordPress page at `/video-library`.

WordPress serves the page and the app mounts into `#dyalog-video-library`. The app inherits the site's theme and Elementor styles, so it looks like the rest of dyalog.com.

## Featured videos

The front page's featured strip is set at runtime by `dist/config.js` on the server:

```
/wp-content/themes/dyalog-2026/video-library/dist/config.js
```

```js
window.DYALOG_VIDEO_CONFIG = {
  featured: {
    hero: "6tkUO7Wc5Tg", // YouTube id of the large slot
    heroEyebrow: "Featured Video", // label above the hero title
    secondaryIds: ["iC9floP7POU"], // the card beside the hero (one slot)
  },
};
```

To change the featured videos, edit the file and refresh the page. You don't need to rebuild. Every field is optional, and with no hero the strip shows the newest videos. The browser console reports typos, wrongly typed values and surplus ids. The event card is determined from the videos. `public/config.example.js` is the reference copy.

## Links

The URL holds all the state, so any search, filter or page of results can be bookmarked or shared.

| Path           | Shows                                                      |
| -------------- | ---------------------------------------------------------- |
| `/`            | Featured strip and all videos                              |
| `/search/`     | Search results                                             |
| `/events/`     | Events                                                     |
| `/presenters/` | Presenters A–Z                                             |
| `/watch/`      | One video: `?v=<YouTube id>`, optionally `&time=<seconds>` |
| `/terms/`      | Terms of use                                               |

List pages take these parameters:

| Parameter      | Meaning                                    |
| -------------- | ------------------------------------------ |
| `q`            | Free text query                            |
| `sort`         | `relevance`, `newest` or `oldest`          |
| `from`, `to`   | Date range (the picker works in years)     |
| `presenter_id` | Comma-separated presenter ids              |
| `event`        | Event short name                           |
| `pg`           | Page                                       |
| `perpage`      | Results per page (default 18, maximum 100) |

Other parameters, `utm_*` included, are dropped when the app next rewrites the URL (a filter change, or scrolling past the first page).

Videos play through YouTube's privacy-enhanced (`youtube-nocookie.com`) embed. The page doesn't contact YouTube until the viewer clicks play.

## Development

You need Node 22 or later.

```sh
npm install
npm run dev
```

| Script            | Does                                                        |
| ----------------- | ----------------------------------------------------------- |
| `npm run dev`     | Dev server, against the live DCMS API                       |
| `npm run build`   | Production build into `build/`                              |
| `npm run preview` | Serve the production build                                  |
| `npm run check`   | Type-check with `svelte-check`                              |
| `npm test`        | Vitest in watch mode (`npm test -- --run` for a single run) |
| `npm run lint`    | ESLint (`lint:fix` to fix)                                  |
| `npm run format`  | Prettier (`format:check` to check)                          |

The pre-commit hook runs ESLint and Prettier on staged files, then `npm run check`.

### Configuration

Build-time settings are `VITE_*` variables in `.env`. These are the API endpoints, the base path and the assets prefix. `.env.production` overrides them for `npm run build`. Put local overrides in `.env.local`, which is gitignored. `src/lib/env.ts` checks the values on startup and names any that are missing or malformed.

### The dev shell

`index.html` reproduces the live WordPress page: its body classes, its wrapper element and the order of its stylesheets. `public/wp-content/` holds copies of the host's stylesheets, and its README says how to refresh them. Don't edit those copies. The dev server proxies the site's fonts (see `vite.config.ts`), so you need a network connection for correct typography.

### Tests

The tests use Vitest, Testing Library and MSW in jsdom. API calls are intercepted by `tests/mocks/handlers.ts`, and test environment variables are fixed in `vitest.config.ts`, so tests never read `.env`. The tests cover logic and data plumbing rather than exhaustive markup.

### Layout

```
src/
  main.ts, App.svelte, app.css   entry, shell, global styles
  routes/                        one component per page
  components/                    browse/, results/, watch/, chrome/, ui/
  lib/api/                       DCMS client, response types, normalisation
  lib/data/                      list and summary loaders
  lib/state/                     shared reactive state (filters, layout, …)
  lib/router/                    small client-side router
  lib/utils/                     URL filter vocabulary, formatting
tests/                           mirrors src/
```

## Build and deploy

```sh
npm run build
```

The build writes one IIFE script and one stylesheet, `build/dist/app.js` and `build/dist/style.css`, plus the images in `build/assets/`. These paths sit under the theme folder `/wp-content/themes/dyalog-2026/video-library/`.

To deploy, copy `build/dist/` and `build/assets/` into that folder on the server. **Leave the server's `dist/config.js` in place.** The other files in `build/` (`index.html`, `config.example.js`, `dev-fonts.css`, `wp-content/`) are dev scaffolding and are not deployed.

To see which version is live, run `DyalogVideoLibrary.version` in the browser console. It reports the `version` from `package.json`.

### WordPress setup

The app lives on one WordPress page, id 7145, which uses the theme's Video Library template (`video-library.php`). The template renders the `main.site-main` wrapper and the `#dyalog-video-library` mount point that `index.html` copies for development. The theme's `functions.php` enqueues `dist/config.js`, the app script and its stylesheet.

Every app path is served by that same page. The theme sends each single-segment path under `/video-library/` to it with this rewrite rule:

```php
add_rewrite_rule('^video-library/[^/]+/?$', 'index.php?page_id=7145', 'top');
```

The app's router then picks the view, and renders the front page for a path it doesn't know. Paths with more than one segment get WordPress's 404.

WordPress caches rewrite rules in the database. After you change the rule, flush the cache: open **Settings → Permalinks** and click **Save Changes**, or run `wp rewrite flush`. If a page loads when you click through to it but gives a 404 on refresh or as a direct link, the rule is missing or the cache hasn't been flushed.

## Contributing

See [AGENTS.md](AGENTS.md) for conventions. It applies to people and coding agents alike.

## Licence

[MIT](LICENSE)
