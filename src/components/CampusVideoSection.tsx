import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { sanitizeUrl } from '../utils/sanitize';

export interface CampusGalleryVideo {
  id: string;
  title: string;
  url: string;
}

interface CampusVideoSectionProps {
  videos: CampusGalleryVideo[];
}

function formatVideoTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const CampusVideoSection: React.FC<CampusVideoSectionProps> = ({ videos }) => {
  const safeVideos = useMemo(
    () =>
      videos
        .map((v) => ({ ...v, safeUrl: sanitizeUrl(v.url) }))
        .filter((v) => v.safeUrl.length > 0),
    [videos],
  );

  const preferredVideo = useMemo(() => {
    if (safeVideos.length === 0) return null;
    const campusMatch = safeVideos.find((v) =>
      /(campus|kampus|akademiya|academy|tour)/i.test(v.title),
    );
    return campusMatch || safeVideos[0];
  }, [safeVideos]);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const activeVideo =
    safeVideos.find((v) => v.id === selectedId) || preferredVideo;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  useEffect(() => {
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
  }, [activeVideo?.id]);

  if (!activeVideo) {
    return null;
  }

  const togglePlay = () => {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused || vid.ended) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const toggleMute = () => {
    const vid = videoRef.current;
    if (!vid) return;
    const nextMuted = !vid.muted;
    vid.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextVol = Number(e.target.value);
    setVolume(nextVol);
    const vid = videoRef.current;
    if (vid) {
      vid.volume = nextVol;
      vid.muted = nextVol === 0;
      setIsMuted(nextVol === 0);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextTime = Number(e.target.value);
    setCurrentTime(nextTime);
    if (videoRef.current) {
      videoRef.current.currentTime = nextTime;
    }
  };

  const toggleFullscreen = async () => {
    const wrapper = containerRef.current;
    const vid = videoRef.current as (HTMLVideoElement & {
      webkitEnterFullscreen?: () => void;
    }) | null;

    if (typeof document !== 'undefined' && document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }

    if (wrapper?.requestFullscreen) {
      await wrapper.requestFullscreen().catch(() => {
        vid?.webkitEnterFullscreen?.();
      });
      return;
    }

    vid?.webkitEnterFullscreen?.();
  };

  return (
    <section
      id="kampusimiz-haqida"
      className="border-t border-slate-200 dark:border-[#1677FF]/20 bg-white dark:bg-[#050B18]"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 lg:py-20">
        <div className="text-center max-w-2xl mx-auto">
          <p className="text-sm font-semibold text-[#1677FF] dark:text-[#00E5FF]">
            Akademiya hayoti
          </p>
          <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
            Kampusimiz haqida
          </h2>
        </div>

        <div
          ref={containerRef}
          className="mt-8 overflow-hidden rounded-2xl border border-[#1677FF]/35 bg-[#040B1A] shadow-[0_0_45px_-12px_rgba(0,229,255,0.35)]"
        >
          <div className="relative aspect-video w-full bg-[#020612]">
            <video
              ref={videoRef}
              key={activeVideo.id}
              src={activeVideo.safeUrl}
              playsInline
              preload="metadata"
              onClick={togglePlay}
              onPlay={() => setIsPlaying(true)}
              onPause={() => setIsPlaying(false)}
              onEnded={() => setIsPlaying(false)}
              onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime || 0)}
              className="h-full w-full cursor-pointer object-contain"
            />

            {!isPlaying && (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Videoni ijro etish"
                className="group absolute inset-0 flex items-center justify-center bg-[#040B1A]/35 transition-colors hover:bg-[#040B1A]/20"
              >
                <span className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-full border border-[#00E5FF]/60 bg-[#071329]/85 text-[#00E5FF] shadow-[0_0_32px_rgba(0,229,255,0.45)] backdrop-blur-md transition-transform duration-300 group-hover:scale-110">
                  <Play className="h-7 w-7 sm:h-8 sm:w-8 translate-x-0.5 fill-current" />
                </span>
              </button>
            )}
          </div>

          {/* Custom Video Controls */}
          <div className="border-t border-[#1677FF]/25 bg-[#071329]/95 px-3 sm:px-5 py-3 text-white backdrop-blur-md">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pauza' : 'Ijro etish'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1677FF]/40 bg-[#050B18] text-[#00E5FF] hover:border-[#00E5FF] transition-colors"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 translate-x-0.5" />}
              </button>

              <span className="font-mono text-[11px] sm:text-xs text-slate-300 tabular-nums shrink-0">
                {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
              </span>

              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={Math.min(currentTime, duration || 100)}
                onChange={handleSeek}
                aria-label="Video vaqti"
                className="h-1.5 flex-1 cursor-pointer accent-[#00E5FF]"
              />

              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={isMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#1677FF]/40 bg-[#050B18] text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="h-4 w-4" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="Ovoz balandligi"
                  className="w-16 cursor-pointer accent-[#00E5FF]"
                />
              </div>

              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? 'Ovozni yoqish' : 'Ovozni o‘chirish'}
                className="sm:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1677FF]/40 bg-[#050B18] text-slate-200"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'To‘liq ekrandan chiqish' : 'To‘liq ekran'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1677FF]/40 bg-[#050B18] text-slate-200 hover:border-[#00E5FF] hover:text-[#00E5FF] transition-colors"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        <p className="mt-5 text-center font-display text-base sm:text-lg font-bold tracking-wide text-slate-900 dark:text-white">
          CAMPUS AYTI ACADEMY — <span className="text-[#1677FF] dark:text-[#00E5FF]">Kelajak sari birgalikda!</span>
        </p>

        {safeVideos.length > 1 && (
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {safeVideos.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedId(v.id)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                  v.id === activeVideo.id
                    ? 'border-[#00E5FF] bg-[#071329] text-[#00E5FF]'
                    : 'border-slate-300 dark:border-[#1677FF]/30 text-slate-600 dark:text-slate-300 hover:border-[#00E5FF]/60'
                }`}
              >
                {v.title}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
