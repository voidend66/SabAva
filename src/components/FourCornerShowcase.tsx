import React from 'react';
import { Audiobook } from '../types';
import { Play, Pause, Heart, Star, Sparkles, Volume2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioEngine } from '../utils/audioSynth';

interface FourCornerShowcaseProps {
  books: Audiobook[];
  activeBookId: string | null;
  isPlaying: boolean;
  onPlayBook: (book: Audiobook) => void;
  onTogglePlay: () => void;
}

export const FourCornerShowcase: React.FC<FourCornerShowcaseProps> = ({
  books,
  activeBookId,
  isPlaying,
  onPlayBook,
  onTogglePlay,
}) => {
  const [favorites, setFavorites] = React.useState<Record<string, boolean>>({});

  const toggleFavorite = (bookId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = !favorites[bookId];
    setFavorites((prev) => ({ ...prev, [bookId]: next }));
    audioEngine.playSparkleChime(next ? 880 : 440);

    if (next) {
      confetti({
        particleCount: 25,
        spread: 50,
        origin: { y: 0.7 },
        colors: ['#F472B6', '#C084FC', '#FBBF24'],
      });
    }
  };

  // Assign up to 4 books for the 4 corners
  const slotConfigs = [
    { label: 'قصه شاخص و جادویی', badgeColor: 'bg-pink-500', book: books[0] },
    { label: 'قصه شب و رویاپردازی', badgeColor: 'bg-indigo-500', book: books[1] || books[0] },
    { label: 'قصه‌های شاد و موزیکال', badgeColor: 'bg-fuchsia-500', book: books[2] || books[0] },
    { label: 'ماجراجویی و یادگیری', badgeColor: 'bg-amber-500', book: books[3] || books[0] },
  ];

  const renderCard = (slot: typeof slotConfigs[0], index: number) => {
    const { book, label, badgeColor } = slot;
    if (!book) return null;

    const isCurrent = activeBookId === book.id;
    const isCurrentlyPlaying = isCurrent && isPlaying;
    const isFav = !!favorites[book.id];

    return (
      <div
        key={book.id + index}
        onClick={() => (isCurrent ? onTogglePlay() : onPlayBook(book))}
        className={`cursor-pointer group relative w-full rounded-xl sm:rounded-2xl p-1.5 sm:p-3 transition-all duration-300 transform hover:-translate-y-0.5 active:scale-[0.98] box-border ${
          isCurrent
            ? 'bg-black/60 backdrop-blur-xl ring-1.5 sm:ring-2 ring-pink-500 shadow-xl border border-white/30 text-white'
            : 'bg-black/35 hover:bg-black/50 backdrop-blur-md shadow-lg border border-white/20 text-white'
        }`}
      >
        {/* Category Header Bar */}
        <div className="flex items-center justify-between gap-1 mb-1 sm:mb-1.5">
          <div className="flex items-center gap-1 min-w-0">
            <span className={`w-1.5 h-1.5 rounded-full ${badgeColor} flex-shrink-0`} />
            <span className="text-[8px] sm:text-[11px] font-bold text-white/90 truncate">
              {label}
            </span>
          </div>

          <button
            onClick={(e) => toggleFavorite(book.id, e)}
            className={`p-0.5 sm:p-1 rounded-full transition-all flex-shrink-0 ${
              isFav ? 'text-pink-400 scale-110' : 'text-white/50 hover:text-pink-400'
            }`}
            title="علاقه‌مندی"
          >
            <Heart className={`w-2.5 sm:w-3.5 h-2.5 sm:h-3.5 ${isFav ? 'fill-pink-400' : ''}`} />
          </button>
        </div>

        {/* Compact Book Row */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div
            className={`w-7 h-7 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-gradient-to-tr ${book.coverGradient} flex-shrink-0 flex items-center justify-center text-xs sm:text-xl shadow-sm`}
          >
            {book.coverIcon}
          </div>

          {/* Book Texts */}
          <div className="flex-1 min-w-0">
            <h4 className="text-[10px] sm:text-xs md:text-sm font-bold text-white truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
              {book.title}
            </h4>

            <div className="flex items-center gap-1 text-[8px] sm:text-[10px] md:text-[11px] text-white/80 mt-0.5">
              <span className="truncate max-w-[50px] sm:max-w-none">{book.narrator}</span>
              <span>•</span>
              <span className="text-pink-300 font-semibold flex-shrink-0">{book.duration}</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-1 sm:mt-1.5 pt-0.5 sm:pt-1 border-t border-white/10 flex items-center justify-end">
          <button
            onClick={(e) => {
              e.stopPropagation();
              isCurrent ? onTogglePlay() : onPlayBook(book);
            }}
            className={`cursor-pointer inline-flex items-center gap-1 px-2 py-0.5 sm:px-3 sm:py-1 rounded-full font-bold text-[8px] sm:text-[10px] transition-all ${
              isCurrentlyPlaying
                ? 'bg-purple-600 text-white shadow-sm'
                : 'bg-pink-500 hover:bg-pink-600 text-white shadow-sm'
            }`}
          >
            {isCurrentlyPlaying ? (
              <>
                <Pause className="w-2 h-2 sm:w-2.5 sm:h-2.5 fill-white" />
                <span>پخش</span>
              </>
            ) : (
              <>
                <Play className="w-2 h-2 sm:w-2.5 sm:h-2.5 fill-white" />
                <span>شنیدن</span>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <section id="audiobooks-showcase" className="w-full max-w-full px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-4 pointer-events-none box-border overflow-hidden">
      {/* 4-Corner Showcase: Cleanly docks to sides with zero horizontal overflow */}
      <div className="flex flex-row justify-between items-center gap-2 sm:gap-6 md:gap-8 w-full max-w-full">
        {/* Right Corner Column (RTL Start) */}
        <div className="w-[calc(50%-6px)] sm:w-60 md:w-64 lg:w-72 max-w-[155px] sm:max-w-[280px] flex flex-col gap-2.5 sm:gap-6 justify-between flex-shrink-0 pointer-events-auto">
          {renderCard(slotConfigs[0], 0)}
          {renderCard(slotConfigs[1], 1)}
        </div>

        {/* Center Blank Void: Always preserves clear sightline for character/animation */}
        <div className="flex-1 min-w-[8px] sm:min-w-[40px] md:min-w-[80px] pointer-events-none min-h-[220px] sm:min-h-[360px] md:min-h-[420px]" />

        {/* Left Corner Column (RTL End) */}
        <div className="w-[calc(50%-6px)] sm:w-60 md:w-64 lg:w-72 max-w-[155px] sm:max-w-[280px] flex flex-col gap-2.5 sm:gap-6 justify-between flex-shrink-0 pointer-events-auto">
          {renderCard(slotConfigs[2], 2)}
          {renderCard(slotConfigs[3], 3)}
        </div>
      </div>
    </section>
  );
};
