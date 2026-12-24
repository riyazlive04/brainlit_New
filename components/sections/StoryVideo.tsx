"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "@/lib/hooks/useReducedMotion";
import { attachStream } from "@/lib/video/attachStream";

/**
 * "The idea flies" — the BrainLIT story film, in the right half of the hero
 * (below the copy on a phone).
 *
 * Replaced the three.js hero cinematic (Dec 2026). Two cuts of the same 49s
 * film: a 9:16 one for phones held upright and a 16:9 one for everything else,
 * so neither is ever cropped. Its captions are burned into the picture.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * PLAYBACK RULES
 *
 * - SOUND ON BY DEFAULT, as far as browsers allow. Every browser refuses
 *   autoplay WITH sound until the visitor has interacted with the page (Chrome
 *   relaxes this for sites a person visits often; Safari never does). So:
 *     1. It tries to play with sound.
 *     2. If the browser refuses, it plays muted instead...
 *     3. ...and turns the sound on at the visitor's FIRST tap, click or key
 *        press anywhere on the page, restarting from the top so the voice-over
 *        is heard from its first line.
 *   No code can get past step 1's refusal; this is the closest possible.
 * - Plays when half of it is on screen and pauses when it leaves. A visitor's
 *   own pause, or their own mute, is respected from then on.
 * - Reduced motion: nothing autoplays; the poster shows with a play button,
 *   and the video is only downloaded if they press it.
 * - STREAMED ADAPTIVELY (HLS, five quality levels from 240p to 1080p) so it
 *   starts fast and keeps playing on slow phone networks: quality drops for a
 *   slow patch instead of the picture freezing. Save-Data caps it at 360p.
 *   See lib/video/attachStream.ts. A spinner shows if it ever has to wait.
 * - It does not loop. It ends on the logo and the "reserve a free parent
 *   session" card, which is the right frame to stop on.
 * - Nothing is requested until the page has loaded and the browser is idle,
 *   so it never competes with the hero text for bandwidth.
 *
 * Re-encode with scripts/encode-story-video.sh.
 * ─────────────────────────────────────────────────────────────────────────────
 */

/**
 * Folder of the current encode under public/video/hls/. Streams are cached for
 * a year, so every re-encode goes in a NEW folder (scripts/encode-story-video.sh
 * v2 ...) and this constant moves with it.
 */
const VIDEO_VERSION = "v1";

const CUTS = {
  landscape: {
    hls: `/video/hls/${VIDEO_VERSION}/landscape/master.m3u8`,
    mp4: "/video/brainlit-idea-flies-16x9.mp4",
    poster: "/video/brainlit-idea-flies-16x9-poster.webp",
  },
  portrait: {
    hls: `/video/hls/${VIDEO_VERSION}/portrait/master.m3u8`,
    mp4: "/video/brainlit-idea-flies-9x16.mp4",
    poster: "/video/brainlit-idea-flies-9x16-poster.webp",
  },
} as const;

/** Must match the `max-lg:portrait:` classes on the frame below. */
const PORTRAIT_QUERY = "(width < 64rem) and (orientation: portrait)";

