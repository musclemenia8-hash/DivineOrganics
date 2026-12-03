import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Film, Image as ImageIcon } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSafeMediaUrl } from '../lib/validation';
import { resolveAdaptiveVideoUrl, useLightweightVideo } from '../lib/videoDelivery';
import { MediaSlotVisual } from './MediaSlotVisual';

interface HeroSlide {
  id: string;
  kind: 'video' | 'image';
  indexLabel: string;
  title: string;
  subtitle: string;
  url: string;
  posterUrl?: string;
}

// Strict Hero Video Playback Rule: play 6–7 seconds smoothly before crossfade transition
const HERO_VIDEO_PLAY_SECONDS = 6.5;
const HERO_VIDEO_DURATION_MS = HERO_VIDEO_PLAY_SECONDS * 1000;
const CROSSFADE_DURATION_MS = 700;

export const HeroMediaSlider: React.FC = () => {
  const { media, storefront } = useStore();
  const lightweightVideo = useLightweightVideo();
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});

  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});
  const transitionLockRef = useRef<number>(0);
  const prevCleanupTimerRef = useRef<number | null>(null);

  // STRICT sequence: EXACTLY 4 Videos followed by 4 Images (Total: 8 items)
  // Video 1 -> Video 2 -> Video 3 -> Video 4 -> Image 1 -> Image 2 -> Image 3 -> Image 4 -> repeat
  const slides: HeroSlide[] = useMemo(() => {
    const videoSlides: HeroSlide[] = media.heroVideos.slice(0, 4).map((v, i) => ({
      id: v.id || `HERO-VID-0${i + 1}`,
      kind: 'video',
      indexLabel: `Video ${i + 1} of 4 · ${v.productLabel}`,
      title: v.title || v.productLabel,
      subtitle: 'Upload hero video via Admin → Media Slots',
      url: resolveAdaptiveVideoUrl(v.url || ''),
      posterUrl: v.posterUrl,
    }));

    const imageSlides: HeroSlide[] = media.heroImages.slice(0, 4).map((img, i) => ({
      id: img.id || `HERO-IMG-0${i + 1}`,
      kind: 'image',
      indexLabel: `Image ${i + 1} of 4`,
      title: img.title || `Divine Organics Visual ${i + 1}`,
      subtitle: 'Upload hero image via Admin → Media Slots',
      url: img.url || '',
    }));

    return [...videoSlides, ...imageSlides];
  }, [media.heroVideos, media.heroImages, lightweightVideo]);

  const imageDurationMs = Math.max(3000, Math.min(9000, Number(media.heroSlideDurationMs) || 4500));

  const transitionToIndex = useCallback(
    (nextIdx: number) => {
      if (slides.length <= 1) return;
      const normalized = ((nextIdx % slides.length) + slides.length) % slides.length;
      setActiveIndex((current) => {
        if (current === normalized) return current;
        setPrevIndex(current);
        transitionLockRef.current = Date.now();
        if (prevCleanupTimerRef.current) {
          window.clearTimeout(prevCleanupTimerRef.current);
        }
        prevCleanupTimerRef.current = window.setTimeout(() => {
          setPrevIndex(null);
        }, CROSSFADE_DURATION_MS + 80);
        return normalized;
      });
    },
    [slides.length]
  );

  const goPrev = useCallback(() => {
    transitionToIndex(activeIndex - 1);
  }, [activeIndex, transitionToIndex]);

  const goNext = useCallback(() => {
    transitionToIndex(activeIndex + 1);
  }, [activeIndex, transitionToIndex]);

  useEffect(() => {
    return () => {
      if (prevCleanupTimerRef.current) {
        window.clearTimeout(prevCleanupTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (activeIndex >= slides.length && slides.length > 0) {
      setActiveIndex(0);
      setPrevIndex(null);
    }
  }, [activeIndex, slides.length]);

  const currentSlide = slides[activeIndex] || slides[0];
  const nextIndex = slides.length > 0 ? (activeIndex + 1) % slides.length : 0;

  // Imperatively control video playback so ONLY the active video plays (0:00 -> 6:00),
  // with zero overlapping playback/audio and clean pause + rewind on outgoing videos.
  useEffect(() => {
    const outgoingSlide = prevIndex !== null ? slides[prevIndex] : null;
    const pauseTimers: number[] = [];

    slides.forEach((slide, idx) => {
      if (slide.kind !== 'video') return;
      const videoEl = videoRefs.current[slide.id];
      if (!videoEl) return;

      videoEl.muted = true;
      videoEl.defaultMuted = true;

      if (idx === activeIndex) {
        if (isPaused) {
          videoEl.pause();
        } else {
          if (videoEl.currentTime >= HERO_VIDEO_PLAY_SECONDS - 0.15 || videoEl.currentTime > 0.25) {
            try {
              videoEl.currentTime = 0;
            } catch {
              // Ignore seek errors before metadata loads
            }
          }
          const playPromise = videoEl.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              // Autoplay blocked by browser policy; poster remains visible without black screen
            });
          }
        }
      } else if (outgoingSlide && slide.id === outgoingSlide.id) {
        const t = window.setTimeout(() => {
          videoEl.pause();
          try {
            videoEl.currentTime = 0;
          } catch {
            // Ignore seek errors
          }
        }, CROSSFADE_DURATION_MS);
        pauseTimers.push(t);
      } else {
        videoEl.pause();
        if (videoEl.currentTime > 0) {
          try {
            videoEl.currentTime = 0;
          } catch {
            // Ignore seek errors
          }
        }
      }
    });

    return () => {
      pauseTimers.forEach((t) => window.clearTimeout(t));
    };
  }, [activeIndex, prevIndex, isPaused, slides]);

  // Synchronized slide timer: exactly 6000ms for video slides, imageDurationMs for image slides
  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const delay = currentSlide?.kind === 'video' ? HERO_VIDEO_DURATION_MS : imageDurationMs;
    const timer = window.setTimeout(() => {
      transitionToIndex(activeIndex + 1);
    }, delay);
    return () => window.clearTimeout(timer);
  }, [activeIndex, isPaused, slides.length, currentSlide?.kind, imageDurationMs, transitionToIndex]);

  // Hard 6-second guard on video timeupdate so no video ever plays past 6.0s
  const handleVideoTimeUpdate = (slideIndex: number, e: React.SyntheticEvent<HTMLVideoElement>) => {
    if (slideIndex !== activeIndex || isPaused) return;
    const vid = e.currentTarget;
    if (vid.currentTime >= HERO_VIDEO_PLAY_SECONDS) {
      if (Date.now() - transitionLockRef.current > 900) {
        transitionToIndex(activeIndex + 1);
      }
    }
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStart.current) return;
    const touch = e.changedTouches[0];
    if (!touch) {
      touchStart.current = null;
      return;
    }
    const deltaX = touch.clientX - touchStart.current.x;
    const deltaY = touch.clientY - touchStart.current.y;
    // Only trigger slide change on deliberate horizontal swipe so vertical scrolling never jumps
    if (Math.abs(deltaX) > 45 && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
      if (deltaX > 0) goPrev();
      else goNext();
    }
    touchStart.current = null;
  };

  return (
    <section aria-label="Featured showcase" className="w-full bg-[#F5E3D8]">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 pt-4 sm:pt-6">
        <div
          className="rounded-xl overflow-hidden border border-[#263D2B]/20 bg-[#263D2B] shadow-xs"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {/* Undistorted Media Viewport — Crossfade layered slides with poster frames prevent black screens */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[540px] bg-[#263D2B] overflow-hidden">
            {slides.map((slide, idx) => {
              const isActive = idx === activeIndex;
              const isOutgoing = idx === prevIndex && !isActive;
              const isUpcoming = idx === nextIndex;
              const shouldMountVideo = isActive || isOutgoing || isUpcoming;
              const hasRealMedia = isSafeMediaUrl(slide.url);

              const layerClass = isActive
                ? 'opacity-100 z-20'
                : isOutgoing
                  ? 'opacity-100 z-10 pointer-events-none'
                  : 'opacity-0 z-0 pointer-events-none';

              return (
                <div
                  key={slide.id}
                  aria-hidden={!isActive}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out will-change-[opacity] ${layerClass}`}
                >
                  {slide.kind === 'video' && hasRealMedia ? (
                    shouldMountVideo && !failedVideos[slide.id] ? (
                      <div className="relative w-full h-full bg-[#263D2B]">
                        {isSafeMediaUrl(slide.posterUrl) && (
                          <img
                            src={slide.posterUrl}
                            alt=""
                            aria-hidden="true"
                            loading={idx === 0 ? 'eager' : 'lazy'}
                            decoding={idx === 0 ? 'sync' : 'async'}
                            className="absolute inset-0 w-full h-full object-cover"
                          />
                        )}
                        <video
                          ref={(el) => {
                            videoRefs.current[slide.id] = el;
                          }}
                          src={slide.url}
                          poster={isSafeMediaUrl(slide.posterUrl) ? slide.posterUrl : undefined}
                          muted
                          playsInline
                          preload={isActive ? 'auto' : 'metadata'}
                          onTimeUpdate={(e) => handleVideoTimeUpdate(idx, e)}
                          onError={() =>
                            setFailedVideos((prev) => ({ ...prev, [slide.id]: true }))
                          }
                          onEnded={() => {
                            if (idx === activeIndex && !isPaused) {
                              transitionToIndex(activeIndex + 1);
                            }
                          }}
                          className="relative z-10 w-full h-full object-cover"
                        />
                      </div>
                    ) : isSafeMediaUrl(slide.posterUrl) ? (
                      <img
                        src={slide.posterUrl}
                        alt={slide.title}
                        loading={idx === 0 ? 'eager' : 'lazy'}
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-[#263D2B]" />
                    )
                  ) : slide.kind === 'image' && hasRealMedia ? (
                    <img
                      src={slide.url}
                      alt={slide.title}
                      loading={idx === 0 || isUpcoming ? 'eager' : 'lazy'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MediaSlotVisual
                      alt={slide.title}
                      title={slide.title}
                      subtitle={slide.subtitle}
                      slotTag={slide.indexLabel}
                      variant="hero"
                      className="w-full h-full"
                    />
                  )}
                </div>
              );
            })}

            {/* Nut Brown Navigation Arrows */}
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous slide"
              className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] flex items-center justify-center transition-colors shadow-sm"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={goNext}
              aria-label="Next slide"
              className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] flex items-center justify-center transition-colors shadow-sm"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Forest Green Information Bar underneath Hero Video / Image */}
          <div className="bg-[#263D2B] text-[#F5E3D8] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#F5E3D8]/10">
            <div className="flex items-center gap-2.5 min-w-0">
              {currentSlide?.kind === 'video' ? (
                <Film className="w-4 h-4 text-[#A66A3F] shrink-0" />
              ) : (
                <ImageIcon className="w-4 h-4 text-[#A66A3F] shrink-0" />
              )}
              <span className="text-xs sm:text-sm font-medium text-[#F5E3D8] truncate">
                {currentSlide?.title}
              </span>
              <span className="hidden sm:inline text-xs text-[#F5E3D8]/70 font-mono tabular-nums">
                · {String(activeIndex + 1).padStart(2, '0')} / {slides.length}
              </span>
            </div>

            {/* 8 Slide Indicators: 4 Videos + 4 Images */}
            <div className="flex items-center gap-1.5">
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => transitionToIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}: ${s.title}`}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === activeIndex
                      ? 'w-7 bg-[#A66A3F]'
                      : idx < 4
                        ? 'w-2.5 bg-[#F5E3D8]/55 hover:bg-[#F5E3D8]'
                        : 'w-2 bg-[#F5E3D8]/30 hover:bg-[#F5E3D8]/75'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Section 04 Hero Text: Small editorial heading + 2–3 concise lines on Cream (#F5E3D8) */}
        <div className="max-w-2xl mx-auto text-center py-7 sm:py-9 px-2">
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B] tracking-tight">
            {storefront.heroHeading}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base text-[#263D2B]/85 leading-relaxed">
            {storefront.heroDescription}
          </p>
        </div>
      </div>
    </section>
  );
};
