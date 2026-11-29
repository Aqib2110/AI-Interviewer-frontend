import {
  memo,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Circle,
} from "lucide-react";
import { formatClock } from "@/lib/format";
import { cn } from "@/lib/utils";

const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

const identity = (v) => v;
const toWholeSeconds = (v) => Math.floor(v);

function normalizeSegments(recording) {
  const raw =
    recording?.videoUrls ??
    recording?.urls ??
    recording?.videoUrl ??
    recording?.url ??
    null;

  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];

  return list
    .map((item) =>
      typeof item === "string"
        ? { url: item, duration: 0, segmentId: null }
        : {
            url: item?.url,
            duration: Number(item?.duration ?? item?.durationSec) || 0,
            segmentId: item?.segmentId ?? null,
          }
    )
    .filter((s) => Boolean(s.url));
}

function afterFrame(video, fn) {
  let done = false;
  const run = () => {
    if (done) return;
    done = true;
    fn();
  };

  if (typeof video.requestVideoFrameCallback === "function") {
    video.requestVideoFrameCallback(run);
    setTimeout(run, 250);
  } else {
    run();
  }
}

function locate(t, offsets, durations) {
  let idx = 0;
  for (let i = 0; i < offsets.length; i++) {
    if (t >= offsets[i]) idx = i;
  }
  const local = Math.max(0, t - (offsets[idx] || 0));
  const d = durations[idx];
  return { idx, local: d > 0 ? Math.min(local, d) : local };
}

function createTimeStore(initial) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    set: (next) => {
      if (Object.is(next, value)) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

function useStoreTime(store, select = identity) {
  return useSyncExternalStore(store.subscribe, () => select(store.get()));
}

const iconClass = "h-4 w-4";
const playIcon = <Play className={iconClass} />;
const pauseIcon = <Pause className={iconClass} />;
const backIcon = <RotateCcw className={iconClass} />;
const forwardIcon = <RotateCw className={iconClass} />;
const muteIcon = <VolumeX className={iconClass} />;
const unmuteIcon = <Volume2 className={iconClass} />;
const enterFullscreenIcon = <Maximize className={iconClass} />;
const exitFullscreenIcon = <Minimize className={iconClass} />;

const Ctl = memo(function Ctl({ children, onClick, disabled, label, testId }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      data-testid={testId}
      className="flex h-8 w-8 items-center justify-center rounded-md transition-colors hover:bg-white/10 hover:text-white disabled:opacity-40"
    >
      {children}
    </button>
  );
});

function findCaptionIndex(questions, time) {
  let found = -1;
  for (let i = 0; i < questions.length; i++) {
    if (questions[i].startSec <= time) found = i;
    else break;
  }
  return found;
}

const CaptionOverlay = memo(function CaptionOverlay({
  messages,
  store,
  isFullscreen = false,
}) {
  const questions = useMemo(
    () =>
      (Array.isArray(messages) ? messages : [])
        .filter((m) => m?.aiMsg && Number.isFinite(Number(m.askedAtMs)))
        .map((m) => ({ ...m, startSec: Number(m.askedAtMs) / 1000 }))
        .sort((a, b) => a.startSec - b.startSec),
    [messages]
  );

  const index = useSyncExternalStore(store.subscribe, () =>
    findCaptionIndex(questions, store.get())
  );

  const current = index >= 0 ? questions[index] : null;

  if (!current) return null;

  return (
    <div
      className={cn(
        "pointer-events-none absolute z-10 flex justify-center",
        isFullscreen ? "inset-x-3 bottom-10" : "inset-x-2 bottom-2 sm:bottom-3"
      )}
    >
      <p
        key={current.id ?? current.startSec}
        className={cn(
          "rounded-md bg-black/70 text-center leading-snug text-white",
          isFullscreen
            ? "max-w-[90%] px-3 py-2 text-sm"
            : "line-clamp-2 max-w-full px-2 py-1 text-xs sm:max-w-[90%] sm:px-3 sm:py-2 sm:text-sm"
        )}
        data-testid="video-caption"
      >
        {current.aiMsg}
      </p>
    </div>
  );
});