function subscribePortrait(onChange: () => void) {
  const query = window.matchMedia(PORTRAIT_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const getPortrait = () => window.matchMedia(PORTRAIT_QUERY).matches;
const getPortraitOnServer = () => false;

type Status = "idle" | "playing" | "paused" | "ended";

export function StoryVideo({ className = "" }: { className?: string }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const portrait = useSyncExternalStore(
    subscribePortrait,
    getPortrait,
    getPortraitOnServer,
  );
  const reducedMotion = useReducedMotion();
  const cut = portrait ? CUTS.portrait : CUTS.landscape;

  const [near, setNear] = useState(false); // close enough to start loading
  const [idle, setIdle] = useState(false); // page loaded and browser idle
  const [inView, setInView] = useState(false); // half of it on screen
  const inViewRef = useRef(false); // the same, for event handlers
  const [status, setStatus] = useState<Status>("idle");
  const [muted, setMuted] = useState(false);
  const [started, setStarted] = useState(false); // first frame has played
  const [buffering, setBuffering] = useState(false); // waiting for data
  /** Play was pressed before autoplay was allowed (reduced motion). */
  const [requested, setRequested] = useState(false);
  /** Which cut's stream has its metadata loaded and is ready to play. */
  const [readyFor, setReadyFor] = useState<string | null>(null);

  /** The visitor paused it themselves; autoplay must not override that. */
  const userPaused = useRef(false);
  /** The visitor muted it themselves; never unmute behind their back. */
  const userMuted = useRef(false);
  /** The browser refused to autoplay with sound; waiting for a gesture. */
  const soundBlocked = useRef(false);
  /** Sound has been heard at least once (the restart only happens once). */
  const heardSound = useRef(false);

  // Two observers: one to start loading a screen early, one for playback.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const nearObserver = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setNear(true);
      },
      { rootMargin: "100% 0px" },
    );
    const viewObserver = new IntersectionObserver(
      ([entry]) => {
        inViewRef.current = entry.isIntersecting;
        setInView(entry.isIntersecting);
      },
      { threshold: 0.5 },
    );
    nearObserver.observe(section);
    viewObserver.observe(section);
    return () => {
      nearObserver.disconnect();
      viewObserver.disconnect();
    };
  }, []);

  // It sits in the hero, so it is "near" the moment the page opens. Hold the
  // download until the page has loaded and the browser is idle, so the film
  // never competes with the hero text (the LCP element) for bandwidth.
  useEffect(() => {
    let idleHandle: number | undefined;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    const begin = () => setIdle(true);
    const schedule = () => {
      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(begin, { timeout: 2000 });
      } else {
        timeoutHandle = setTimeout(begin, 300);
      }
    };
    if (document.readyState === "complete") schedule();
    else window.addEventListener("load", schedule, { once: true });
    return () => {
      window.removeEventListener("load", schedule);
      if (idleHandle !== undefined) window.cancelIdleCallback?.(idleHandle);
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    };
  }, []);

  const load = near && idle;
  const wantSource = load && (!reducedMotion || requested);

  // Attach the adaptive stream (re-attached if a phone is rotated and the
  // cut changes; the <video> is remounted by its key at the same moment).
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !wantSource) return;
    let cancelled = false;
    let detach: (() => void) | undefined;
    void attachStream(video, cut).then((undo) => {
      if (cancelled) undo();
      else detach = undo;
    });
    return () => {
      cancelled = true;
      detach?.();
    };
  }, [wantSource, cut]);

  const sourceReady = readyFor === cut.hls;
  const autoplay = (!reducedMotion || requested) && sourceReady;

  // Autoplay in view, pause out of view.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!inView) {
      if (!video.paused) video.pause();
      return;
    }
    if (!autoplay || userPaused.current || video.ended) return;

    let cancelled = false;
    const start = async () => {
      // 1. With sound, unless the visitor muted it or it was already refused.
      if (!userMuted.current && !soundBlocked.current) {
        video.muted = false;
        try {
          await video.play();
          heardSound.current = true;
          return;
        } catch (error) {
          if (cancelled) return;
          if ((error as DOMException).name !== "NotAllowedError") return;
          soundBlocked.current = true;
        }
      }
      // 2. Muted — always allowed. If even this is refused (Low Power Mode
      //    on iOS), the big play button stays up.
      video.muted = true;
      video.play().catch(() => {});
    };
    void start();
    return () => {
      cancelled = true;
    };
  }, [inView, autoplay]);

  // 3. The first gesture anywhere on the page unlocks sound. Capture phase,
  //    so it runs even if something else stops the event; gestures on the
  //    film's own controls are left to those controls.
  useEffect(() => {
    const root = sectionRef.current;
    const unlock = (event: Event) => {
      const video = videoRef.current;
      if (!video || !soundBlocked.current || userMuted.current) return;
      if (root && event.target instanceof Node && root.contains(event.target)) {
        if ((event.target as Element).closest?.("button")) return;
      }
      soundBlocked.current = false;
      video.muted = false;
      if (!heardSound.current && video.currentTime > 1) video.currentTime = 0;
      heardSound.current = true;
      if (video.paused && !video.ended && !userPaused.current && inViewRef.current) {
        video.play().catch(() => {});
      }
    };
    const events = ["pointerdown", "keydown", "touchend"] as const;
    events.forEach((name) =>
      window.addEventListener(name, unlock, { capture: true, passive: true }),
    );
    return () =>
      events.forEach((name) =>
        window.removeEventListener(name, unlock, { capture: true }),
      );
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (!sourceReady) {
      // Not loaded yet (reduced motion, or still arriving): load it, and the
      // autoplay effect starts it the moment it is ready.
      userPaused.current = false;
      setRequested(true);
      return;
    }
    if (video.paused || video.ended) {
      userPaused.current = false;
      if (video.ended) video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      userPaused.current = true;
      video.pause();
    }
  };

  const toggleSound = () => {
    const video = videoRef.current;
    if (!video) return;
    const turningOn = video.muted;
    video.muted = !turningOn;
    setMuted(!turningOn);
    userMuted.current = !turningOn;
    soundBlocked.current = false;

    if (turningOn) {
      // First time sound goes on: hear the voice-over from its first line.
      if (!heardSound.current && video.currentTime > 1) video.currentTime = 0;
      heardSound.current = true;
      userPaused.current = false;
      if (video.paused || video.ended) {
        if (video.ended) video.currentTime = 0;
        video.play().catch(() => {});
      }
    }
  };

  const playLabel =
    status === "playing"
      ? "Pause video"
      : status === "ended"
        ? "Replay video"
        : "Play video";

  return (
    <div ref={sectionRef} className={className}>
        {/* RESPONSIVE SIZING. The film is always sized by whichever runs out
            first, the column's width or the screen's height, so the whole
            frame is visible at once on every device:
              - lg+ (laptops, desktops, tablets in landscape): 16:9 cut, column
                width, capped at screen height minus header and breathing room.
              - below lg, landscape (phones on their side): 16:9 cut, full
                width, capped at screen height minus the header (72px) and a
                little air — these screens are ~320-430px tall.
              - below lg, portrait (phones, tablets upright): 9:16 cut, capped
                at screen height minus header (72px) and the control row
                beneath it (~56px), so even a 320x568 phone fits it whole.
            The min-width floor stops a very short window (a desktop browser
            dragged small) from shrinking the film to a postage stamp. */}
        <div className="relative mx-auto w-full max-w-[calc((100svh_-_12rem)_*_16_/_9)] min-w-[min(100%,20rem)] max-lg:landscape:max-w-[calc((100svh_-_7rem)_*_16_/_9)] max-lg:portrait:max-w-[calc((100svh_-_9.5rem)_*_9_/_16)] max-lg:portrait:min-w-[min(100%,12rem)] max-lg:portrait:flex max-lg:portrait:flex-col-reverse">
          <div className="relative aspect-video overflow-hidden rounded-2xl bg-ink shadow-[0_24px_60px_-20px_rgb(20_20_60/0.45)] sm:rounded-3xl max-lg:portrait:aspect-[9/16]">
            {/* Server-rendered poster, so the frame is never empty while the
              script or the video loads. The <picture> picks the same cut the
              script does. */}
            <picture>
              <source
                media={PORTRAIT_QUERY}
                srcSet={CUTS.portrait.poster}
                type="image/webp"
              />
              {/* Plain <img> inside <picture>: an art-directed poster behind a
                <video>, which next/image cannot express. */}
              <img
                src={CUTS.landscape.poster}
                alt=""
                loading="eager"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
            </picture>

            <video
              // Remount when the cut changes (a phone rotated), so the new
              // source and poster load cleanly.
              key={cut.hls}
              ref={videoRef}
              poster={cut.poster}
              // No `muted` attribute: it starts unmuted and the autoplay effect
              // mutes it only if the browser refuses sound.
              playsInline
              preload="auto"
              disablePictureInPicture
              aria-label="BrainLIT film: a boy folds a paper plane, asks AI why the first one fell, chooses a better wing himself, and his idea flies. The child is the master; AI is the tool."
              onPlay={() => setStatus("playing")}
              onLoadedMetadata={() => setReadyFor(cut.hls)}
              onPlaying={() => {
                setStarted(true);
                setBuffering(false);
              }}
              onWaiting={() => setBuffering(true)}
              onCanPlay={() => setBuffering(false)}
              onPause={(e) => {
                if (!e.currentTarget.ended) setStatus("paused");
              }}
              onEnded={() => setStatus("ended")}
              onVolumeChange={(e) => setMuted(e.currentTarget.muted)}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                started ? "opacity-100" : "opacity-0"
              }`}
            />

            {/* Spinner while playback waits for data on a slow network, so a
                pause for buffering reads as loading, not as broken. */}
            {buffering && status === "playing" && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-ink/15">
                <span
                  role="status"
                  aria-label="Loading video"
                  className="size-12 animate-spin rounded-full border-4 border-white/30 border-t-white"
                />
              </div>
            )}

            {/* Big centre play button, only while nothing is playing yet (no
              autoplay, autoplay refused, or replay at the end). */}
            {status !== "playing" && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playLabel}
                className="group absolute inset-0 flex items-center justify-center bg-ink/25 transition-colors hover:bg-ink/35 focus-visible:outline-none"
              >
                <span className="flex size-16 items-center justify-center rounded-full bg-white/95 text-ink shadow-lg ring-violet transition-transform group-focus-visible:ring-4 sm:size-20">
                  {status === "ended" ? <ReplayIcon /> : <PlayIcon large />}
                </span>
              </button>
            )}
          </div>

          {/* Control bar, kept to the LEFT: the site's floating chat button
              sits at the bottom right of the screen, right where a right-hand
              control would be. Over the bottom of the film on desktop. On a
              phone held upright it is a row ABOVE the film (flex-col-reverse
              on the wrapper): the floating chat and WhatsApp buttons span the
              bottom of a phone screen and covered it both inside the frame and
              in a row below. */}
          <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 p-3 sm:p-4 max-lg:portrait:static max-lg:portrait:justify-center max-lg:portrait:px-0 max-lg:portrait:pt-0">
            <button
              type="button"
              onClick={toggleSound}
              aria-pressed={!muted}
              className="flex min-h-11 items-center gap-2 rounded-full bg-ink/75 px-4 py-2.5 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {muted ? <MutedIcon /> : <SoundIcon />}
              {muted ? "Tap for sound" : "Sound on"}
            </button>

            {status === "playing" && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label={playLabel}
                className="flex size-11 items-center justify-center rounded-full bg-ink/75 text-white backdrop-blur-sm transition-colors hover:bg-ink/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <PauseIcon />
              </button>
            )}
          </div>
        </div>

    </div>
  );
}

function PlayIcon({ large = false }: { large?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={large ? "ml-1 size-7 sm:size-8" : "size-5"}
      fill="currentColor"
    >
      <path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="currentColor"
    >
      <rect x="6" y="5" width="4" height="14" rx="1" />
      <rect x="14" y="5" width="4" height="14" rx="1" />
    </svg>
  );
}

function ReplayIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-7 sm:size-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  );
}

function SoundIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" fill="currentColor" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M19 5a10 10 0 0 1 0 14" />
    </svg>
  );
}

function MutedIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M11 5 6 9H2v6h4l5 4V5Z" fill="currentColor" />
      <path d="m22 9-6 6" />
      <path d="m16 9 6 6" />
    </svg>
  );
}
