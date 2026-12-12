"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

// The player is about 290 KB of JavaScript (compressed). Loaded on demand, it
// stays out of the scripts every page that imports this component must fetch
// before it hydrates (locked lessons and courses without a trailer never show
// a player), and the poster below no longer waits for it.
const loadMuxPlayer = () => import("@mux/mux-player-react");
const MuxPlayer = dynamic(loadMuxPlayer, { ssr: false });

/** Widths requested for a public poster; the videos are 1920 wide. */
const POSTER_WIDTHS = [640, 960, 1280, 1920];

/**
 * The image the player shows as its poster, as a plain <img> in the server
 * HTML. The URLs follow the player's own rule: a signed thumbnail takes its
 * options from the token, so the URL is exactly the player's and the browser
 * fetches the image once; a public one shows the frame at the start time, and
 * is requested here at the size of the slot.
 */
function posterFor(playbackId: string, startTime: number, thumbnailToken?: string) {
  const base = `https://image.mux.com/${playbackId}/thumbnail.webp`;
  if (thumbnailToken) return { src: `${base}?token=${thumbnailToken}` };
  const at = `${base}?time=${startTime}`;
  return {
    src: `${at}&width=1280`,
    srcSet: POSTER_WIDTHS.map((w) => `${at}&width=${w} ${w}w`).join(", "),
  };
}

interface MuxTokens {
  playback: string;
  thumbnail: string;
  storyboard: string;
}

interface VideoPlayerProps {
  playbackId: string;
  tokens?: MuxTokens;
  title?: string;
  startTime?: number;
  onTimeUpdate?: (currentTime: number) => void;
  onEnded?: () => void;
  /** Slugs for GA tracking */
  courseSlug?: string;
  lessonSlug?: string;
  /** Width of the player in the layout, for the poster's `sizes`. */
  sizes?: string;
}

export function VideoPlayer({
  playbackId,
  tokens,
  title,
  startTime = 0,
  onTimeUpdate,
  onEnded,
  courseSlug,
  lessonSlug,
  sizes = "(min-width: 1400px) 1336px, 100vw",
}: VideoPlayerProps) {
  const lastReportedTime = useRef(0);
  const [hasError, setHasError] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const posterImg = useRef<HTMLImageElement>(null);
  // Fetch the player when its slot is in or near the viewport. `poster` is
  // the file the browser chose for the <img> below.
  const [player, setPlayer] = useState<{ poster?: string } | null>(null);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const mount = () => {
      clearTimeout(timer);
      setPlayer((p) => p ?? { poster: posterImg.current?.currentSrc || undefined });
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        void loadMuxPlayer();
        const img = posterImg.current;
        if (!img || img.currentSrc || img.complete) return mount();
        // The browser has not chosen a file yet: wait for it (it is already
        // on its way), so the player does not fetch a second poster.
        img.addEventListener("load", mount, { once: true });
        img.addEventListener("error", mount, { once: true });
        timer = setTimeout(mount, 3000);
      },
      { rootMargin: "300px" }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
    };
  }, []);
  // If tokens fail (e.g. public playback ID), retry without them
  const [useTokens, setUseTokens] = useState(true);
  // Track video milestones (25 / 50 / 75 %)
  const firedMilestones = useRef<Set<number>>(new Set());
  const hasStartedRef = useRef(false);

  const handleTimeUpdate = useCallback(
    (event: Event) => {
      const player = event.target as HTMLVideoElement;
      const currentTime = Math.floor(player.currentTime);

      // Track first play
      if (!hasStartedRef.current && currentTime > 0) {
        hasStartedRef.current = true;
        if (courseSlug && lessonSlug) {
          trackEvent("video_start", { course_slug: courseSlug, lesson_slug: lessonSlug });
        }
      }

      // Track 25 / 50 / 75 % milestones
      if (player.duration && courseSlug && lessonSlug) {
        const pct = (currentTime / player.duration) * 100;
        for (const milestone of [25, 50, 75]) {
          if (pct >= milestone && !firedMilestones.current.has(milestone)) {
            firedMilestones.current.add(milestone);
            trackEvent("video_progress", { course_slug: courseSlug, lesson_slug: lessonSlug, percent: milestone });
          }
        }
      }

      // Debounce: only report every 5 seconds
      if (Math.abs(currentTime - lastReportedTime.current) >= 5) {
        lastReportedTime.current = currentTime;
        onTimeUpdate?.(currentTime);
      }
    },
    [onTimeUpdate, courseSlug, lessonSlug]
  );

  const handleEnded = useCallback(() => {
    if (courseSlug && lessonSlug) {
      trackEvent("video_complete", { course_slug: courseSlug, lesson_slug: lessonSlug });
    }
    onEnded?.();
  }, [onEnded, courseSlug, lessonSlug]);

  const handleError = useCallback(() => {
    if (tokens && useTokens) {
      // First failure with tokens — retry as public playback
      console.warn(
        "[video-player] Playback failed with signed tokens; retrying without tokens (public playback)."
      );
      setUseTokens(false);
    } else {
      setHasError(true);
    }
  }, [tokens, useTokens]);

  if (hasError) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-lg bg-muted text-muted-foreground">
        <AlertTriangle className="h-10 w-10 text-yellow-500" />
        <p className="text-sm font-medium">Video unavailable</p>
        <p className="max-w-md text-center text-xs">
          The video for this lesson could not be loaded. This may be because the
          Mux playback ID is not configured or the signing keys are missing.
        </p>
      </div>
    );
  }

  const activeTokens = useTokens ? tokens : undefined;
  const poster = posterFor(playbackId, startTime, activeTokens?.thumbnail);

  return (
    <div
      ref={frame}
      className="relative aspect-video w-full overflow-hidden rounded-lg bg-black"
    >
      {/* Largest element of the page on first view (lesson and course pages):
          in the HTML, sized, high priority. The player renders over it. */}
      {!posterFailed && (
        // eslint-disable-next-line @next/next/no-img-element -- Mux resizes it; a signed URL cannot go through the image optimizer
        <img
          ref={posterImg}
          key={poster.src}
          src={poster.src}
          srcSet={poster.srcSet}
          sizes={poster.srcSet ? sizes : undefined}
          alt=""
          aria-hidden="true"
          width={1280}
          height={720}
          fetchPriority="high"
          decoding="async"
          onError={() => setPosterFailed(true)}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}
      {player && (
        <MuxPlayer
          key={useTokens ? "signed" : "public"}
          playbackId={playbackId}
          tokens={activeTokens}
          // A public poster: the file the page already has, not a second one
          // at full size. A signed poster is the player's own default URL.
          poster={
            activeTokens?.thumbnail || player.poster?.includes("token=")
              ? undefined
              : player.poster
          }
          metadata={{
            video_title: title ?? "Lesson Video",
          }}
          startTime={startTime}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleEnded}
          onError={handleError}
          streamType="on-demand"
          accentColor="#000000"
          className="absolute inset-0 h-full w-full"
        />
      )}
    </div>
  );
}