const TimeSlider = memo(function TimeSlider({ store, total, disabled, onSeek }) {
  const time = useStoreTime(store);
  return (
    <div className="relative px-1 py-2" data-testid="video-timeline">
      <input
        type="range"
        min={0}
        max={total > 0 ? total : 1}
        step={0.1}
        value={Math.min(time, total || 0)}
        disabled={disabled}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label="Seek video"
        className="block w-full cursor-pointer accent-blue-500 disabled:cursor-not-allowed"
      />
    </div>
  );
});

const TimeLabel = memo(function TimeLabel({ store, total }) {
  const seconds = useStoreTime(store, toWholeSeconds);
  return (
    <span
      className="ml-2 font-mono text-xs tabular-nums text-slate-400"
      data-testid="video-time"
    >
      {formatClock(seconds)} / {formatClock(total)}
    </span>
  );
});

const VideoSlot = memo(function VideoSlot({
  slot,
  src,
  isActive,
  speed,
  muted,
  register,
  handlers,
}) {
  const elRef = useRef(null);

  const setRef = useCallback(
    (el) => {
      elRef.current = el;
      register(slot, el);
    },
    [register, slot]
  );

  useEffect(() => {
    const v = elRef.current;
    if (!v) return;
    v.defaultPlaybackRate = speed;
    v.playbackRate = speed;
  }, [speed, src]);

  return (
    <video
      ref={setRef}
      src={src}
      muted={muted}
      className={cn(
        "absolute inset-0 h-full w-full object-contain",
        isActive ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      aria-hidden={!isActive}
      playsInline
      preload="auto"
      onLoadStart={(e) => {
        e.currentTarget.defaultPlaybackRate = speed;
        e.currentTarget.playbackRate = speed;
      }}
      onLoadedMetadata={(e) => handlers.updateDuration(slot, e.currentTarget)}
      onDurationChange={(e) => handlers.updateDuration(slot, e.currentTarget)}
      onProgress={(e) => handlers.updateDuration(slot, e.currentTarget)}
      onLoadedData={handlers.finishPending}
      onCanPlay={handlers.finishPending}
      onSeeked={handlers.finishPending}
      onTimeUpdate={(e) => handlers.onTimeUpdate(slot, e)}
      onPlay={() => handlers.onPlay(slot)}
      onPause={(e) => handlers.onPause(slot, e)}
      onEnded={() => handlers.onEnded(slot)}
      onError={(e) => handlers.onError(slot, e)}
    />
  );
});

export const VideoPlayer = memo(function VideoPlayer(props) {
  const { recording } = props;

  const segKey = useMemo(
    () => JSON.stringify(normalizeSegments(recording)),
    [recording]
  );
  const segments = useMemo(() => JSON.parse(segKey), [segKey]);

  return <VideoPlayerInner key={segKey} segments={segments} {...props} />;
});

function VideoPlayerInner({
  recording,
  segments,
  durationMinutes,
  candidateName,
  large = false,
  startAt = 0,
  onExpand,
  playerRef,
  recordingMode,
  messages,
  setduration,
}) {
  const urls = useMemo(() => segments.map((s) => s.url), [segments]);
  const hasVideo = urls.length > 0;
  const live = recording?.status === "recording";

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [slots, setSlots] = useState(() => [0, segments.length > 1 ? 1 : -1]);
  const [durations, setDurations] = useState(() =>
    segments.map((s) => s.duration)
  );

  const [timeStore] = useState(() => createTimeStore(Math.max(0, startAt || 0)));

  const containerRef = useRef(null);
  const videoRefs = useRef([null, null]);
  const activeRef = useRef(0);
  const segRef = useRef(0);
  const slotsRef = useRef(slots);
  const playingRef = useRef(false);
  const pendingRef = useRef(null);
  const pendingSegSeekRef = useRef(null);
  const pendingStartRef = useRef(startAt > 0 ? startAt : null);
  const appliedStartRef = useRef(startAt);
  const durationsRef = useRef(durations);
  const offsetsRef = useRef([]);
  const totalRef = useRef(0);
  const onDurationRef = useRef(setduration);

  const fallbackTotal =
    Number(recording?.durationSec) || Number(durationMinutes || 0) * 60;

  const { offsets, total, allKnown } = useMemo(() => {
    let acc = 0;
    const offs = durations.map((d) => {
      const start = acc;
      acc += d || 0;
      return start;
    });
    const known = durations.length > 0 && durations.every((d) => d > 0);
    return {
      offsets: offs,
      allKnown: known,
      total: known ? acc : Math.max(acc, fallbackTotal),
    };
  }, [durations, fallbackTotal]);

  useLayoutEffect(() => {
    offsetsRef.current = offsets;
    totalRef.current = total;
    onDurationRef.current = setduration;
  });

  useEffect(() => {
    onDurationRef.current?.(total);
  }, [total]);

  const setDurationFor = useCallback((idx, value) => {
    if (idx < 0 || !Number.isFinite(value) || value <= 0) return;
    const prev = durationsRef.current;
    if (Math.abs((prev[idx] || 0) - value) < 0.01) return;
    const next = [...prev];
    next[idx] = value;
    durationsRef.current = next;
    setDurations(next);
  }, []);

  const updateDuration = useCallback(
    (slot, video) => {
      const idx = slotsRef.current[slot];
      if (idx < 0) return;

      let d = video.duration;
      if (!(Number.isFinite(d) && d > 0) && video.seekable.length > 0) {
        d = video.seekable.end(video.seekable.length - 1);
      }
      setDurationFor(idx, d);
    },
    [setDurationFor]
  );

  const commitSwap = useCallback(
    (slot, idx) => {
      const prev = activeRef.current;

      activeRef.current = slot;
      segRef.current = idx;

      const nextIdx = idx + 1 < urls.length ? idx + 1 : -1;
      const nextSlots = [...slotsRef.current];
      nextSlots[slot] = idx;
      nextSlots[prev] = nextIdx;
      slotsRef.current = nextSlots;

      setActive(slot);
      setSlots(nextSlots);

      const nv = videoRefs.current[slot];
      if (nv) {
        timeStore.set((offsetsRef.current[idx] || 0) + nv.currentTime);
        const isPlaying = !nv.paused;
        setPlaying(isPlaying);
        playingRef.current = isPlaying;
      }

      videoRefs.current[prev]?.pause();
    },
    [urls.length, timeStore]
  );

  const finishPending = useCallback(() => {
    const p = pendingRef.current;
    if (!p || p.finishing) return;

    const v = videoRefs.current[p.slot];
    if (!v || slotsRef.current[p.slot] !== p.idx || v.readyState < 2) return;

    if (Math.abs(v.currentTime - p.local) > 0.05) {
      if (!p.seeking) {
        p.seeking = true;
        try {
          v.currentTime = p.local;
        } catch {
          pendingRef.current = null;
          setError("Unable to seek this recording.");
        }
      }
      return;
    }

    p.finishing = true;

    if (p.autoplay) {
      v.play()
        .then(() =>
          afterFrame(v, () => {
            if (pendingRef.current !== p) return;
            pendingRef.current = null;
            commitSwap(p.slot, p.idx);
          })
        )
        .catch(() => {
          if (pendingRef.current !== p) return;
          pendingRef.current = null;
          commitSwap(p.slot, p.idx);
          setPlaying(false);
          playingRef.current = false;
          setError("Unable to continue playback.");
        });
    } else {
      pendingRef.current = null;
      commitSwap(p.slot, p.idx);
    }
  }, [commitSwap]);

  const queueSwitch = useCallback(
    (idx, local, autoplay) => {
      const slot = 1 - activeRef.current;

      videoRefs.current[slot]?.pause();
      pendingRef.current = { slot, idx, local, autoplay, seeking: false };

      if (slotsRef.current[slot] !== idx) {
        const next = [...slotsRef.current];
        next[slot] = idx;
        slotsRef.current = next;
        setSlots(next);
      } else {
        finishPending();
      }
    },
    [finishPending]
  );

  const seekTo = useCallback(
    (seconds, autoplay = playingRef.current) => {
      if (live || urls.length === 0 || !Number.isFinite(seconds)) return;

      const max = totalRef.current;
      if (max <= 0) return;

      const t = clamp(seconds, 0, max);
      const { idx, local } = locate(t, offsetsRef.current, durationsRef.current);

      timeStore.set(t);
      setError("");

      if (idx === segRef.current && !pendingRef.current) {
        const v = videoRefs.current[activeRef.current];
        if (!v) return;

        try {
          v.currentTime = local;
        } catch {
          setError("Unable to seek this recording.");
          return;
        }

        if (autoplay && v.paused) v.play().catch(() => {});
        return;
      }

      queueSwitch(idx, local, autoplay);
    },
    [live, urls.length, queueSwitch, timeStore]
  );

  const seekToSegment = useCallback(
    ({ segmentId, fallbackIndex = 0, seconds = 0 }) => {
      if (live || urls.length === 0) return;

      const byId = segmentId
        ? segments.findIndex((s) => s.segmentId === segmentId)
        : -1;

      const idx = clamp(byId >= 0 ? byId : fallbackIndex, 0, urls.length - 1);

      const d = durationsRef.current;
      const known = d.length > 0 && d.every((x) => x > 0);

      if (!known) {
        pendingSegSeekRef.current = { idx, seconds };
        return;
      }

      seekTo((offsetsRef.current[idx] || 0) + seconds, true);
    },
    [live, urls.length, segments, seekTo]
  );

  useImperativeHandle(playerRef, () => ({ seekTo, seekToSegment }), [
    seekTo,
    seekToSegment,
  ]);

  const togglePlayback = useCallback(async () => {
    const video = videoRefs.current[activeRef.current];
    if (!video || live || urls.length === 0) return;

    if (pendingRef.current?.autoplay) {
      pendingRef.current.autoplay = false;
      setPlaying(false);
      playingRef.current = false;
      return;
    }

    if (video.paused) {
      if (totalRef.current > 0 && timeStore.get() >= totalRef.current - 0.25) {
        seekTo(0, true);
        return;
      }

      try {
        await video.play();
        setError("");
      } catch {
        setPlaying(false);
        playingRef.current = false;
        setError(
          "Unable to play this recording. Check the video URL and permissions."
        );
      }
    } else {
      video.pause();
    }
  }, [live, urls.length, seekTo, timeStore]);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      setError("Fullscreen is not supported here.");
    }
  }, []);

  const skipBack = useCallback(
    () => seekTo(timeStore.get() - 10),
    [seekTo, timeStore]
  );

  const skipForward = useCallback(
    () => seekTo(timeStore.get() + 10),
    [seekTo, timeStore]
  );

  const toggleMute = useCallback(() => setMuted((v) => !v), []);

  const cycleSpeed = useCallback(
    () => setSpeed((v) => (v >= 2 ? 1 : v + 0.5)),
    []
  );

  const handleEnded = useCallback(
    (slot) => {
      if (slot !== activeRef.current) return;

      const next = segRef.current + 1;
      if (next < urls.length) {
        queueSwitch(next, 0, true);
      } else {
        setPlaying(false);
        playingRef.current = false;
      }
    },
    [urls.length, queueSwitch]
  );

  const handleTimeUpdate = useCallback(
    (slot, event) => {
      if (slot !== activeRef.current || pendingRef.current) return;
      timeStore.set(
        (offsetsRef.current[segRef.current] || 0) +
          event.currentTarget.currentTime
      );
    },
    [timeStore]
  );

  const handlePlay = useCallback((slot) => {
    if (slot !== activeRef.current) return;
    setPlaying(true);
    playingRef.current = true;
  }, []);

  const handlePause = useCallback(
    (slot, event) => {
      if (slot !== activeRef.current) return;

      if (event.currentTarget.ended && segRef.current + 1 < urls.length) return;

      setPlaying(false);
      playingRef.current = false;
    },
    [urls.length]
  );

  const handleError = useCallback((slot, event) => {
    if (!event.currentTarget.getAttribute("src")) return;

    const p = pendingRef.current;
    if (slot === activeRef.current || p?.slot === slot) {
      pendingRef.current = null;
      setPlaying(false);
      playingRef.current = false;
      setError("The recording could not be loaded.");
    }
  }, []);

  const register = useCallback((slot, el) => {
    videoRefs.current[slot] = el;
  }, []);

  const handlers = useMemo(
    () => ({
      updateDuration,
      finishPending,
      onTimeUpdate: handleTimeUpdate,
      onPlay: handlePlay,
      onPause: handlePause,
      onEnded: handleEnded,
      onError: handleError,
    }),
    [
      updateDuration,
      finishPending,
      handleTimeUpdate,
      handlePlay,
      handlePause,
      handleEnded,
      handleError,
    ]
  );

  useEffect(() => {
    if (live) return undefined;

    let cancelled = false;
    const probes = [];

    segments.forEach((seg, i) => {
      if (seg.duration > 0) return;

      const probe = document.createElement("video");
      probe.preload = "metadata";
      probe.muted = true;

      const finish = (d) => {
        if (!cancelled) setDurationFor(i, d);
      };

      probe.onloadedmetadata = () => {
        if (Number.isFinite(probe.duration)) {
          finish(probe.duration);
        } else {
          probe.ontimeupdate = () => {
            probe.ontimeupdate = null;
            finish(probe.duration);
          };
          probe.currentTime = 1e101;
        }
      };

      probe.src = seg.url;
      probes.push(probe);
    });

    return () => {
      cancelled = true;
      probes.forEach((p) => {
        p.onloadedmetadata = null;
        p.ontimeupdate = null;
        p.removeAttribute("src");
        p.load();
      });
    };
  }, [segments, live, setDurationFor]);

  useEffect(() => {
    if (appliedStartRef.current !== startAt) {
      appliedStartRef.current = startAt;
      pendingStartRef.current = Math.max(0, startAt || 0);
      timeStore.set(pendingStartRef.current);
    }

    if (!allKnown) return;

    if (pendingStartRef.current !== null) {
      const t = pendingStartRef.current;
      pendingStartRef.current = null;
      seekTo(t, false);
    }

    if (pendingSegSeekRef.current) {
      const pending = pendingSegSeekRef.current;
      pendingSegSeekRef.current = null;
      seekTo((offsetsRef.current[pending.idx] || 0) + pending.seconds, true);
    }
  }, [allKnown, seekTo, startAt, timeStore]);

  useEffect(() => {
    const onChange = () =>
      setIsFullscreen(document.fullscreenElement === containerRef.current);

    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const controlsDisabled = live || !hasVideo;
  const seekDisabled = controlsDisabled || total <= 0;
  const stageClickable = !large && onExpand && !isFullscreen;
  const showCaptions = recordingMode === "camera_only";

  return (
    <div
      ref={containerRef}
      className={cn(
        "overflow-hidden rounded-xl border border-slate-800 bg-slate-950",
        isFullscreen && "flex h-full w-full flex-col rounded-none border-0"
      )}
      data-testid={large ? "video-player-large" : "video-player-inline"}
    >
      <div
        className={cn(
          "relative bg-slate-950",
          isFullscreen ? "min-h-0 flex-1" : "aspect-video",
          stageClickable && "cursor-pointer"
        )}
        onClick={stageClickable ? () => onExpand(timeStore.get()) : undefined}
        data-testid="video-stage"
      >
        {hasVideo ? (
          [0, 1].map((slot) => (
            <VideoSlot
              key={slot}
              slot={slot}
              src={slots[slot] >= 0 ? urls[slots[slot]] : undefined}
              isActive={slot === active}
              speed={speed}
              muted={muted}
              register={register}
              handlers={handlers}
            />
          ))
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-sm text-slate-400">
            <Circle className="h-8 w-8" />
            <p>Recording URL is not available.</p>
            <p className="text-xs">
              A storage key alone cannot play a recording.
            </p>
          </div>
        )}

        <div className="pointer-events-none absolute left-3 top-3 z-10 flex flex-wrap items-center gap-2">
          {live ? (
            <span className="inline-flex items-center gap-1.5 rounded bg-rose-600 px-2 py-0.5 font-mono text-[10px] font-medium text-white">
              <Circle className="h-2 w-2 animate-pulse fill-white" />
              LIVE · RECORDING
            </span>
          ) : (
            <span className="rounded bg-black/60 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              REC · {formatClock(total)}
            </span>
          )}

          <span className="rounded bg-black/60 px-2 py-0.5 text-[11px] text-white">
            {candidateName || "Candidate"}
          </span>
        </div>

        {showCaptions && hasVideo && (
          <CaptionOverlay
            messages={messages}
            store={timeStore}
            isFullscreen={isFullscreen}
          />
        )}

        {!playing && !live && hasVideo && (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              void togglePlayback();
            }}
            className="absolute inset-0 z-20 flex items-center justify-center"
            aria-label="Play recording"
          >
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-slate-950 shadow-lg transition-transform hover:scale-105">
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            </span>
          </button>
        )}

        {stageClickable && (
          <span className="pointer-events-none absolute bottom-3 right-3 z-10 rounded bg-black/60 px-2 py-1 text-[11px] text-white">
            Watch interview
          </span>
        )}
      </div>

      {error && <p className="px-4 pt-3 text-sm text-rose-400">{error}</p>}

      <div className="space-y-2.5 px-4 pb-3 pt-3">
        <TimeSlider
          store={timeStore}
          total={total}
          disabled={seekDisabled}
          onSeek={seekTo}
        />

        <div className="flex items-center gap-1 text-slate-300">
          <Ctl
            onClick={togglePlayback}
            disabled={controlsDisabled}
            label={playing ? "Pause" : "Play"}
            testId="video-play-toggle"
          >
            {playing ? pauseIcon : playIcon}
          </Ctl>

          <Ctl onClick={skipBack} disabled={seekDisabled} label="Back 10s">
            {backIcon}
          </Ctl>

          <Ctl onClick={skipForward} disabled={seekDisabled} label="Forward 10s">
            {forwardIcon}
          </Ctl>

          <Ctl onClick={toggleMute} label={muted ? "Unmute" : "Mute"}>
            {muted ? muteIcon : unmuteIcon}
          </Ctl>

          <TimeLabel store={timeStore} total={total} />

          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={cycleSpeed}
              className="rounded px-2 py-1 font-mono text-xs text-slate-300 hover:bg-white/10"
              data-testid="video-speed-button"
            >
              {speed}x
            </button>

            <Ctl
              onClick={toggleFullscreen}
              label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
              testId="video-fullscreen-button"
            >
              {isFullscreen ? exitFullscreenIcon : enterFullscreenIcon}
            </Ctl>
          </div>
        </div>
      </div>
    </div>
  );
}

export const ScreenAndCameraPlayer = (props) => (
  <VideoPlayer {...props} recordingMode="screen_and_camera" />
);

export const CameraOnlyPlayer = (props) => (
  <VideoPlayer {...props} recordingMode="camera_only" />
);

export function InterviewPlayer(props) {
  return props.recordingMode === "camera_only" ? (
    <CameraOnlyPlayer {...props} />
  ) : (
    <ScreenAndCameraPlayer {...props} />
  );
}