"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FaExpand, FaPause, FaPlay, FaRotateLeft, FaVolumeHigh, FaVolumeXmark } from "react-icons/fa6";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

const MODAL_WINDOW_SIZE = 10;

interface Video {
  id: number;
  title: string;
  url: string;
  likes: number;
  shares: number;
}

interface VideoModalProps {
  videos: Video[];
  selectedIndex: number | null;
  onClose: () => void;
  onSelectChange: (index: number) => void;
  onLike: (videoId: number) => void;
  onShare: (video: Video) => void;
  pendingLikeIds: Record<number, boolean>;
}

function formatTime(seconds: number) {
  const safeSeconds = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  const mins = Math.floor(safeSeconds / 60);
  const secs = Math.floor(safeSeconds % 60);

  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function VideoPlayer({ video, onLike, onShare, pendingLikeIds }: {
  video: Video;
  onLike: (videoId: number) => void;
  onShare: (video: Video) => void;
  pendingLikeIds: Record<number, boolean>;
}) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPaused, setIsPaused] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const wrapper = wrapperRef.current;

    if (!wrapper) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        const nextVisible = Boolean(entry?.isIntersecting);

        setIsVisible(nextVisible);

        if (nextVisible) {
          setShouldLoad(true);
        }
      },
      {
        rootMargin: "200px",
        threshold: 0.01,
      },
    );

    observer.observe(wrapper);

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const videoElement = videoRef.current;

    if (!videoElement || !shouldLoad) {
      return undefined;
    }

    if (isVisible) {
      videoElement.play().catch(() => undefined);
    } else {
      videoElement.pause();
    }

    const handleLoadedMetadata = () => {
      setDuration(videoElement.duration || 0);
      setCurrentTime(videoElement.currentTime || 0);
      setIsPaused(videoElement.paused);
      setIsMuted(videoElement.muted);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(videoElement.currentTime || 0);
    };

    const handlePlay = () => {
      setIsPaused(false);
    };

    const handlePause = () => {
      setIsPaused(true);
    };

    const handleVolumeChange = () => {
      setIsMuted(videoElement.muted);
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    videoElement.addEventListener("loadedmetadata", handleLoadedMetadata);
    videoElement.addEventListener("timeupdate", handleTimeUpdate);
    videoElement.addEventListener("play", handlePlay);
    videoElement.addEventListener("pause", handlePause);
    videoElement.addEventListener("volumechange", handleVolumeChange);
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      videoElement.removeEventListener("loadedmetadata", handleLoadedMetadata);
      videoElement.removeEventListener("timeupdate", handleTimeUpdate);
      videoElement.removeEventListener("play", handlePlay);
      videoElement.removeEventListener("pause", handlePause);
      videoElement.removeEventListener("volumechange", handleVolumeChange);
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, [isVisible, shouldLoad]);

  const progressPercentage = duration ? (currentTime / duration) * 100 : 0;

  const togglePlayPause = async () => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    if (videoElement.paused) {
      await videoElement.play().catch(() => undefined);
      return;
    }

    videoElement.pause();
  };

  const toggleMute = () => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    videoElement.muted = !videoElement.muted;
    setIsMuted(videoElement.muted);
  };

  const replayVideo = () => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    videoElement.currentTime = 0;
    videoElement.play().catch(() => undefined);
  };

  const toggleFullscreen = async () => {
    const videoElement = videoRef.current;

    if (!videoElement) {
      return;
    }

    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
        return;
      }

      await videoElement.requestFullscreen();
      setIsFullscreen(true);
    } catch (error) {
      console.error(error);
    }
  };

  const handleSeek = (event: React.ChangeEvent<HTMLInputElement>) => {
    const videoElement = videoRef.current;

    if (!videoElement || !duration) {
      return;
    }

    const nextTime = (Number(event.target.value) / 100) * duration;
    videoElement.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  return (
    <div ref={wrapperRef} className="overflow-hidden rounded-[28px] border border-white/10 bg-slate-950 shadow-[0_30px_100px_-40px_rgba(0,0,0,0.95)]">
      <div className="relative">
        {!isReady && shouldLoad ? (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-sky-400 border-t-transparent" />
          </div>
        ) : null}

        <video
          ref={videoRef}
          src={shouldLoad ? video.url : undefined}
          muted
          playsInline
          preload="metadata"
          onCanPlay={() => setIsReady(true)}
          className="w-full h-[420px] object-cover bg-slate-950"
        />
      </div>

      <div className="space-y-4 bg-slate-950 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-sky-300/80">
              Now Playing
            </p>
            <h2 className="mt-1 text-xl font-bold text-white">{video.title}</h2>
          </div>
        </div>

        <div className="rounded-2xl bg-slate-900/80 p-3 ring-1 ring-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayPause}
              className="rounded-full bg-white px-3.5 py-2.5 text-slate-950 transition hover:scale-105"
              aria-label={isPaused ? "Play video" : "Pause video"}
            >
              {isPaused ? <FaPlay size={16} /> : <FaPause size={16} />}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="rounded-full bg-slate-800 px-3.5 py-2.5 text-white transition hover:bg-slate-700"
              aria-label={isMuted ? "Unmute video" : "Mute video"}
            >
              {isMuted ? <FaVolumeXmark size={16} /> : <FaVolumeHigh size={16} />}
            </button>

            <button
              type="button"
              onClick={replayVideo}
              className="rounded-full bg-slate-800 px-3.5 py-2.5 text-white transition hover:bg-slate-700"
              aria-label="Replay video"
            >
              <FaRotateLeft size={16} />
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="ml-auto rounded-full bg-slate-800 px-3.5 py-2.5 text-white transition hover:bg-slate-700"
              aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            >
              <FaExpand size={16} />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-3 text-sm text-slate-300">
            <span className="min-w-10 text-right font-medium">{formatTime(currentTime)}</span>
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progressPercentage}
              onChange={handleSeek}
              className="w-full accent-sky-400"
              aria-label="Seek video"
            />
            <span className="min-w-10 font-medium">{formatTime(duration)}</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onLike(video.id)}
            disabled={pendingLikeIds[video.id]}
            className="rounded-full bg-rose-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-rose-400 disabled:cursor-not-allowed disabled:opacity-70"
          >
            ❤️ {video.likes}
          </button>

          <button
            type="button"
            onClick={() => onShare(video)}
            className="rounded-full bg-sky-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-400"
          >
            🔗 Share · {video.shares}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VideoModal({
  videos,
  selectedIndex,
  onClose,
  onSelectChange,
  onLike,
  onShare,
  pendingLikeIds,
}: VideoModalProps) {
  const windowStart = useMemo(() => {
    if (selectedIndex === null) {
      return 0;
    }

    const maxStart = Math.max(0, videos.length - MODAL_WINDOW_SIZE);
    return Math.min(
      Math.max(0, selectedIndex - Math.floor(MODAL_WINDOW_SIZE / 2)),
      maxStart,
    );
  }, [selectedIndex, videos.length]);

  const modalVideos = useMemo(() => {
    return videos.slice(windowStart, windowStart + MODAL_WINDOW_SIZE);
  }, [videos, windowStart]);

  const initialSlide = selectedIndex === null ? 0 : selectedIndex - windowStart;

  if (selectedIndex === null) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-3 py-6 backdrop-blur-md sm:px-4">
      <button
        type="button"
        onClick={onClose}
        className="absolute right-4 top-4 z-50 rounded-full bg-white/10 px-3 py-1 text-2xl text-white backdrop-blur transition hover:bg-white/20"
      >
        ✕
      </button>

      <div className="w-full max-w-md">
        <Swiper
          initialSlide={initialSlide}
          slidesPerView={1}
          spaceBetween={18}
          onSlideChange={(swiper) => {
            const nextIndex = windowStart + swiper.activeIndex;
            onSelectChange(nextIndex);
          }}
        >
          {modalVideos.map((video) => (
            <SwiperSlide key={video.id}>
              <VideoPlayer
                video={video}
                onLike={onLike}
                onShare={onShare}
                pendingLikeIds={pendingLikeIds}
              />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>
    </div>
  );
}