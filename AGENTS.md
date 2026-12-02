# AGENTS.md

Guidance for anyone changing this code, whether a coding agent or a person. [README.md](README.md) covers what the app is, how to run it and how to deploy it.

## Svelte

This is Svelte 5 in runes mode only (`svelte.config.js` sets `runes: true`). Don't use legacy syntax: no `export let`, `$:`, `on:click`, `<slot>`, stores or `use:` actions. For conditional classes, prefer `class={{ ... }}` or an array to the `class:` directive.

Follow the official best practices and read them before writing Svelte:

- https://svelte.dev/docs/svelte/best-practices
- Plain-text version for agents: https://svelte.dev/docs/svelte/best-practices/llms.txt

The main points:

- `$state` is only for values that something reactive reads. Use `$state.raw` for large data that is replaced rather than mutated, such as API responses.
- Compute values with `$derived`, not with `$effect` plus an assignment. A value that depends on props is `$derived`.
- `$effect` is a last resort. Use event handlers for user actions, `{@attach}` for DOM integration, and `<svelte:window>`/`<svelte:document>` for global listeners.
- Key each blocks by a stable id, never by the index.
- Pass JS values to CSS through `style:--var` and custom properties.

Optional: the Svelte team's MCP server and skills (https://svelte.dev/docs/ai/overview) give agents docs lookup and an autofixer. In Claude Code, install them with `/plugin marketplace add sveltejs/ai-tools` and then `/plugin install svelte`.

### Where this project departs from the guide

- **Shared state lives in modules, not context.** The guide prefers context to stop state leaking between users during SSR. This app is client-only, with one user per page, so it keeps shared reactive state in module-level `*.svelte.ts` files (`src/lib/state/`, `src/lib/data/`). Follow that pattern.
- **No SvelteKit.** Routing is the small router in `src/lib/router/`: flat routes in `routes.ts`, paths with trailing slashes to match WordPress, and the `VITE_BASENAME` prefix stripped from every path. Navigate with `Link.svelte` or `navigate()`. Keep each route to a single path segment. The theme's rewrite rule forwards only those to the app (see [WordPress setup](README.md#wordpress-setup)), so a new single-segment route needs no change on the WordPress side.

## Project rules

- **The URL is the filter state.** Parse and write query parameters only through `parseFilters` and `serialiseFilters` in `src/lib/utils/browseFilters.ts`. `src/lib/state/filters.svelte.ts` derives live filters from the URL. Any new parameter goes in that file's vocabulary, or the next filter change drops it.
- **Styles share the page with WordPress and Elementor.** The app's CSS competes with the theme's stylesheets in one cascade. Before you change selectors or specificity, read the comments at the top of `src/app.css` and in `index.html`. Don't edit `public/wp-content/`, which holds copies of the host's stylesheets.
- **Runtime config is untrusted.** `dist/config.js` is hand-edited on the server. `src/lib/config.ts` validates it and warns rather than throws. Keep `public/config.example.js` in step with what `config.ts` reads.
- **Environment variables** are read and checked in `src/lib/env.ts` only. Anything new also goes in `.env` and in the `env` block of `vitest.config.ts`.

## Before you finish

```sh
npm run check
npm run lint
npm test -- --run
```

Write tests first where it's practical. Test logic and data plumbing, not exhaustive markup. Mock the API with the MSW handlers in `tests/mocks/`, and put new tests in the folder that mirrors the `src/` path.

## Style

- Prettier and ESLint decide formatting, and the pre-commit hook enforces it.
- Comments explain _why_ and state what the code guarantees. Describe the code as it is now, not how it got there or what it replaced.
- Keep changes small and focused. Commit messages are short and imperative, and say what the change does.
