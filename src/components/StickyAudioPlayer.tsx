import React, { useState, useEffect, useRef } from 'react';
import { Audiobook } from '../types';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Moon,
  Clock,
  Music,
  X,
  ChevronUp,
  ChevronDown,
  RotateCcw,
} from 'lucide-react';
import { audioEngine } from '../utils/audioSynth';

interface StickyAudioPlayerProps {
  currentBook: Audiobook | null;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onNextBook: () => void;
  onPrevBook: () => void;
}

export const StickyAudioPlayer: React.FC<StickyAudioPlayerProps> = ({
  currentBook,
  isPlaying,
  onTogglePlay,
  onNextBook,
  onPrevBook,
}) => {
  const [progress, setProgress] = useState(0); // 0 to 100
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [durationSec, setDurationSec] = useState(300);
  const [volume, setVolume] = useState(80);
  const [isMuted, setIsMuted] = useState(false);
  const [isSleepModalOpen, setIsSleepModalOpen] = useState(false);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [sleepTimerSecondsLeft, setSleepTimerSecondsLeft] = useState<number | null>(null);
  const [isCollapsed, setIsCollapsed] = useState(true);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Sync real audio element
  useEffect(() => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;

    const handleTimeUpdate = () => {
      if (audio.duration) {
        setCurrentTimeSec(audio.currentTime);
        setDurationSec(audio.duration);
        setProgress((audio.currentTime / audio.duration) * 100);
      }
    };

    const handleEnded = () => {
      onNextBook();
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [onNextBook]);

  // Handle Book or Play state change
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentBook) return;

    const hasRealAudio = currentBook.audioUrl && (currentBook.audioUrl.startsWith('/api/media/') || currentBook.audioUrl.startsWith('http'));

    if (hasRealAudio) {
      if (audio.src !== currentBook.audioUrl) {
        audio.src = currentBook.audioUrl!;
        audio.load();
      }
      if (isPlaying) {
        audio.play().catch(() => {});
        audioEngine.stop(); // Stop synth if real audio is playing
      } else {
        audio.pause();
      }
    } else {
      audio.pause();
      if (isPlaying) {
        audioEngine.playMelody(currentBook.sampleAudioFreq || 440);
      } else {
        audioEngine.stop();
      }
    }
  }, [currentBook, isPlaying]);

  // Handle Volume & Mute
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume / 100;
    }
  }, [volume, isMuted]);

  // Sleep timer countdown
  useEffect(() => {
    let timer: number;
    if (sleepTimerSecondsLeft !== null && sleepTimerSecondsLeft > 0 && isPlaying) {
      timer = window.setInterval(() => {
        setSleepTimerSecondsLeft((prev) => {
          if (prev === null) return null;
          if (prev <= 1) {
            setTimeout(() => {
              onTogglePlay();
              if (audioRef.current) audioRef.current.pause();
              audioEngine.stop();
            }, 0);
            return null;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [sleepTimerSecondsLeft, isPlaying, onTogglePlay]);

  const handleSetSleepTimer = (minutes: number | null) => {
    setSleepTimerMinutes(minutes);
    setSleepTimerSecondsLeft(minutes ? minutes * 60 : null);
    setIsSleepModalOpen(false);
    audioEngine.playSparkleChime(minutes ? 880 : 330);
  };

  const handleSeek = (newProgress: number) => {
    setProgress(newProgress);
    if (audioRef.current && audioRef.current.duration) {
      audioRef.current.currentTime = (newProgress / 100) * audioRef.current.duration;
    }
  };

  if (!currentBook) {
    return null;
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <>
      {/* Minimal Floating Player (Docked to bottom-right corner) */}
      <aside aria-label="پخش‌کننده صوتی" className="fixed bottom-2.5 sm:bottom-3 right-2.5 sm:right-3 z-40 max-w-[calc(100vw-20px)]" dir="rtl">
        {isCollapsed ? (
          /* Sleek Minimal Pill when collapsed */
          <div className="flex items-center gap-1.5 sm:gap-2 p-1 pl-2 sm:pl-2.5 rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-xl border border-white/20 shadow-2xl transition-all duration-300 max-w-full">
            <button
              onClick={onTogglePlay}
              className="cursor-pointer w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-pink-500 hover:bg-pink-600 text-white flex items-center justify-center shadow-md active:scale-95 transition-all shrink-0"
              title={isPlaying ? 'توقف' : 'پخش'}
            >
              {isPlaying ? (
                <Pause className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white" />
              ) : (
                <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-white translate-x-[-0.5px]" />
              )}
            </button>

            <div className="flex flex-col cursor-pointer min-w-0" onClick={() => setIsCollapsed(false)}>
              <span className="text-[10px] sm:text-[11px] font-bold text-white truncate max-w-[100px] xs:max-w-[130px] sm:max-w-[160px]">
                {currentBook.title}
              </span>
              <span className="text-[8.5px] sm:text-[9px] text-pink-300 font-medium truncate">
                {isPlaying ? 'در حال پخش...' : 'متوقف'} • {formatTime(currentTimeSec)}
              </span>
            </div>

            <button
              onClick={() => setIsCollapsed(false)}
              className="cursor-pointer p-1 rounded-full text-white/70 hover:text-white shrink-0"
              title="کنترل‌ها"
            >
              <ChevronUp className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>
        ) : (
          /* Expanded Compact Minimal Player */
          <div className="w-[calc(100vw-24px)] xs:w-72 sm:w-84 max-w-sm rounded-2xl sm:rounded-3xl p-3 sm:p-4 bg-slate-950/85 backdrop-blur-xl border border-white/20 text-white shadow-2xl transition-all duration-300 box-border">
            {/* Header */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 truncate">
                <img
                  src={currentBook.coverUrl || '/sabava-hero-cropped.png'}
                  alt={currentBook.title}
                  className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl object-cover border border-white/10 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="truncate min-w-0">
                  <h4 className="text-[11px] sm:text-xs font-bold text-white truncate">
                    {currentBook.title}
                  </h4>
                  <span className="text-[9px] sm:text-[10px] text-white/60 truncate block">
                    راوی: {currentBook.narrator}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setIsCollapsed(true)}
                className="cursor-pointer p-1 text-white/70 hover:text-white shrink-0"
                title="کوچک‌کردن"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Progress Slider */}
            <div className="relative w-full my-2">
              <input
                type="range"
                min={0}
                max={100}
                value={progress}
                onChange={(e) => handleSeek(Number(e.target.value))}
                aria-label="موقعیت پخش قصه"
                className="w-full h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer accent-pink-500"
              />
              <div className="flex justify-between text-[9px] text-white/60 mt-1 font-mono">
                <span>{formatTime(currentTimeSec)}</span>
                <span>{currentBook.duration || formatTime(durationSec)}</span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <button
                onClick={() => setIsSleepModalOpen(true)}
                className={`cursor-pointer px-2.5 py-1 rounded-xl text-[10px] font-bold flex items-center gap-1 transition-all ${
                  sleepTimerSecondsLeft !== null
                    ? 'bg-purple-500/40 text-purple-200 border border-purple-400/40'
                    : 'text-white/70 hover:text-white hover:bg-white/10'
                }`}
                title="تایمر خواب"
              >
                <Moon className="w-3 h-3" />
                <span>
                  {sleepTimerSecondsLeft !== null ? formatTime(sleepTimerSecondsLeft) : 'تایمر خواب'}
                </span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  onClick={onPrevBook}
                  className="cursor-pointer p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-all"
                  title="قبلی"
                >
                  <SkipForward className="w-4 h-4" />
                </button>

                <button
                  onClick={onTogglePlay}
                  className="cursor-pointer w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 to-rose-500 hover:from-pink-600 hover:to-rose-600 text-white flex items-center justify-center shadow-lg shadow-pink-500/30 active:scale-95 transition-all"
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-white" /> : <Play className="w-4 h-4 fill-white translate-x-[-0.5px]" />}
                </button>

                <button
                  onClick={onNextBook}
                  className="cursor-pointer p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-all"
                  title="بعدی"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => setIsMuted(!isMuted)}
                className="cursor-pointer p-1.5 rounded-full hover:bg-white/10 text-white/70 hover:text-white"
                title={isMuted ? 'صدا روشن' : 'بی‌صدا'}
              >
                {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Sleep Timer Modal */}
      {isSleepModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md animate-fade-in" dir="rtl">
          <div className="w-full max-w-sm rounded-3xl p-6 bg-slate-900 border border-white/20 text-white shadow-2xl relative text-center">
            <button
              onClick={() => setIsSleepModalOpen(false)}
              className="cursor-pointer absolute top-4 left-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 transition-all"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-14 h-14 rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-400/30 flex items-center justify-center mx-auto mb-3 text-2xl">
              🌙
            </div>

            <h3 className="text-base font-black text-white mb-1">
              تایمر خواب شبانه کودک
            </h3>
            <p className="text-xs text-white/60 mb-5 leading-relaxed">
              با پایان زمان تعیین شده، پخش قصه به آرامی متوقف می‌گردد تا کودک در آرامش بخوابد.
            </p>

            <div className="grid grid-cols-2 gap-2.5 mb-4">
              {[5, 10, 15, 30].map((mins) => (
                <button
                  key={mins}
                  onClick={() => handleSetSleepTimer(mins)}
                  className={`cursor-pointer p-3 rounded-2xl text-xs font-bold transition-all border ${
                    sleepTimerMinutes === mins
                      ? 'bg-purple-600 text-white border-purple-500 shadow-md'
                      : 'bg-white/5 hover:bg-white/10 text-white/80 border-white/10'
                  }`}
                >
                  ⏱️ {mins} دقیقه
                </button>
              ))}
            </div>

            {sleepTimerSecondsLeft !== null && (
              <button
                onClick={() => handleSetSleepTimer(null)}
                className="cursor-pointer text-xs font-bold text-rose-400 hover:text-rose-300 flex items-center justify-center gap-1.5 mx-auto pt-2"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                غیرفعال کردن تایمر
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
};
