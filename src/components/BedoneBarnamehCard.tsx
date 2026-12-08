import React, { useEffect, useRef, useState } from 'react';
import { ItemBedoneBarname } from '../types';
import { toPersianDigits, formatDurationPersian, getTimelineItemHeight } from '../utils/persianDate';

// مشخصات ورودی کارت بازه خالی بین برنامه‌ها
interface BedoneBarnamehCardProps {
  gap: ItemBedoneBarname;
  isFirst?: boolean;
  isLast?: boolean;
  onOpenAddModal: (shoro: string, payan: string) => void;
  isDarkMode?: boolean;
}

const BedoneBarnamehCardComponent: React.FC<BedoneBarnamehCardProps> = ({
  gap,
  isFirst = false,
  isLast = false,
  onOpenAddModal,
  isDarkMode = false,
}) => {
  const fullDayWrapperRef = useRef<HTMLDivElement | null>(null);
  const [measuredFullDayHeight, setMeasuredFullDayHeight] = useState(880);

  const isValidGap = gap.moddatDaqiqeh >= 5;

  // اگر کل روز خالی باشد، کتیبه خط‌چین عمودی در کل ارتفاع ۲۴ ساعت کشیده می‌شود
  const isFullDay = isFirst && isLast;
  const spineHeight = getTimelineItemHeight(gap.moddatDaqiqeh);

  // پایش ارتفاع دقیق کانتینر در حالت تمام‌روز تا پله‌های ۷پیکسلی بالا و پایین کشیده نشوند
  useEffect(() => {
    if (!isValidGap || !isFullDay) return;
    const el = fullDayWrapperRef.current;
    if (!el) return;

    const updateHeight = () => {
      const next = Math.max(120, Math.round(el.clientHeight));
      setMeasuredFullDayHeight(next);
    };

    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeight);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isValidGap, isFullDay]);

  // شکاف‌های کمتر از ۵ دقیقه در خط زمان نمایش داده نمی‌شوند
  if (!isValidGap) return null;

  const katibehHeight = isFullDay ? measuredFullDayHeight : spineHeight;
  const step = 7;
  const katibehWidth = step * 3; // ۲۱ پیکسل: کتیبه عمودی ۳ ستونی بدون دو لاین مربعی بیرونی چپ و راست
  const svgPath = `M ${step} 0 H ${step * 2} V ${step} H ${katibehWidth} V ${
    katibehHeight - step
  } H ${step * 2} V ${katibehHeight} H ${step} V ${
    katibehHeight - step
  } H 0 V ${step} H ${step} Z`;
  const strokeColor = isDarkMode ? 'rgba(84, 106, 214, 0.72)' : 'rgba(34, 43, 130, 0.48)';

  return (
    <div
      onClick={() => onOpenAddModal(gap.shoro, gap.payan)}
      className={`w-full cursor-pointer select-none transition-all pr-0 sm:pr-[4px] ${
        isDarkMode ? 'hover:bg-white/[0.03]' : 'hover:bg-black/[0.02]'
      } ${
        isFullDay
          ? 'min-h-[920px] sm:min-h-[1050px] flex flex-col justify-stretch py-0'
          : isLast
          ? 'flex-1 flex flex-col justify-start py-1'
          : 'py-1'
      }`}
      dir="rtl"
    >
      <div className={`flex items-center w-full flex-1 ${isFullDay ? 'min-h-[920px] sm:min-h-[1050px]' : ''}`}>
        {/* ۱. ستون ساعت شروع و پایان در سمت راست */}
        <div className="shrink-0 w-11 sm:w-12 flex flex-col items-center justify-center self-center text-center pl-0.5 sm:pl-1">
          <span className={`text-[20px] sm:text-[22px] font-bold leading-tight font-rooznameh ${
            isDarkMode ? 'text-[#9fb0e8]' : 'text-[#222b82]/75'
          }`}>
            {toPersianDigits(gap.shoro)}
          </span>
          <span className={`text-[14px] sm:text-[15px] font-medium leading-tight font-rooznameh mt-0.5 ${
            isDarkMode ? 'text-[#7888bf]' : 'text-[#222b82]/55'
          }`}>
            {toPersianDigits(gap.payan)}
          </span>
        </div>

        {/* ۲. ستون کتیبه عمودی خط‌چین و توخالی هم‌محور با نوار برنامه‌ها */}
        <div className="shrink-0 w-[40px] flex flex-col items-center justify-center mr-[1px] ml-[1px] self-stretch">
          <div className={`w-[2px] shrink-0 ${
            isDarkMode ? 'bg-[#3b49a2]/60' : 'bg-[#222b82]/40'
          } ${isFullDay ? 'h-[8px]' : isFirst ? 'flex-1 min-h-[8px]' : 'h-[6px]'}`} />

          <div
            ref={isFullDay ? fullDayWrapperRef : undefined}
            className={`w-[21px] flex items-center justify-center relative group ${
              isFullDay ? 'flex-1 my-0 min-h-[880px]' : 'shrink-0'
            }`}
            style={isFullDay ? undefined : { height: `${spineHeight}px` }}
            title="بازه بدون برنامه - کلیک کنید برای افزودن کار"
          >
            <svg
              width={katibehWidth + 4}
              height={katibehHeight + 4}
              viewBox={`-2 -2 ${katibehWidth + 4} ${katibehHeight + 4}`}
              className="block overflow-visible pointer-events-none"
              aria-hidden="true"
            >
              <path
                d={svgPath}
                fill="none"
                stroke={strokeColor}
                strokeWidth={1.8}
                strokeLinejoin="miter"
              />
            </svg>
          </div>

          <div className={`w-[2px] shrink-0 ${
            isDarkMode ? 'bg-[#3b49a2]/60' : 'bg-[#222b82]/40'
          } ${isFullDay ? 'h-[8px]' : isLast ? 'flex-1 min-h-[8px]' : 'h-[6px]'}`} />
        </div>

        {/* ۳. بازه زمانی و دکمه کتیبه‌ای افزودن کار و وظیفه */}
        <div className="flex-1 pr-[6px] pl-2 flex flex-col justify-center self-center min-w-0">
          <span className={`text-[15px] sm:text-[16px] font-bold font-rooznameh leading-tight mb-1.5 ${
            isDarkMode ? 'text-[#e2e8ff]' : 'text-[#222b82]/85'
          }`}>
            {toPersianDigits(gap.shoro)} تا {toPersianDigits(gap.payan)}{' '}
            ({formatDurationPersian(gap.moddatDaqiqeh)})
          </span>

          {/* دکمه دوتکه کتیبه‌ای افزودن کار به بازه خالی */}
          <div
            onClick={(e) => {
              e.stopPropagation();
              onOpenAddModal(gap.shoro, gap.payan);
            }}
            className="self-start flex items-center gap-1 cursor-pointer active:scale-95 transition-all group"
            title="افزودن کار و وظیفه به این بازه"
            role="button"
          >
            {/* کتیبه کوچک با مربع سفید مرکزی هم‌اندازه پله‌های کتیبه */}
            <div className={`w-[20px] h-[20px] sm:w-[22px] sm:h-[22px] beyt-shape-small flex items-center justify-center shrink-0 shadow-2xs transition-all ${
              isDarkMode
                ? 'bg-[#28357a] group-hover:bg-[#34449c]'
                : 'bg-[#222b82]/35 group-hover:bg-[#222b82]/50'
            }`}>
              <span className="w-[4px] h-[4px] sm:w-[4.4px] sm:h-[4.4px] bg-white block" />
            </div>

            {/* کتیبه کشیده باریک با عنوان افزودن کار */}
            <div className={`h-[20px] sm:h-[22px] beyt-shape-horizontal-sm px-4 sm:px-5 min-w-[130px] sm:min-w-[145px] flex items-center justify-center shadow-2xs transition-all ${
              isDarkMode
                ? 'bg-[#18204c] group-hover:bg-[#202a64] text-white'
                : 'bg-[#222b82]/20 group-hover:bg-[#222b82]/30 text-[#1c2368]'
            }`}>
              <span className="font-rooznameh text-[13.5px] sm:text-[14.5px] font-bold leading-none select-none pt-0.5">
                افزودن کار و وظیفه
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

// بهینه‌سازی کارت بازه خالی با React.memo
export const BedoneBarnamehCard = React.memo(BedoneBarnamehCardComponent);
export default BedoneBarnamehCard;

