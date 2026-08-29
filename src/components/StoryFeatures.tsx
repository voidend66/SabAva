import React from 'react';
import { ShieldCheck, Moon, Headphones, Smile } from 'lucide-react';

export const StoryFeatures: React.FC = () => {
  const rightFeatures = [
    {
      icon: <Headphones className="w-4 h-4 text-pink-400" />,
      title: 'صدای شفاف و اختصاصی',
      desc: 'راویان برجسته حوزه کودک با موسیقی گوش‌نواز',
    },
    {
      icon: <Moon className="w-4 h-4 text-purple-400" />,
      title: 'تایمر خواب ملایم',
      desc: 'خاموشی خودکار صدا برای خوابی عمیق و آسوده',
    },
  ];

  const leftFeatures = [
    {
      icon: <ShieldCheck className="w-4 h-4 text-emerald-400" />,
      title: 'محیط ۱۰۰٪ امن کودک',
      desc: 'بدون تبلیغات و با محتوای مورد تایید روانشناسان',
    },
    {
      icon: <Smile className="w-4 h-4 text-amber-400" />,
      title: 'تقویت تخیل و خلاقیت',
      desc: 'قصه‌های هدفمند برای پرورش هوش هیجانی و کلامی',
    },
  ];

  return (
    <section className="w-full max-w-full px-2 sm:px-4 md:px-6 lg:px-8 py-3 sm:py-6 pointer-events-none box-border overflow-hidden">
      {/* Dual Left & Right Columns on ALL screen sizes - Center always clear */}
      <div className="flex flex-row justify-between items-start gap-2 sm:gap-6 md:gap-8 w-full max-w-full">
        {/* Right Side Column (RTL Start) */}
        <div className="w-[calc(50%-6px)] sm:w-60 md:w-64 lg:w-72 max-w-[155px] sm:max-w-[280px] space-y-2 sm:space-y-4 pointer-events-auto flex-shrink-0">
          {rightFeatures.map((feat, idx) => (
            <div
              key={idx}
              className="flex items-center sm:items-start gap-1.5 sm:gap-2.5 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/20 transition-all shadow-md box-border"
            >
              <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 text-white flex-shrink-0 shadow-sm flex items-center justify-center">
                {React.cloneElement(feat.icon as React.ReactElement, {
                  className: 'w-3 h-3 sm:w-4 sm:h-4',
                })}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-[9px] sm:text-xs md:text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate leading-tight">
                  {feat.title}
                </h3>
                <p className="text-[7.5px] sm:text-[10px] md:text-[11px] text-white/80 font-medium leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] mt-0.5 line-clamp-1 sm:line-clamp-2">
                  {feat.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Center Void for Rabbit & Book - Visible space on all viewports */}
        <div className="flex-1 min-w-[8px] sm:min-w-[40px] md:min-w-[80px] pointer-events-none" />

        {/* Left Side Column (RTL End) */}
        <div className="w-[calc(50%-6px)] sm:w-60 md:w-64 lg:w-72 max-w-[155px] sm:max-w-[280px] space-y-2 sm:space-y-4 pointer-events-auto flex-shrink-0">
          {leftFeatures.map((feat, idx) => (
            <div
              key={idx}
              className="flex items-center sm:items-start gap-1.5 sm:gap-2.5 p-1.5 sm:p-2.5 rounded-xl sm:rounded-2xl bg-black/35 hover:bg-black/50 backdrop-blur-md border border-white/20 transition-all shadow-md box-border"
            >
              <div className="p-1 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 text-white flex-shrink-0 shadow-sm flex items-center justify-center">
                {React.cloneElement(feat.icon as React.ReactElement, {
                  className: 'w-3 h-3 sm:w-4 sm:h-4',
                })}
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white text-[9px] sm:text-xs md:text-sm drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] truncate leading-tight">
                  {feat.title}
                </h3>
                <p className="text-[7.5px] sm:text-[10px] md:text-[11px] text-white/80 font-medium leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] mt-0.5 line-clamp-1 sm:line-clamp-2">
                  {feat.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

