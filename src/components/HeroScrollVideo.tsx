import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Play, BookOpen, ChevronDown } from 'lucide-react';
import { audioEngine } from '../utils/audioSynth';
import { SabavaLogo } from './SabavaLogo';

interface HeroProps {
  onExploreClick: () => void;
  onQuickPlay: () => void;
}

export const HeroScrollVideo: React.FC<HeroProps> = ({ onExploreClick, onQuickPlay }) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [isAutoScrolling, setIsAutoScrolling] = useState(false);
  const isAutoScrollingRef = useRef(false);
  const stopAutoScrollCleanupsRef = useRef<(() => void) | null>(null);

  // Dynamic video source for mobile portrait vs desktop landscape
  const [videoSrc, setVideoSrc] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 768 || (window.innerHeight > window.innerWidth && window.innerWidth < 1024);
      return isMobile ? '/hero-mobile.mp4' : '/hero.mp4';
    }
    return '/hero.mp4';
  });

  // Watch for viewport and orientation changes to swap video source smoothly
  useEffect(() => {
    const handleResize = () => {
      const isMobile = window.innerWidth < 768 || (window.innerHeight > window.innerWidth && window.innerWidth < 1024);
      const targetSrc = isMobile ? '/hero-mobile.mp4' : '/hero.mp4';
      setVideoSrc((prev) => (prev !== targetSrc ? targetSrc : prev));
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Sync ref with state
  useEffect(() => {
    isAutoScrollingRef.current = isAutoScrolling;
  }, [isAutoScrolling]);

  // Smooth scroll & video scrub damping engine
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    video.pause();
    video.muted = true;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      video.currentTime = 0;
      return;
    }

    let targetTime = 0;
    let smoothedTime = 0;
    let lastTime = performance.now();
    let isSeeking = false;
    let pendingSeekTime: number | null = null;
    let animationFrameId: number;

    const performSeek = (time: number) => {
      if (!video || !video.duration || isNaN(video.duration)) return;
      const clamped = Math.max(0, Math.min(video.duration - 0.01, time));

      if (isSeeking) {
        pendingSeekTime = clamped;
        return;
      }

      if (Math.abs(video.currentTime - clamped) < 0.02) return;

      isSeeking = true;
      try {
        if ('fastSeek' in video && typeof (video as any).fastSeek === 'function') {
          (video as any).fastSeek(clamped);
        } else {
          video.currentTime = clamped;
        }
      } catch (err) {
        isSeeking = false;
      }
    };

    const onSeeked = () => {
      isSeeking = false;
      if (pendingSeekTime !== null) {
        const nextTime = pendingSeekTime;
        pendingSeekTime = null;
        performSeek(nextTime);
      }
    };

    const updateScrollProgress = () => {
      if (isAutoScrollingRef.current) return;
      const scrollY = window.scrollY || window.pageYOffset;
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      const progress = Math.min(Math.max(scrollY / maxScroll, 0), 1);

      if (video.duration && !isNaN(video.duration)) {
        targetTime = progress * video.duration;
      }
    };

    // Restrict extreme, jarring scroll spikes to preserve video beauty and smooth animation
    let lastWheelTime = 0;
    const onWheel = (e: WheelEvent) => {
      if (isAutoScrollingRef.current) return;

      // Detect harsh flick spikes (e.g. delta > 120px in a single wheel tick)
      const absDelta = Math.abs(e.deltaY);
      const now = performance.now();
      if (absDelta > 110 && now - lastWheelTime < 80) {
        // Soften harsh burst by capping scroll jump
        e.preventDefault();
        const cappedDelta = Math.sign(e.deltaY) * 60;
        window.scrollBy({ top: cappedDelta, behavior: 'smooth' });
      }
      lastWheelTime = now;
    };

    const renderLoop = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (!isAutoScrollingRef.current) {
        if (video && video.duration && !isNaN(video.duration)) {
          const factor = 1 - Math.exp(-dt * 18);
          smoothedTime += (targetTime - smoothedTime) * factor;

          if (Math.abs(smoothedTime - targetTime) < 0.005) {
            smoothedTime = targetTime;
          }

          performSeek(smoothedTime);
        }
      }

      animationFrameId = requestAnimationFrame(renderLoop);
    };

    video.addEventListener('seeked', onSeeked);
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('scroll', updateScrollProgress, { passive: true });
    window.addEventListener('resize', updateScrollProgress);
    updateScrollProgress();

    const onLoadedMetadata = () => {
      setVideoError(false);
      video.pause();
      updateScrollProgress();
    };

    const onError = () => {
      setVideoError(true);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('error', onError);

    animationFrameId = requestAnimationFrame(renderLoop);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('scroll', updateScrollProgress);
      window.removeEventListener('resize', updateScrollProgress);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('error', onError);
      video.removeEventListener('seeked', onSeeked);
      cancelAnimationFrame(animationFrameId);
    };
  }, [videoSrc]);

  // Smooth cinematic travel to stories section at natural video playback speed
  const scrollToStoriesWithVideoSpeed = useCallback(() => {
    if (isAutoScrollingRef.current) return;

    audioEngine.playSparkleChime(659);
    setIsAutoScrolling(true);
    isAutoScrollingRef.current = true;

    const video = videoRef.current;
    const showcaseEl = document.getElementById('audiobooks-showcase') || document.querySelector('main');
    const startY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );

    // Calculate showcase target scroll offset
    let targetY = maxScroll;
    if (showcaseEl) {
      const rect = showcaseEl.getBoundingClientRect();
      targetY = Math.min(maxScroll, Math.max(0, startY + rect.top - 80));
    }

    const distance = targetY - startY;
    if (Math.abs(distance) < 20) {
      setIsAutoScrolling(false);
      isAutoScrollingRef.current = false;
      return;
    }

    const startProgress = startY / maxScroll;
    const targetProgress = targetY / maxScroll;
    const progressDiff = Math.abs(targetProgress - startProgress);

    const videoDuration = (video?.duration && !isNaN(video.duration) && video.duration > 1)
      ? video.duration
      : 8;

    // The scroll duration matches exactly the natural video playback duration for that segment
    const durationMs = Math.max(1000, progressDiff * videoDuration * 1000);
    const startTime = performance.now();

    // Start video playback naturally if moving forward so it renders at full 60fps
    if (video) {
      const currentVideoTime = Math.max(0, Math.min(videoDuration - 0.01, startProgress * videoDuration));
      video.currentTime = currentVideoTime;
      video.play().catch(() => {});
    }

    // Prevent user from interrupting cinematic scroll
    const preventScroll = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const preventKeyScroll = (e: KeyboardEvent) => {
      const keys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar'];
      if (keys.includes(e.key)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('keydown', preventKeyScroll, { passive: false });

    const cleanup = () => {
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('keydown', preventKeyScroll);
      if (video) {
        video.pause();
        if (video.duration) {
          const finalTime = Math.max(0, Math.min(video.duration - 0.05, targetProgress * video.duration));
          video.currentTime = finalTime;
        }
      }
      setIsAutoScrolling(false);
      isAutoScrollingRef.current = false;
      stopAutoScrollCleanupsRef.current = null;
    };

    stopAutoScrollCleanupsRef.current = cleanup;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);

      // Linear progress perfectly tracks normal video playback velocity
      const currentY = startY + distance * progress;
      window.scrollTo(0, currentY);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        window.scrollTo(0, targetY);
        cleanup();
      }
    };

    requestAnimationFrame(tick);
  }, []);

  // Automatic locked full story scroll synced with video duration (~10 seconds)
  const startStoryAutoScroll = useCallback(() => {
    if (isAutoScrollingRef.current) return;

    audioEngine.playSparkleChime(784);
    onQuickPlay();
    setIsAutoScrolling(true);
    isAutoScrollingRef.current = true;

    const video = videoRef.current;
    const duration = (video?.duration && !isNaN(video.duration) && video.duration > 1)
      ? video.duration
      : 8;
    const durationMs = duration * 1000;

    const startY = window.scrollY || window.pageYOffset;
    const maxScroll = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    const distance = maxScroll - startY;
    const startTime = performance.now();

    // Prevent user from manually scrolling / cancelling during story scroll
    const preventScroll = (e: Event) => {
      e.preventDefault();
      e.stopPropagation();
      return false;
    };

    const preventKeyScroll = (e: KeyboardEvent) => {
      const keys = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar'];
      if (keys.includes(e.key)) {
        e.preventDefault();
      }
    };

    window.addEventListener('wheel', preventScroll, { passive: false });
    window.addEventListener('touchmove', preventScroll, { passive: false });
    window.addEventListener('keydown', preventKeyScroll, { passive: false });

    // Play video smoothly in sync
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }

    const cleanup = () => {
      window.removeEventListener('wheel', preventScroll);
      window.removeEventListener('touchmove', preventScroll);
      window.removeEventListener('keydown', preventKeyScroll);
      if (video) {
        video.pause();
        if (video.duration) {
          video.currentTime = video.duration - 0.05;
        }
      }
      setIsAutoScrolling(false);
      isAutoScrollingRef.current = false;
      stopAutoScrollCleanupsRef.current = null;
    };

    stopAutoScrollCleanupsRef.current = cleanup;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);

      // Smooth continuous scroll progression
      const currentY = startY + distance * progress;
      window.scrollTo(0, currentY);

      if (progress < 1) {
        requestAnimationFrame(tick);
      } else {
        window.scrollTo(0, maxScroll);
        cleanup();
      }
    };

    requestAnimationFrame(tick);
  }, [onQuickPlay]);

  return (
    <>
      {/* FULL-VIEWPORT MUTED VIDEO (object-fit: cover, playsinline) */}
      <div className="fixed inset-0 w-full h-full pointer-events-none z-0 overflow-hidden bg-slate-950">
        <video
          ref={videoRef}
          key={videoSrc}
          src={videoSrc}
          muted
          playsInline
          preload="auto"
          className={`w-full h-full object-cover pointer-events-none ${
            videoError ? 'hidden' : 'block'
          }`}
        />

        {/* Fallback Screen if video file is missing */}
        {videoError && (
          <div className="absolute inset-0 bg-slate-900 flex flex-col items-center justify-center text-center p-6 pointer-events-auto">
            <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-3xl mb-3 text-white">
              📖
            </div>
            <h3 className="text-xl font-bold text-white mb-2">
              صباوا؛ سرزمین قصه‌ها
            </h3>
          </div>
        )}
      </div>

      {/* HERO SECTION: Spacious layout allowing 3D book in center to shine */}
      <section id="hero-section" className="relative z-10 min-h-screen w-full flex flex-col justify-between pt-24 pb-8 px-4 sm:px-8 pointer-events-none">
        {/* Top spacer */}
        <div className="w-full h-12" />

        {/* Hero Bottom Content (positioned cleanly below the 3D book) */}
        <div className="w-full max-w-3xl mx-auto text-center mt-auto py-2 flex flex-col items-center pointer-events-auto">
          {/* Big Cropped Sabava Logo Image (10% cropped from borders) */}
          <div className="mb-3 relative group flex items-center justify-center">
            <img
              src="/sabava-hero-cropped.png"
              alt="صباآوا - Sabava Audiobooks"
              className="w-48 sm:w-64 md:w-80 lg:w-96 max-w-full h-auto object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.55)] transition-transform duration-300 hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>

          <h1 className="text-2xl sm:text-4xl md:text-5xl font-black text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.8)] mb-2 leading-tight">
            صباآوا؛ سرزمین قصه‌ها
          </h1>

          <p className="text-xs sm:text-sm text-white/90 font-medium drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)] mb-5 max-w-md mx-auto">
            با اسکرول کردن صفحه، کتاب جادویی ورق می‌خورد.
          </p>

          {/* Minimal CTA Buttons */}
          <div className="flex items-center justify-center gap-3 mb-3">
            <button
              onClick={startStoryAutoScroll}
              disabled={isAutoScrolling}
              className={`cursor-pointer inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full text-white font-bold text-xs sm:text-sm shadow-lg shadow-pink-500/30 transition-all ${
                isAutoScrolling
                  ? 'bg-pink-600/80 cursor-wait'
                  : 'bg-pink-500 hover:bg-pink-600 hover:scale-105 active:scale-95'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              <span>{isAutoScrolling ? 'ورق خوردن قصه...' : 'شروع قصه'}</span>
            </button>

            <button
              onClick={scrollToStoriesWithVideoSpeed}
              disabled={isAutoScrolling}
              className={`cursor-pointer inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white font-bold text-xs sm:text-sm border border-white/40 shadow-lg transition-all ${
                isAutoScrolling
                  ? 'opacity-80 cursor-wait'
                  : 'hover:scale-105 active:scale-95'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-pink-300" />
              <span>قصه‌ها</span>
            </button>
          </div>
        </div>

        {/* Minimal Scroll Down Hint */}
        <div
          className="flex flex-col items-center gap-1 text-white/80 animate-bounce pointer-events-auto cursor-pointer pb-2"
          onClick={scrollToStoriesWithVideoSpeed}
        >
          <span className="text-[11px] font-semibold drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">اسکرول کنید</span>
          <ChevronDown className="w-3.5 h-3.5 text-pink-300" />
        </div>
      </section>
    </>
  );
};
