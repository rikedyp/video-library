import type { Component } from "svelte";
import Home from "../../routes/Home.svelte";
import Events from "../../components/browse/Events.svelte";
import Presenters from "../../components/browse/Presenters.svelte";
import Search from "../../routes/Search.svelte";
import Terms from "../../routes/Terms.svelte";
import Watch from "../../routes/Watch.svelte";

/**
 * Every route the app answers to. Flat: no nesting, no ranking, no path
 * params, because the URL carries all of the state in its query string.
 *
 * Each route is a single path segment, because WordPress rewrites every
 * single-segment path under the basename to the app's page and no others (see
 * "WordPress setup" in README.md). `/` is the catch-all: a segment with no
 * route here renders home. Deeper paths never reach the app, so WordPress
 * owns their 404s.
 */
export const routes: Record<string, Component> = {
  "/": Home,
  "/events/": Events,
  "/presenters/": Presenters,
  "/search/": Search,
  "/terms/": Terms,
  "/watch/": Watch,
};
