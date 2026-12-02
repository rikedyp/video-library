<script lang="ts">
  // Two stages, so YouTube is contacted only once the viewer asks for it:
  // a still frame served from our own host, then the nocookie iframe.
  import { untrack } from "svelte";
  import { assetsPrefix } from "../../lib/env";

  let {
    youtubeId,
    title,
    thumbnail,
    startSeconds = 0,
    seekKey,
  }: {
    youtubeId: string;
    title: string;
    thumbnail: string;
    /** Where a `?time=` deep link asks the player to start. */
    startSeconds?: number;
    /**
     * Changes on every navigation, so a click on the chapter already in the
     * URL still seeks back to it although `startSeconds` stays the same.
     */
    seekKey?: string;
  } = $props();

  const PLAYER_ORIGIN = "https://www.youtube-nocookie.com";

  /** How long to wait for the player to answer before seeking by reloading. */
  const PING_INTERVAL_MS = 250;
  const PING_LIMIT = 40;

  // Reset per video by the caller keying this component on the id: consent is
  // a fresh decision each time.
  //
  // Null until the viewer consents, then set once. Fixed rather than derived
  // from `startSeconds`: a loaded iframe given a new src navigates, which
  // pushes an entry onto the tab's history (Back would rewind the video rather
  // than leave the page) and reloads the whole player. A seek is a message to
  // the player instead.
  let src = $state<string | null>(null);
  let iframe = $state<HTMLIFrameElement>();
  let loaded = $state(false);
  /** The player has answered, so it will act on commands. */
  let ready = $state(false);

  function load(seconds: number): void {
    const url = new URL(`${PLAYER_ORIGIN}/embed/${youtubeId}`);
    url.searchParams.set("rel", "0");
    url.searchParams.set("autoplay", "1");
    // What lets the player take seekTo and playVideo from this page.
    url.searchParams.set("enablejsapi", "1");
    url.searchParams.set("origin", window.location.origin);
    if (seconds > 0) url.searchParams.set("start", String(seconds));
    loaded = false;
    ready = false;
    src = url.href;
  }

  /**
   * The wire format YouTube's own iframe_api script speaks. Sent by hand so
   * that script, from www.youtube.com, never loads.
   */
  function post(message: object): void {
    iframe?.contentWindow?.postMessage(JSON.stringify(message), PLAYER_ORIGIN);
  }

  function command(func: string, args: unknown[] = []): void {
    post({ event: "command", func, args });
  }

  // The player says nothing until a page announces it is listening, and may
  // not hear the first announcement, so it is repeated until it answers. One
  // that never answers leaves `ready` false, and seeks fall back to a reload.
  $effect(() => {
    if (!loaded || ready) return;
    let pings = 0;
    const ping = () => {
      if (pings++ < PING_LIMIT) {
        post({ event: "listening", id: 1, channel: "widget" });
      } else {
        clearInterval(timer);
      }
    };
    const timer = setInterval(ping, PING_INTERVAL_MS);
    ping();
    return () => clearInterval(timer);
  });

  $effect(() => {
    function onMessage(event: MessageEvent): void {
      if (event.origin !== PLAYER_ORIGIN) return;
      if (event.source !== iframe?.contentWindow) return;
      if (typeof event.data !== "string") return;
      try {
        const data = JSON.parse(event.data) as { event?: unknown } | null;
        if (data?.event === "onReady") ready = true;
      } catch {
        // Not one of the player's messages.
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  // A chapter mark clicked. Before consent there is nothing to seek, and the
  // play button starts from wherever the URL says by then. Until the player has
  // answered, reloading at the new time is the only way to get there.
  $effect(() => {
    const seconds = startSeconds;
    void seekKey;
    untrack(() => {
      if (src === null) return;
      if (ready) {
        command("seekTo", [seconds, true]);
        command("playVideo");
      } else {
        load(seconds);
      }
    });
  });

  const consentUrl = "https://support.google.com/youtube/answer/10364219";
</script>

<div class="frame">
  {#if src !== null}
    <!--
      `allow` as well as the autoplay parameter on the URL.

      A cross-origin frame gets no autoplay permission by default, so the
      parameter alone is ignored and the viewer has to press play a second time:
      once to accept YouTube, once to actually start. The click that mounts this
      frame is a user gesture, and this is what lets the frame inherit it.

      Keyed on src for the fallback reload: a fresh frame's first load adds no
      history entry, where a src change on this one would.
    -->
    {#key src}
      <iframe
        bind:this={iframe}
        {src}
        {title}
        allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
        allowfullscreen
        class:loaded
        onload={() => (loaded = true)}
      ></iframe>
    {/key}
  {:else}
    <!-- The whole still frame is the button, as on the live site. The notice
         inside it is what the viewer is agreeing to, so it is the label. -->
    <button type="button" onclick={() => load(startSeconds)}>
      <img src={thumbnail} alt="" />
      <img class="badge" src={`${assetsPrefix}/yt-big.png`} alt="" />
      <span class="notice">
        Click to load video from YouTube. This will enable YouTube tracking.
      </span>
    </button>
    <a
      class="policy"
      href={consentUrl}
      target="_blank"
      rel="noopener noreferrer">YouTube Privacy Information</a
    >
  {/if}
</div>

<style>
  .frame {
    position: relative;
    aspect-ratio: 16 / 9;
    background: var(--dyalog-video-library-thumb-bg);
  }

  iframe {
    width: 100%;
    height: 100%;
    border: 0;
    /* The frame paints before YouTube has anything in it, and the gap reads as
       a black flash over the thumbnail that was just there. */
    opacity: 0;
    transition: opacity 450ms ease-in-out;
  }

  iframe.loaded {
    opacity: 1;
  }

  /* The mount id, since the kit styles bare buttons. :global, or Svelte prunes
     the rule as unused. */
  :global(#dyalog-video-library) .frame button {
    display: block;
    width: 100%;
    height: 100%;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .badge {
    position: absolute;
    top: 50%;
    left: 50%;
    width: auto;
    height: auto;
    transform: translate(-50%, -50%);
    filter: grayscale(1) contrast(1.3);
    transition: filter 100ms;
  }

  button:hover .badge,
  button:focus-visible .badge {
    filter: none;
  }

  .notice,
  .policy {
    position: absolute;
    bottom: 1em;
    padding: 0.1ex 0.5ex;
    border-radius: var(--dyalog-video-library-radius);
    background: var(--dyalog-video-library-scrim-mid);
    color: var(--dyalog-video-library-on-scrim-strong);
    font-size: var(--dyalog-video-library-size-sm);
    text-align: left;
  }

  .notice {
    left: 1ex;
    max-width: 60%;
  }

  /* Outside the button: a link inside one is not reachable by keyboard, and on
     the live site clicking it starts the video it is explaining. */
  .policy {
    right: 1ex;
    color: var(--dyalog-video-library-on-scrim-strong);
    text-decoration: underline;
  }

  @media (max-width: 640px) {
    .notice {
      max-width: none;
      right: 1ex;
      bottom: 3em;
    }
  }
</style>
