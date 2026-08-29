import React from 'react';
import { Heart } from 'lucide-react';
import { SabavaLogo } from './SabavaLogo';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full px-4 sm:px-8 pb-14 pointer-events-none">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs pointer-events-auto">
        <div className="flex items-center gap-2">
          <SabavaLogo size="sm" showText={true} />
        </div>

        <div className="flex items-center gap-1 text-white/80 text-[11px] font-medium drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
          <span>ساخته شده با</span>
          <Heart className="w-3 h-3 text-pink-400 fill-pink-400 inline" />
          <span>برای کودکان ایران</span>
        </div>
      </div>
    </footer>
  );
};


