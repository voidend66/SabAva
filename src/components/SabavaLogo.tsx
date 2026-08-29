import React from 'react';

interface SabavaLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  variant?: 'light' | 'dark' | 'glass';
}

export const SabavaLogo: React.FC<SabavaLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  variant = 'light',
}) => {
  const iconDimensions = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-14 h-14',
    xl: 'w-24 h-24',
  }[size];

  const textStyles = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-2xl',
    xl: 'text-4xl',
  }[size];

  const subtextStyles = {
    sm: 'text-[7px] tracking-widest',
    md: 'text-[9px] tracking-widest',
    lg: 'text-xs tracking-widest',
    xl: 'text-sm tracking-[0.2em]',
  }[size];

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      {/* Visual Icon: Book with Pink Headphones, Heart Earcups & Floating Notes */}
      <div className={`relative flex-shrink-0 ${iconDimensions}`}>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-md transition-transform duration-300 hover:scale-105"
        >
          <defs>
            {/* Book Cover Gradient */}
            <linearGradient id="bookCoverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFA6C9" />
              <stop offset="50%" stopColor="#FF77A9" />
              <stop offset="100%" stopColor="#E0437B" />
            </linearGradient>

            {/* Headphone Band Gradient */}
            <linearGradient id="headbandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FF94BC" />
              <stop offset="50%" stopColor="#FF6B9D" />
              <stop offset="100%" stopColor="#D8286A" />
            </linearGradient>

            {/* Heart Earcup Gradient */}
            <linearGradient id="heartGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#D81B60" />
              <stop offset="100%" stopColor="#880E4F" />
            </linearGradient>

            {/* Sabava Wordmark Gradient */}
            <linearGradient id="sabavaTextGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF85A2" />
              <stop offset="45%" stopColor="#D81B60" />
              <stop offset="100%" stopColor="#7B1143" />
            </linearGradient>
          </defs>

          {/* Sound Waves & Musical Particles */}
          <path
            d="M48 28 C45 28 43 25 43 22 M40 33 C37 33 34 29 34 24"
            stroke="#FFA6C9"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />
          <path
            d="M72 28 C75 28 77 25 77 22 M80 33 C83 33 86 29 86 24"
            stroke="#FFA6C9"
            strokeWidth="2.5"
            strokeLinecap="round"
            opacity="0.8"
          />

          {/* Floating Musical Notes */}
          <g fill="#FF6584" opacity="0.95">
            {/* Note 1 (Center) */}
            <circle cx="56" cy="31" r="2.8" />
            <circle cx="66" cy="27" r="2.8" />
            <path d="M58 31 L58 19 L68 15 L68 27 L66 27 L66 18 L58 21 Z" />
            <path d="M58 24 L68 20" stroke="#FF6584" strokeWidth="2.2" strokeLinecap="round" />
          </g>

          {/* Headphone Arch / Band */}
          <path
            d="M26 62 C26 30 40 16 60 16 C80 16 94 30 94 62"
            stroke="url(#headbandGrad)"
            strokeWidth="8"
            strokeLinecap="round"
          />

          {/* Headphone Cushion Pad Top */}
          <path
            d="M45 16 C50 14 70 14 75 16"
            stroke="#FFB6D0"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Open Story Book Base */}
          <g>
            {/* Spine & Pages Base */}
            <path
              d="M60 48 L60 88 C48 83 36 84 28 89 L28 52 C36 47 48 45 60 48 Z"
              fill="#FFF2F7"
              stroke="#FF77A9"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <path
              d="M60 48 L60 88 C72 83 84 84 92 89 L92 52 C84 47 72 45 60 48 Z"
              fill="#FFF2F7"
              stroke="#FF77A9"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />

            {/* Inner Book Cover Wing Backing */}
            <path
              d="M26 53 C35 48 48 47 60 50 C72 47 85 48 94 53 L94 92 C85 87 72 86 60 89 C48 86 35 87 26 92 Z"
              fill="url(#bookCoverGrad)"
              stroke="#C2185B"
              strokeWidth="2"
              strokeLinejoin="round"
            />

            {/* Left Page Layers */}
            <path
              d="M60 50 L60 88 C49 84 38 85 30 89 L30 54 C38 50 49 48 60 50 Z"
              fill="#FFFFFF"
            />
            {/* Right Page Layers */}
            <path
              d="M60 50 L60 88 C71 84 82 85 90 89 L90 54 C82 50 71 48 60 50 Z"
              fill="#FFFFFF"
            />

            {/* Middle Book Spine Crease Line */}
            <path
              d="M60 50 L60 89"
              stroke="#E0437B"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </g>

          {/* Left Headphone Earpad Cushion */}
          <g>
            <rect
              x="16"
              y="48"
              width="20"
              height="34"
              rx="10"
              fill="#FF94BC"
              stroke="#D81B60"
              strokeWidth="3"
            />
            {/* Inner Ear Cup Shadow */}
            <rect
              x="21"
              y="52"
              width="11"
              height="26"
              rx="5.5"
              fill="#FFAEC8"
            />
            {/* Cute Heart on Left Earpad */}
            <path
              d="M26.5 63 C26.5 61 24.5 59.5 23 61 C21.5 59.5 19.5 61 19.5 63 C19.5 65.5 23 68 23 68 C23 68 26.5 65.5 26.5 63 Z"
              fill="url(#heartGrad)"
            />
          </g>

          {/* Right Headphone Earpad Cushion */}
          <g>
            <rect
              x="84"
              y="48"
              width="20"
              height="34"
              rx="10"
              fill="#FF94BC"
              stroke="#D81B60"
              strokeWidth="3"
            />
            {/* Inner Ear Cup Shadow */}
            <rect
              x="88"
              y="52"
              width="11"
              height="26"
              rx="5.5"
              fill="#FFAEC8"
            />
            {/* Cute Heart on Right Earpad */}
            <path
              d="M100.5 63 C100.5 61 98.5 59.5 97 61 C95.5 59.5 93.5 61 93.5 63 C93.5 65.5 97 68 97 68 C97 68 100.5 65.5 100.5 63 Z"
              fill="url(#heartGrad)"
            />
          </g>
        </svg>
      </div>

      {/* Brand Typography (Wordmark) */}
      {showText && (
        <div className="flex flex-col select-none leading-none">
          <div className="flex items-center gap-1">
            <span
              className={`font-black tracking-tight ${textStyles} ${
                variant === 'dark'
                  ? 'bg-gradient-to-l from-[#7B1143] via-[#D81B60] to-[#FF85A2] bg-clip-text text-transparent'
                  : 'text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)]'
              }`}
            >
              صباآوا
            </span>
          </div>

          <span
            className={`font-bold font-sans text-pink-200/90 ${subtextStyles} drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)] uppercase mt-0.5`}
          >
            SABAVA AUDIOBOOKS
          </span>
        </div>
      )}
    </div>
  );
};
