"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import "swiper/css";

const VIDEO_WINDOW_SIZE = 10;

const LazyVideoCard = memo(function LazyVideoCard({
  video,
  index,
  onSelect,
  isActive,
  onVisibilityChange,
}) {
  const wrapperRef = useRef(null);
  const videoRef = useRef(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const wrapper = wrapperRef.current;

    if (!wrapper) {
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const nextVisible = entry.isIntersecting;

          setIsVisible(nextVisible);

          if (nextVisible) {
            setShouldLoad(true);
            onVisibilityChange(video.id, true);
            return;
          }

          onVisibilityChange(video.id, false);
        });
      },
      {
        rootMargin: "150px",
        threshold: 0.1,
      },
    );

    observer.observe(wrapper);

    return () => observer.disconnect();
  }, [video.id, onVisibilityChange]);

  useEffect(() => {
    const videoElement = videoRef.current;

    if (!videoElement || !shouldLoad) {
      return undefined;
    }

    if (isVisible && isActive) {
      videoElement.play().catch(() => undefined);
      return;
    }

    videoElement.pause();
  }, [isActive, isVisible, shouldLoad]);

  return (
    <div
      ref={wrapperRef}
      onClick={() => onSelect(index)}
      className="group relative cursor-pointer overflow-hidden rounded-[24px] border border-white/10 bg-slate-900 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)] transition duration-300 ease-out hover:-translate-y-1 hover:shadow-[0_30px_70px_-28px_rgba(0,0,0,0.92)]"
    >
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

      <div className="relative">
        {!isReady && shouldLoad ? (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/35">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white border-t-transparent" />
          </div>
        ) : null}

        <video
          ref={videoRef}
          src={shouldLoad ? video.url : undefined}
          muted
          playsInline
          preload="metadata"
          onCanPlay={() => setIsReady(true)}
          className="w-full aspect-[4/5] object-cover transition duration-500 group-hover:scale-[1.04]"
        />
      </div>

      <div className="absolute inset-x-0 bottom-0 z-20 p-4 sm:p-5">
        <div className="mb-2 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-slate-200 backdrop-blur">
          video
        </div>
        <h2 className="text-base font-semibold text-white sm:text-lg">{video.title}</h2>
      </div>
    </div>
  );
});

export default function VideoCarousel({ videos, onSelect }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [activeVideoId, setActiveVideoId] = useState(null);

  const handleSlideChange = useCallback((swiper) => {
    setActiveIndex(swiper.activeIndex);
  }, []);

  const handleVisibilityChange = useCallback((videoId, isVisible) => {
    if (isVisible) {
      setActiveVideoId(videoId);
      return;
    }

    setActiveVideoId((currentActiveVideoId) =>
      currentActiveVideoId === videoId ? null : currentActiveVideoId,
    );
  }, []);

  const windowRange = useMemo(() => {
    const safeVideosCount = Math.max(videos.length, 0);
    const maxStart = Math.max(0, safeVideosCount - VIDEO_WINDOW_SIZE);
    const start = Math.min(
      Math.max(0, activeIndex - Math.floor(VIDEO_WINDOW_SIZE / 2)),
      maxStart,
    );

    return {
      start,
      end: Math.min(start + VIDEO_WINDOW_SIZE, safeVideosCount),
    };
  }, [activeIndex, videos.length]);

  const visibleVideos = useMemo(() => {
    return videos.slice(windowRange.start, windowRange.end);
  }, [videos, windowRange]);

  const handleCardSelect = useCallback(
    (videoIndex) => {
      onSelect(videoIndex);
    },
    [onSelect],
  );

  return (
    <Swiper
      spaceBetween={16}
      slidesPerView={1.1}
      onSlideChange={handleSlideChange}
      breakpoints={{
        320: {
          slidesPerView: 1.1,
        },
        640: {
          slidesPerView: 2,
        },
        1024: {
          slidesPerView: 3.2,
        },
        1280: {
          slidesPerView: 4,
        },
      }}
      className="!overflow-visible"
    >
      {visibleVideos.map((video, index) => (
        <SwiperSlide key={video.id} className="!h-auto">
          <LazyVideoCard
            video={video}
            index={windowRange.start + index}
            onSelect={handleCardSelect}
            isActive={activeVideoId === video.id}
            onVisibilityChange={handleVisibilityChange}
          />
        </SwiperSlide>
      ))}
    </Swiper>
  );
}