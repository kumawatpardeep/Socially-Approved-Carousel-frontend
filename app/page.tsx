"use client";

import { useEffect, useState } from "react";
import api from "../services/api";
import VideoCarousel from "../components/VideoCarousel";
import VideoModal from "../components/VideoModal";

interface Video {
  id: number;
  title: string;
  url: string;
  likes: number;
  shares: number;
}

export default function Home() {
  const [videos, setVideos] = useState<Video[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [pendingLikeIds, setPendingLikeIds] = useState<Record<number, boolean>>({});
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const response = await api.get("/videos");
        setVideos(response.data);
      } catch (error) {
        console.error(error);
      }
    };

    void fetchVideos();
  }, []);

  useEffect(() => {
    if (!toastMessage) {
      return undefined;
    }

    const timeoutId = window.setTimeout(() => {
      setToastMessage("");
    }, 2200);

    return () => window.clearTimeout(timeoutId);
  }, [toastMessage]);

  const handleLike = async (videoId: number) => {
    if (pendingLikeIds[videoId]) {
      return;
    }

    const currentVideo = videos.find((video) => video.id === videoId);

    if (!currentVideo) {
      return;
    }

    const optimisticLikes = currentVideo.likes + 1;

    setPendingLikeIds((previous) => ({
      ...previous,
      [videoId]: true,
    }));

    setVideos((previousVideos) =>
      previousVideos.map((video) =>
        video.id === videoId ? { ...video, likes: optimisticLikes } : video,
      ),
    );

    try {
      const response = await api.post("/like", { videoId });

      if (response.data?.likes !== undefined) {
        setVideos((previousVideos) =>
          previousVideos.map((video) =>
            video.id === videoId ? { ...video, likes: response.data.likes } : video,
          ),
        );
      }
    } catch (error) {
      console.error(error);
      setVideos((previousVideos) =>
        previousVideos.map((video) =>
          video.id === videoId ? { ...video, likes: currentVideo.likes } : video,
        ),
      );
    } finally {
      setPendingLikeIds((previous) => {
        const nextPending = { ...previous };
        delete nextPending[videoId];
        return nextPending;
      });
    }
  };

  const handleShare = async (video: Video) => {
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({
          title: video.title,
          url: video.url,
        });
      } else if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(video.url);
      } else {
        throw new Error("Sharing is unavailable in this browser");
      }

      const response = await api.post("/share", { videoId: video.id });

      if (response.data?.shares !== undefined) {
        setVideos((previousVideos) =>
          previousVideos.map((currentVideo) =>
            currentVideo.id === video.id
              ? { ...currentVideo, shares: response.data.shares }
              : currentVideo,
          ),
        );
      }

      setToastMessage("Video shared successfully");
    } catch (error) {
      console.error(error);
      setToastMessage("Sharing failed. Please try again.");
    }
  };

  return (
    <main className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,_rgba(59,130,246,0.25),_transparent_60%)]" />

      <div className="relative mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <section className="mb-6 md:mb-8">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.4em] text-sky-300/90">
            Social Feed
          </p>
          <h1 className="text-3xl font-black tracking-tight text-white sm:text-4xl lg:text-5xl">
            Socially Approved
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
            Discover trending clips in a quick, premium-feeling carousel.
          </p>
        </section>

        <section className="rounded-[28px] border border-white/10 bg-slate-950/55 p-3 shadow-[0_20px_80px_-30px_rgba(0,0,0,0.85)] backdrop-blur md:p-4 lg:p-5">
          <VideoCarousel
            videos={videos}
            onSelect={(index: number) => setSelectedIndex(index)}
          />
        </section>
      </div>

      <VideoModal
        videos={videos}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onSelectChange={(index: number) => setSelectedIndex(index)}
        onLike={handleLike}
        onShare={handleShare}
        pendingLikeIds={pendingLikeIds}
      />

      {toastMessage ? (
        <div className="fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-slate-900/95 px-4 py-2 text-sm font-medium text-white shadow-[0_12px_32px_rgba(0,0,0,0.45)] ring-1 ring-white/10 backdrop-blur">
          {toastMessage}
        </div>
      ) : null}
    </main>
  );
}