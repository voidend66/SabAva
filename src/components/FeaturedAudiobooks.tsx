import React, { useState } from 'react';
import { Audiobook } from '../types';
import { Play, Pause, Heart, Star, User, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audioEngine } from '../utils/audioSynth';
import { likeAudiobook } from '../utils/api';

interface FeaturedAudiobooksProps {
  books: Audiobook[];
  activeBookId: string | null;
  isPlaying: boolean;
  onPlayBook: (book: Audiobook) => void;
  onTogglePlay: () => void;
}

export const FeaturedAudiobooks: React.FC<FeaturedAudiobooksProps> = ({
  books,
  activeBookId,
  isPlaying,
  onPlayBook,
  onTogglePlay,
}) => {
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [likesCount, setLikesCount] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    books.forEach((b) => {
      initial[b.id] = b.likes;
    });
    return initial;
  });

  const toggleFavorite = async (book: Audiobook, e: React.MouseEvent) => {
    e.stopPropagation();
    const isFav = !favorites[book.id];
    setFavorites((prev) => ({ ...prev, [book.id]: isFav }));
    setLikesCount((prev) => ({
      ...prev,
      [book.id]: (prev[book.id] || book.likes) + (isFav ? 1 : -1),
    }));

    audioEngine.playSparkleChime(isFav ? 880 : 440);

    if (isFav) {
      confetti({
        particleCount: 30,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#F472B6', '#C084FC', '#FBBF24', '#FDA4AF'],
      });
      await likeAudiobook(book.id);
    }
  };

  const handleCardPlay = (book: Audiobook) => {
    if (activeBookId === book.id) {
      onTogglePlay();
    } else {
      onPlayBook(book);
    }
  };

  if (!books || books.length === 0) {
    return (
      <section id="audiobooks-showcase" className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-32 text-center">
        <div className="p-8 rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 text-white">
          <p className="text-sm font-bold">در حال حاضر قصه‌ای در این دسته‌بندی یافت نشد.</p>
          <p className="text-xs text-white/60 mt-1">از طریق پنل مدیریت صباآوا می‌توانید قصه‌ها و فایل‌های صوتی جدید را ثبت و بارگذاری نمایید.</p>
        </div>
      </section>
    );
  }

  return (
    <section id="audiobooks-showcase" className="w-full max-w-6xl mx-auto px-4 sm:px-6 py-6 pb-32" dir="rtl">
      {/* Grid of Books */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
        {books.map((book) => {
          const isCurrent = activeBookId === book.id;
          const isCurrentlyPlaying = isCurrent && isPlaying;
          const isFav = !!favorites[book.id];

          return (
            <div
              key={book.id}
              onClick={() => handleCardPlay(book)}
              className={`cursor-pointer group relative rounded-[28px] p-4 sm:p-5 transition-all duration-300 transform hover:-translate-y-2 ${
                isCurrent
                  ? 'bg-white/90 backdrop-blur-xl ring-3 ring-pink-400 shadow-2xl shadow-pink-500/25 border border-white'
                  : 'bg-white/75 hover:bg-white/90 backdrop-blur-lg shadow-xl shadow-black/10 hover:shadow-2xl border border-white/80'
              }`}
            >
              {/* Top Badges */}
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs font-bold px-3 py-1 rounded-full bg-pink-100/90 text-pink-700 border border-pink-200">
                  رده سنی: {book.ageGroup}
                </span>

                <div className="flex items-center gap-2">
                  {book.isNew && (
                    <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-pink-500 text-white shadow-sm">
                      جدید ✨
                    </span>
                  )}
                  <button
                    onClick={(e) => toggleFavorite(book, e)}
                    className={`cursor-pointer p-2 rounded-full transition-all duration-200 ${
                      isFav
                        ? 'bg-rose-100 text-rose-500 scale-110'
                        : 'bg-white/80 text-slate-400 hover:text-rose-500 hover:bg-rose-50'
                    }`}
                    title="علاقه‌مندی"
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-500' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Cover Art Box */}
              <div
                className="relative w-full h-48 rounded-[24px] bg-gradient-to-tr from-pink-400/20 via-purple-400/20 to-sky-400/20 p-4 flex flex-col justify-between overflow-hidden shadow-inner group-hover:scale-[1.02] transition-transform duration-300 border border-white/40"
              >
                {book.coverUrl ? (
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    className="absolute inset-0 w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="flex items-center justify-center my-auto z-10 text-6xl drop-shadow-md select-none group-hover:scale-110 transition-transform duration-300">
                    {book.coverIcon || '🎧'}
                  </div>
                )}

                {/* Overlay gradient to keep badge visible */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30" />

                <div className="flex justify-between items-start z-10">
                  <span className="px-2.5 py-1 rounded-xl bg-black/40 backdrop-blur-md text-xs font-bold text-white shadow-sm border border-white/20">
                    {book.duration}
                  </span>
                  <div className="flex items-center gap-1 bg-black/40 backdrop-blur-md px-2 py-0.5 rounded-xl text-xs font-bold text-amber-300 border border-white/20">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>{book.rating || 5.0}</span>
                  </div>
                </div>

                {/* Animated Equalizer if playing */}
                {isCurrentlyPlaying && (
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-20 transition-opacity">
                    <div className="flex items-end gap-1.5 h-10 p-2 rounded-2xl bg-white/90 backdrop-blur-md shadow-lg">
                      <span className="w-1.5 bg-pink-500 rounded-full animate-[wave-bar_0.8s_ease-in-out_infinite]" />
                      <span className="w-1.5 bg-purple-500 rounded-full animate-[wave-bar_0.6s_ease-in-out_infinite_0.2s]" />
                      <span className="w-1.5 bg-sky-500 rounded-full animate-[wave-bar_0.9s_ease-in-out_infinite_0.4s]" />
                      <span className="w-1.5 bg-amber-500 rounded-full animate-[wave-bar_0.7s_ease-in-out_infinite_0.1s]" />
                    </div>
                  </div>
                )}
              </div>

              {/* Book Details */}
              <div className="mt-4">
                <h3 className="text-lg font-black text-slate-800 line-clamp-1 group-hover:text-pink-600 transition-colors">
                  {book.title}
                </h3>

                <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1.5">
                  <User className="w-3.5 h-3.5 text-pink-400" />
                  <span>راوی: {book.narrator}</span>
                  {book.author && (
                    <>
                      <span>•</span>
                      <span>نویسنده: {book.author}</span>
                    </>
                  )}
                </div>

                <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                  {book.description}
                </p>

                {/* Sample Preview Text Note */}
                {book.previewNote && (
                  <div className="mt-3 p-2.5 rounded-xl bg-pink-50/80 border border-pink-100/70 text-[11px] text-pink-900 leading-relaxed italic">
                    {book.previewNote}
                  </div>
                )}

                {/* Bottom Action Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-xs text-slate-400 font-medium">
                    <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-100" />
                    <span>{likesCount[book.id] || book.likes} دوست‌دار</span>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCardPlay(book);
                    }}
                    className={`cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl font-bold text-xs shadow-sm transition-all duration-200 hover:scale-105 active:scale-95 ${
                      isCurrentlyPlaying
                        ? 'bg-purple-600 hover:bg-purple-700 text-white shadow-purple-500/25'
                        : 'bg-gradient-to-r from-pink-500 to-rose-400 hover:from-pink-600 hover:to-rose-500 text-white shadow-pink-500/20'
                    }`}
                  >
                    {isCurrentlyPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-white" />
                        <span>در حال پخش</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-white" />
                        <span>شنیدن قصه</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
