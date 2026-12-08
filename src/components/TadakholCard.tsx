import React from 'react';
import { formatDurationPersian } from '../utils/persianDate';

// مشخصات ورودی کارت هشدار تداخل زمانی دو برنامه
interface TadakholCardProps {
  mizanTadakholDaqiqeh: number;
}

const TadakholCardComponent: React.FC<TadakholCardProps> = ({ mizanTadakholDaqiqeh }) => {
  return (
    <div className="w-full py-1 select-none pr-0 sm:pr-[4px]" dir="rtl">
      <div className="flex items-center w-full">
        {/* ۱. فضای هم‌تراز ستون ساعت */}
        <div className="shrink-0 w-11 sm:w-12 pl-0.5 sm:pl-1" aria-hidden="true" />

        {/* ۲. خط قرمز هشدار در محور عمودی میانی */}
        <div className="shrink-0 w-[40px] flex flex-col items-center justify-center mr-[1px] ml-[1px] self-stretch">
          <div className="w-[3px] h-7 bg-rose-500 rounded-full shadow-xs" />
        </div>

        {/* ۳. کتیبه هشدار میزان تداخل زمانی */}
        <div className="flex-1 pr-3 pl-2 flex items-center min-w-0">
          <div className="inline-flex items-center gap-1.5 px-4 py-1.5 beyt-shape-horizontal-sm bg-rose-200/70 text-rose-800 shadow-2xs">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0 animate-pulse" />
            <span className="text-[12px] sm:text-[13px] font-bold text-rose-700 font-rooznameh leading-none">
              این دو برنامه به اندازه {formatDurationPersian(mizanTadakholDaqiqeh)} با هم تداخل دارند
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

// بهینه‌سازی کارت تداخل با React.memo
export const TadakholCard = React.memo(TadakholCardComponent);

