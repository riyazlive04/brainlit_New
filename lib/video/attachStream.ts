/**
 * Attach an adaptive (HLS) stream to a <video>, with fallbacks, for every
 * browser and every network.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * WHICH PLAYER, IN ORDER
 *
 *  1. Safari (macOS, and every browser on iPhone/iPad, which are all Safari
 *     underneath): native HLS. Best battery life, and no extra script.
 *  2. Everything else with Media Source Extensions (Chrome, Edge, Firefox,
 *     Samsung Internet, Android browsers): hls.js, loaded on demand. Its
 *     adaptive bitrate logic is much better than Android's built-in HLS.
 *  3. Native HLS where the browser has it but no MSE (some old Android).
 *  4. A small 480p MP4, for anything else.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * LOW-NETWORK BEHAVIOUR (hls.js)
 *
 *  - Starts on a level chosen from the connection's measured speed
 *    (navigator.connection.downlink) where the browser reports it, else a
 *    cautious 400 kbps guess; on a reported 2G connection it starts on the
 *    lightest level outright. Six levels, from 144p (~120 kbps all-in, for
 *    2G-class links) to 1080p.
 *  - Re-measures every 2s segment and steps quality up or down; a slow patch
 *    drops quality instead of freezing the picture.
 *  - Never fetches a level sharper than the player is on screen
 *    (capLevelToPlayerSize), so a phone never pays for 1080p.
 *  - Save-Data on: capped at 360p.
 *  - Buffers at most ~20s ahead, so data is not wasted on a film the visitor
 *    scrolls past.
 *  - Network errors are retried; media errors get two recovery attempts; if
 *    the stream still cannot play it falls back to the MP4 at the same point.
 * ─────────────────────────────────────────────────────────────────────────────
 */

export type StreamSource = {
  /** HLS master playlist. */
  hls: string;
  /** Small progressive MP4, last resort. */
  mp4: string;
};

type Connection = {
  downlink?: number;
  effectiveType?: string;
  saveData?: boolean;
};

function connection(): Connection | undefined {
  return (navigator as Navigator & { connection?: Connection }).connection;
}

/** Shortest side of the 360p level, i.e. 360 for 640x360 and for 360x640. */
const SAVE_DATA_MAX_SIDE = 360;

/**
 * Attaches the stream and resolves with a function that detaches it again.
 * Safe to call on a freshly mounted <video> with no src.
 */
export async function attachStream(
  video: HTMLVideoElement,
  source: StreamSource,
): Promise<() => void> {
  const detachNative = () => {
    video.removeAttribute("src");
    video.load();
  };

  const nativeHls = video.canPlayType("application/vnd.apple.mpegurl") !== "";
  const isSafari = /Apple/.test(navigator.vendor);

  // 1. Safari: native.
  if (nativeHls && isSafari) {
    video.src = source.hls;
    return detachNative;
  }

  // 2. hls.js. The light build: no subtitles, alternate audio or DRM, none of
  //    which this film uses — about half the size of the full build.
  let Hls: typeof import("hls.js/light").default | null = null;
  try {
    Hls = (await import("hls.js/light")).default;
  } catch {
    // Chunk failed to load (offline, blocked): fall through.
  }

  if (Hls && Hls.isSupported()) {
    const conn = connection();
    // On a connection the phone itself reports as 2G, start on the lightest
    // level outright rather than guessing upwards.
    const twoG = conn?.effectiveType === "2g" || conn?.effectiveType === "slow-2g";
    const hls = new Hls({
      capLevelToPlayerSize: true,
      startLevel: twoG ? 0 : -1,
      abrEwmaDefaultEstimate: conn?.downlink
        ? Math.max(150_000, conn.downlink * 1_000_000 * 0.7)
        : 400_000,
      maxBufferLength: 20,
      maxMaxBufferLength: 40,
      backBufferLength: 10,
    });

    if (conn?.saveData) {
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        let cap = 0;
        hls.levels.forEach((level, index) => {
          if (Math.min(level.width, level.height) <= SAVE_DATA_MAX_SIDE) {
            cap = index;
          }
        });
        hls.autoLevelCapping = cap;
      });
    }

    let networkRetries = 0;
    let mediaRecoveries = 0;
    let fellBack = false;
    const fallBackToMp4 = () => {
      if (fellBack) return;
      fellBack = true;
      const at = video.currentTime;
      const wasPlaying = !video.paused;
      hls.destroy();
      video.src = source.mp4;
      video.addEventListener(
        "loadedmetadata",
        () => {
          video.currentTime = at;
          if (wasPlaying) video.play().catch(() => {});
        },
        { once: true },
      );
    };

    hls.on(Hls.Events.ERROR, (_event, data) => {
      if (!data.fatal) return; // hls.js handles non-fatal ones itself
      if (data.type === Hls.ErrorTypes.NETWORK_ERROR && networkRetries < 3) {
        networkRetries += 1;
        hls.startLoad();
      } else if (
        data.type === Hls.ErrorTypes.MEDIA_ERROR &&
        mediaRecoveries < 2
      ) {
        mediaRecoveries += 1;
        hls.recoverMediaError();
      } else {
        fallBackToMp4();
      }
    });
    // A good segment resets the retry budget.
    hls.on(Hls.Events.FRAG_LOADED, () => {
      networkRetries = 0;
    });

    hls.loadSource(source.hls);
    hls.attachMedia(video);

    // Development only: lets the player be inspected from the console
    // (levels, current level, bandwidth estimate). Stripped from production.
    if (process.env.NODE_ENV !== "production") {
      (window as Window & { __storyHls?: unknown }).__storyHls = hls;
    }

    return () => {
      if (fellBack) detachNative();
      else hls.destroy();
    };
  }

  // 3 & 4.
  video.src = nativeHls ? source.hls : source.mp4;
  return detachNative;
}
