import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Shield, LogIn, LogOut, X } from 'lucide-react';
import { SabavaLogo } from './SabavaLogo';
import { User } from '../types';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  currentUser: User | null;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  searchQuery,
  onSearchChange,
  currentUser,
  onOpenAuth,
  onOpenAdmin,
  onLogout
}) => {
  const [isSearchHovered, setIsSearchHovered] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isLineHovered, setIsLineHovered] = useState(false);
  const [cursorX, setCursorX] = useState<number | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const isSearchOpen = isSearchHovered || isSearchFocused || Boolean(searchQuery);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    setCursorX(x);
    if (!isLineHovered) setIsLineHovered(true);
  };

  return (
    <header
      className="fixed top-0 inset-x-0 z-50 pointer-events-none"
      dir="rtl"
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsLineHovered(true)}
      onMouseLeave={() => {
        setIsLineHovered(false);
        setCursorX(null);
      }}
    >
      {/* Top Floating Action Items Docked Directly on the Transparent Canvas Above the Line */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 pt-2 pb-1.5 flex items-center justify-between pointer-events-auto">
        
        {/* 1. Right: صبآوا Brand (High-Contrast & Crisp Glowing Effect) */}
        <motion.div
          whileHover={{ scale: 1.08, y: -1 }}
          whileTap={{ scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 400, damping: 25 }}
          className="flex items-center cursor-pointer select-none py-1 filter drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]"
        >
          <a href="#hero-section" className="flex items-center gap-1.5 drop-shadow-[0_0_15px_rgba(236,72,153,0.8)]">
            <SabavaLogo size="sm" showText={true} />
          </a>
        </motion.div>

        {/* 2. Center: Magnifying Glass (100% Stably Anchored Dead-Center) + Silky Smooth Pop-up Input */}
        <div
          className="absolute left-1/2 -translate-x-1/2 top-1.5 sm:top-2 z-30 flex items-center select-none max-w-[calc(100vw-110px)]"
          onMouseEnter={() => {
            setIsSearchHovered(true);
          }}
          onMouseLeave={() => {
            setIsSearchHovered(false);
          }}
        >
          {/* Glowing Search Trigger Button (shown when search bar is not active on mobile, or always on desktop) */}
          <motion.button
            type="button"
            onClick={() => {
              setIsSearchHovered(true);
              setIsSearchFocused(true);
              setTimeout(() => searchInputRef.current?.focus(), 100);
            }}
            whileHover={{ scale: 1.15, rotate: 6 }}
            whileTap={{ scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 350, damping: 20 }}
            className={`relative z-20 cursor-pointer p-1 sm:p-1.5 flex items-center justify-center text-pink-200 hover:text-white transition-all drop-shadow-[0_0_12px_#ff2d75] filter drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
              isSearchOpen ? 'hidden sm:flex' : 'flex'
            }`}
            title="جستجو در صبآوا"
          >
            <Search className="w-4 h-4 sm:w-5 sm:h-5 stroke-[2.8] text-pink-100 hover:text-white transition-colors drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]" />
          </motion.button>

          {/* Silky-Smooth Pop-up Input: Completely Responsive & Safe on Mobile */}
          <AnimatePresence>
            {isSearchOpen && (
              <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 10 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  y: 0,
                  transition: {
                    duration: 0.35,
                    ease: [0.16, 1, 0.3, 1]
                  }
                }}
                exit={{
                  opacity: 0,
                  scale: 0.92,
                  y: 10,
                  transition: {
                    duration: 0.25,
                    ease: [0.4, 0, 0.2, 1]
                  }
                }}
                className="relative sm:absolute sm:right-full sm:mr-2 sm:top-1/2 sm:-translate-y-1/2 z-30 flex items-center h-7 sm:h-8 w-[140px] xs:w-[170px] sm:w-60 md:w-64 px-2 sm:px-2.5 rounded-full bg-slate-950/85 backdrop-blur-xl border border-pink-400/60 shadow-[0_0_14px_rgba(236,72,153,0.35),0_4px_16px_rgba(0,0,0,0.8)] overflow-hidden box-border"
              >
                <Search className="w-3 h-3 text-pink-300 ml-1.5 flex-shrink-0" />
                <input
                  ref={searchInputRef}
                  type="text"
                  placeholder="جستجوی قصه..."
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                  className="w-full bg-transparent text-[11px] sm:text-xs text-white placeholder-pink-200/50 focus:outline-none pr-0.5 pl-3 text-right font-medium"
                />

                {searchQuery ? (
                  <button
                    type="button"
                    onClick={() => {
                      onSearchChange('');
                      searchInputRef.current?.focus();
                    }}
                    className="p-0.5 rounded-full hover:bg-white/20 text-pink-300 hover:text-white transition-colors cursor-pointer flex-shrink-0"
                    title="پاک کردن"
                  >
                    <X className="w-3 h-3" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setIsSearchHovered(false);
                      setIsSearchFocused(false);
                    }}
                    className="sm:hidden p-0.5 rounded-full text-white/50 hover:text-white flex-shrink-0"
                    title="بستن"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Left: Admin & Login Buttons (High-Visibility, Transparent & Crisp) */}
        <div className="flex items-center gap-3">
          {/* Admin Panel Icon/Text */}
          {currentUser && currentUser.role === 'admin' && (
            <motion.button
              onClick={onOpenAdmin}
              whileHover={{ scale: 1.1, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="cursor-pointer flex items-center gap-1.5 py-1 px-1.5 text-amber-200 hover:text-white filter drop-shadow-[0_0_10px_#f59e0b] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)] transition-all"
              title="پنل مدیریت صباآوا"
            >
              <Shield className="w-4 h-4 text-amber-300 fill-amber-400/50 stroke-[2.4]" />
              <span className="text-xs font-bold hidden sm:inline text-amber-100">مدیریت</span>
            </motion.button>
          )}

          {/* User Profile or Login */}
          {currentUser ? (
            <motion.div
              whileHover={{ scale: 1.06, y: -1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="flex items-center gap-1.5 py-1 px-1.5 text-purple-100 filter drop-shadow-[0_0_10px_#c084fc] drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]"
            >
              <span className="text-xs font-bold hidden sm:inline text-purple-100">
                {currentUser.full_name}
              </span>
              <button
                onClick={onLogout}
                className="p-1 text-purple-200 hover:text-rose-300 transition-colors cursor-pointer"
                title="خروج از حساب"
              >
                <LogOut className="w-4 h-4 stroke-[2.3]" />
              </button>
            </motion.div>
          ) : (
            <motion.button
              onClick={onOpenAuth}
              whileHover={{ scale: 1.1, y: -1 }}
              whileTap={{ scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className="cursor-pointer flex items-center gap-1.5 py-1 px-2 text-white hover:text-pink-100 filter drop-shadow-[0_0_14px_#ff2d75] drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)] transition-all group select-none"
              title="ورود به حساب"
            >
              <LogIn className="w-4.5 h-4.5 text-pink-200 group-hover:text-white stroke-[2.6] drop-shadow-[0_0_6px_rgba(255,255,255,0.9)] transition-colors" />
              <span className="text-xs font-black tracking-wide text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.7)]">ورود</span>
            </motion.button>
          )}
        </div>
      </div>

      {/* Edge-to-Edge Glowing Neon Line with Gentle and Subtle Dynamic Cursor Spotlight */}
      <div className="relative w-full h-[1.5px] overflow-visible pointer-events-auto">
        {/* Base Razor-Sharp Center Line */}
        <div className="absolute inset-0 bg-gradient-to-r from-pink-500 via-pink-400/20 to-pink-500 shadow-[0_0_6px_#ec4899]" />
        
        {/* Base Subtle Side Lasers */}
        <div className="absolute -top-[0.5px] inset-x-0 h-[2px] bg-gradient-to-r from-fuchsia-500 via-transparent to-purple-500 blur-[0.8px] opacity-60" />
        
        {/* Base Soft Ambient Glow */}
        <div className="absolute -top-[1.5px] inset-x-0 h-[4px] bg-gradient-to-r from-pink-600 via-transparent to-pink-600 blur-[3px] opacity-50" />

        {/* Refined & Soft Dynamic Cursor Follower (Gentle, elegant shimmer under the cursor) */}
        {cursorX !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{
              opacity: isLineHovered ? 0.9 : 0,
              x: cursorX - 50, // Center the 100px subtle beam under cursor
            }}
            transition={{
              x: { type: 'spring', stiffness: 350, damping: 32 },
              opacity: { duration: 0.2 }
            }}
            className="absolute -top-[1px] left-0 w-[100px] h-[3px] pointer-events-none"
          >
            {/* Soft highlight beam */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-pink-300 to-transparent blur-[1px] shadow-[0_0_8px_rgba(236,72,153,0.65)]" />
          </motion.div>
        )}
      </div>
    </header>
  );
};



