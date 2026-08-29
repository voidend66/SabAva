import React from 'react';
import { CATEGORIES } from '../data/audiobooks';
import { Sparkles } from 'lucide-react';
import { audioEngine } from '../utils/audioSynth';

interface CategoryPillsProps {
  activeCategory: string;
  onSelectCategory: (id: string) => void;
}

export const CategoryPills: React.FC<CategoryPillsProps> = ({
  activeCategory,
  onSelectCategory,
}) => {
  const handleSelect = (id: string) => {
    audioEngine.playSparkleChime(700);
    onSelectCategory(id);
  };

  return (
    <section className="w-full max-w-6xl mx-auto px-2 sm:px-6 py-1 sm:py-2">
      <div className="flex items-center justify-center gap-1.5 sm:gap-2 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
        {CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id;

          return (
            <button
              key={cat.id}
              onClick={() => handleSelect(cat.id)}
              className={`cursor-pointer flex-shrink-0 px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full transition-all text-[11px] sm:text-xs font-bold ${
                isActive
                  ? 'bg-pink-500 text-white shadow-md'
                  : 'bg-black/25 hover:bg-black/40 text-white/90 backdrop-blur-md border border-white/20'
              }`}
            >
              <div className="flex items-center gap-1 sm:gap-1.5 whitespace-nowrap">
                <span>{cat.icon}</span>
                <span>{cat.title}</span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
