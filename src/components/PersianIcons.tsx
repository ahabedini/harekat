import React from 'react';
import { Sparkles } from 'lucide-react';
import { Arseh } from '../types';

/**
 * آیکون‌های اختصاصی عرصه‌ها، بخش‌های ناوبری و نشان‌های هندسی زیلوی ایرانی
 */

// رندر یکپارچه آیکون‌های چندطیفی PNG با mask-image برای پذیرش پویای رنگ (currentColor) و حفظ شفافیت دوپله‌ای
export function ZilouMaskIcon({
  src,
  className = 'w-4 h-4',
}: {
  src: string;
  className?: string;
}) {
  return (
    <span
      className={`inline-block shrink-0 select-none pointer-events-none ${className}`}
      style={{
        backgroundColor: 'currentColor',
        maskImage: `url('${src}')`,
        WebkitMaskImage: `url('${src}')`,
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
      aria-hidden="true"
    />
  );
}

// ۱. معنویت: سجاده محراب‌دار حاشیه‌دار
export const ArsehMaanviIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.1) translate(-12 -12)">
      {/* قاب اصلی سجاده */}
      <rect x="5.5" y="4.7" width="13" height="14.6" rx="0.8" stroke="currentColor" strokeWidth="1.55" />
      {/* ریشه‌های بالا و پایین */}
      <path
        d="M5.5 3.1V4.7 M7.67 3.1V4.7 M9.83 3.1V4.7 M12 3.1V4.7 M14.17 3.1V4.7 M16.33 3.1V4.7 M18.5 3.1V4.7 M5.5 19.3V20.9 M7.67 19.3V20.9 M9.83 19.3V20.9 M12 19.3V20.9 M14.17 19.3V20.9 M16.33 19.3V20.9 M18.5 19.3V20.9"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      {/* لچک‌های گوشه بالایی */}
      <path
        d="M7.6 9.1V6.8H9.8 M16.4 9.1V6.8H14.2"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* طاق محراب میانی */}
      <path
        d="M8.5 17.2V12C8.5 10.75 9.5 10.15 10.35 9.65C11.15 9.18 11.65 8.5 12 7.65C12.35 8.5 12.85 9.18 13.65 9.65C14.5 10.15 15.5 10.75 15.5 12V17.2H8.5ZM8.5 15.2H15.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
    </g>
  </svg>
);

// ۲. علم: کتاب توپر با برچسب و عطف گرد
export const ArsehElmiIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.1) translate(-12 -12)">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M7.8 3.3H17.1C18.2 3.3 19.1 4.2 19.1 5.3V15.3C19.1 16.4 18.2 17.3 17.1 17.3H7.4C6.55 17.3 5.95 17.85 5.95 18.6C5.95 19.35 6.55 19.85 7.4 19.85H18.25C18.75 19.85 19.1 20.22 19.1 20.68C19.1 21.14 18.75 21.5 18.25 21.5H7.35C5.45 21.5 4.3 20.25 4.3 18.5V6.3C4.3 4.6 5.8 3.3 7.8 3.3ZM9.3 6.9C8.78 6.9 8.35 7.33 8.35 7.85C8.35 8.37 8.78 8.8 9.3 8.8H15.1C15.62 8.8 16.05 8.37 16.05 7.85C16.05 7.33 15.62 6.9 15.1 6.9H9.3Z"
      />
    </g>
  </svg>
);

// ۳. مهارت: چرخ‌دنده شش‌دندانه متقارن
export const ArsehMaharatiIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.1) translate(-12 -12)">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.95 6.36L10.34 3.46Q12 2.8 13.66 3.46L14.05 6.36A6 6 0 0 1 15.86 7.4L18.57 6.29Q19.97 7.4 20.23 9.17L17.91 10.96A6 6 0 0 1 17.91 13.04L20.23 14.83Q19.97 16.6 18.57 17.71L15.86 16.6A6 6 0 0 1 14.05 17.64L13.66 20.54Q12 21.2 10.34 20.54L9.95 17.64A6 6 0 0 1 8.14 16.6L5.43 17.71Q4.03 16.6 3.77 14.83L6.09 13.04A6 6 0 0 1 6.09 10.96L3.77 9.17Q4.03 7.4 5.43 6.29L8.14 7.4A6 6 0 0 1 9.95 6.36ZM12 9.1A2.9 2.9 0 1 0 12 14.9A2.9 2.9 0 1 0 12 9.1Z"
      />
    </g>
  </svg>
);

// ۴. فکر و بصیرت: مغز دوتکه با پرتوهای روشنایی
export const ArsehBasiratiIcon = ({ className = 'w-4 h-4' }: { className?: string }) => {
  const maskId = React.useId();
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* خط جداکننده میانی و شیارهای داخلی مغز */}
          <line x1="12" y1="6.4" x2="12" y2="17.6" stroke="black" strokeWidth="1.05" />
          <path
            d="M11.6 10.7C10.5 10.5 9.9 11.2 10.0 12.1 M12.4 13.3C13.5 13.5 14.1 12.8 14.0 11.9 M8.5 14.8C9.2 14.7 9.7 14.2 9.7 13.6 M15.5 9.3C14.8 9.4 14.3 9.9 14.3 10.5"
            fill="none"
            stroke="black"
            strokeWidth="0.95"
            strokeLinecap="round"
          />
        </mask>
      </defs>
      <g transform="translate(12 12) scale(1.1) translate(-12 -12)">
        {/* ۸ پرتو نورانی پیرامون */}
        <path
          d="M12 4.4V2.8 M17.35 6.65L18.5 5.5 M19.6 12H21.2 M17.35 17.35L18.5 18.5 M12 19.6V21.2 M6.65 17.35L5.5 18.5 M4.4 12H2.8 M6.65 6.65L5.5 5.5"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        {/* توده مغز */}
        <path
          mask={`url(#${maskId})`}
          d="M12 6.8C10.3 6.3 8.8 7.0 8.5 8.2C7.3 8.5 6.7 9.6 7.0 10.8C6.3 11.6 6.4 13.0 7.3 13.7C7.1 15.0 7.9 16.2 9.1 16.4C9.7 17.4 11.0 17.7 12 17.2C13.0 17.7 14.3 17.4 14.9 16.4C16.1 16.2 16.9 15.0 16.7 13.7C17.6 13.0 17.7 11.6 17.0 10.8C17.3 9.6 16.7 8.5 15.5 8.2C15.2 7.0 13.7 6.3 12 6.8Z"
        />
      </g>
    </svg>
  );
};

// ۵. کار و تشکیلات: شبکه انسانی پنج‌گرهی
export const ArsehKariIcon = ({ className = 'w-4 h-4' }: { className?: string }) => {
  const maskId = React.useId();
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* نیم‌رخ سفید فرد در مرکز حلقه */}
          <circle cx="12" cy="10.7" r="1.55" fill="black" />
          <path d="M9.15 15.1C9.5 13.45 10.65 12.75 12 12.75C13.35 12.75 14.5 13.45 14.85 15.1Z" fill="black" />
        </mask>
      </defs>
      <g transform="translate(12 12) scale(1.1) translate(-12 -12)">
        {/* بازوهای اتصال */}
        <path
          d="M12 12L8.7 5.2 M12 12L17.6 6.9 M12 12L18.5 15.7 M12 12L11.2 19.3 M12 12L4.8 14.0"
          stroke="currentColor"
          strokeWidth="1.45"
          strokeLinecap="round"
        />
        {/* گره‌های پنج‌گانه پیرامونی */}
        <circle cx="8.7" cy="5.2" r="1.95" />
        <circle cx="17.6" cy="6.9" r="1.95" />
        <circle cx="18.5" cy="15.7" r="1.95" />
        <circle cx="11.2" cy="19.3" r="1.95" />
        <circle cx="4.8" cy="14.0" r="1.95" />
        {/* دایره مرکزی با نیم‌رخ توخالی */}
        <circle cx="12" cy="12" r="4.4" mask={`url(#${maskId})`} />
      </g>
    </svg>
  );
};

// ۶. خانواده و روابط اجتماعی: قلب یکدست متقارن
export const ArsehKhanevadehIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.08) translate(-12 -12)">
      <path d="M12 20.1C11.75 20.1 11.5 20.0 11.3 19.83C6.8 16.05 3.6 13.1 3.6 9.35C3.6 6.45 5.85 4.25 8.7 4.25C10.25 4.25 11.4 4.98 12 5.95C12.6 4.98 13.75 4.25 15.3 4.25C18.15 4.25 20.4 6.45 20.4 9.35C20.4 13.1 17.2 16.05 12.7 19.83C12.5 20.0 12.25 20.1 12 20.1Z" />
    </g>
  </svg>
);

// ۷. سلامت جسم: جوانه داخل گلدان (فایل دوپله‌ای کاربر با حفظ سایه‌روشن شفافیت)
export const ArsehJesmaniIcon = ({ className = 'w-4 h-4' }: { className?: string }) => (
  <ZilouMaskIcon src="/assets/ui/v2/icons/arseh_jesmani.png" className={className} />
);

// آیکون‌های پنج بخش ناوبری پایین (همگی هم‌مرکز کامل با کادر بزرگ‌تر و بردار شفاف)

// ۱. نظام اهداف: سیبل و تیر (هم‌مرکز دقیق در کتیبه)
export const NavGoalsIcon = ({ className = 'w-[18.5px] h-[18.5px]' }: { className?: string }) => {
  const maskId = React.useId();
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* حلقه میانی و حاشیه جداکننده مسیر تیر */}
          <circle cx="11.5" cy="12.2" r="5.1" fill="black" />
          <circle cx="11.5" cy="12.2" r="2.8" fill="white" />
          <path d="M11.5 12.2L19.6 4.1" stroke="black" strokeWidth="2.9" strokeLinecap="round" />
        </mask>
      </defs>
      <g transform="translate(12 12) scale(1.08) translate(-12 -12)">
        {/* حلقه‌های سیبل */}
        <circle cx="11.5" cy="12.2" r="7.8" mask={`url(#${maskId})`} />
        {/* ساقه و پرهای تیر */}
        <path
          d="M11.5 12.2L18.3 5.4"
          stroke="currentColor"
          strokeWidth="1.55"
          strokeLinecap="round"
        />
        <path d="M17.0 4.1L17.5 6.2L19.6 6.7L20.9 5.4L18.9 4.8L18.3 2.8Z" />
      </g>
    </svg>
  );
};

// ۲. نظام وظائف: تخته‌شاسی فهرست
export const NavTasksIcon = ({ className = 'w-[18.5px] h-[18.5px]' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.08) translate(-12 -12)">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M9.7 5.5C10.05 4.1 11.0 3.3 12 3.3C13.0 3.3 13.95 4.1 14.3 5.5H17.3C18.45 5.5 19.4 6.45 19.4 7.6V18.4C19.4 19.55 18.45 20.5 17.3 20.5H6.7C5.55 20.5 4.6 19.55 4.6 18.4V7.6C4.6 6.45 5.55 5.5 6.7 5.5H9.7ZM12 4.7A1.0 1.0 0 1 0 12 6.7A1.0 1.0 0 1 0 12 4.7ZM8.3 10.3C7.75 10.3 7.3 10.75 7.3 11.3C7.3 11.85 7.75 12.3 8.3 12.3H12.5C13.05 12.3 13.5 11.85 13.5 11.3C13.5 10.75 13.05 10.3 12.5 10.3H8.3ZM8.3 14.3C7.75 14.3 7.3 14.75 7.3 15.3C7.3 15.85 7.75 16.3 8.3 16.3H12.5C13.05 16.3 13.5 15.85 13.5 15.3C13.5 14.75 13.05 14.3 12.5 14.3H8.3ZM15.7 10.3A1.0 1.0 0 1 0 15.7 12.3A1.0 1.0 0 1 0 15.7 10.3ZM15.7 14.3A1.0 1.0 0 1 0 15.7 16.3A1.0 1.0 0 1 0 15.7 14.3Z"
      />
    </g>
  </svg>
);

// ۳. برنامه‌ریزی: فهرست تیک‌دار همراه با نشان فرد
export const NavPlanningIcon = ({ className = 'w-[18.5px] h-[18.5px]' }: { className?: string }) => {
  const maskId = React.useId();
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="24" height="24" fill="white" />
          {/* دو تیک و دو خط سفید داخلی */}
          <path
            d="M5.7 8.0L7.1 9.4L9.5 6.8 M5.7 13.0L7.1 14.4L9.5 11.8 M11.1 8.2H14.9 M11.1 13.2H13.1"
            fill="none"
            stroke="black"
            strokeWidth="1.45"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* حاشیه جداکننده سفید دور آیکون فرد */}
          <circle cx="16.4" cy="13.5" r="3.05" fill="black" />
          <path d="M12.3 19.6C12.3 17.5 14.0 16.1 16.4 16.1C18.8 16.1 20.5 17.5 20.5 19.6Z" fill="black" />
        </mask>
      </defs>
      <g transform="translate(12 12) scale(1.08) translate(-12 -12)">
        {/* کارت فهرست */}
        <rect x="3.5" y="4.0" width="13.8" height="13.6" rx="2.4" mask={`url(#${maskId})`} />
        {/* فرد پایین-راست */}
        <circle cx="16.4" cy="13.5" r="1.95" />
        <path d="M13.3 19.5C13.3 18.0 14.55 17.1 16.4 17.1C18.25 17.1 19.5 18.0 19.5 19.5C19.5 19.95 19.15 20.2 18.7 20.2H14.1C13.65 20.2 13.3 19.95 13.3 19.5Z" />
      </g>
    </svg>
  );
};

// ۴. روایت‌ها: کره زمین هموار و تمیز
export const NavStoriesIcon = ({ className = 'w-[18.5px] h-[18.5px]' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12) scale(1.08) translate(-12 -12)">
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M12 3.5A8.5 8.5 0 1 0 12 20.5A8.5 8.5 0 1 0 12 3.5ZM11.15 18.75C7.9 18.35 5.4 15.65 5.3 12.35L9.4 16.45V17.3C9.4 18.1 10.05 18.75 10.85 18.75H11.15ZM17.0 16.65C16.8 16.0 16.2 15.55 15.45 15.55H14.6V13.0C14.6 12.55 14.2 12.15 13.75 12.15H8.65V10.45H10.35C10.8 10.45 11.2 10.05 11.2 9.6V7.9H12.9C13.85 7.9 14.6 7.15 14.6 6.2V5.85C17.05 6.85 18.75 9.25 18.75 12.0C18.75 13.75 18.08 15.38 17.0 16.65Z"
      />
    </g>
  </svg>
);

// ۵. حرکت من: نمایه کاربر با لبه‌های گرد و هموار
export const NavMyHarekatIcon = ({ className = 'w-[18.5px] h-[18.5px]' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={`shrink-0 ${className}`} aria-hidden="true">
    <g transform="translate(12 12.2) scale(1.1) translate(-12 -12.6)">
      <circle cx="12" cy="8.1" r="3.6" />
      <path d="M4.8 18.1C4.8 15.3 7.9 13.6 12 13.6C16.1 13.6 19.2 15.3 19.2 18.1C19.2 19.0 18.5 19.6 17.6 19.6H6.4C5.5 19.6 4.8 19.0 4.8 18.1Z" />
    </g>
  </svg>
);

// آیکون قیف فیلتر بخش دسته‌بندی روایت‌ها (منطبق بر طرح ارسالی کاربر)
export const StoryFilterIcon = ({ className = 'w-[13.5px] h-[13.5px]' }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" className={`shrink-0 ${className}`} aria-hidden="true">
    <path
      d="M4.5 5.2H19.5C20.0 5.2 20.3 5.5 20.3 6.0V7.7C20.3 8.4 20.0 9.0 19.4 9.5L14.2 13.4V18.0L9.8 20.3V13.4L4.6 9.5C4.0 9.0 3.7 8.4 3.7 7.7V6.0C3.7 5.5 4.0 5.2 4.5 5.2Z"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

// تابع یکپارچه برگرداندن آیکون هر عرصه برای جلوگیری از تکرار در هدر، مودال‌ها و کارت‌ها
export function renderArsehIcon(id: Arseh | 'all', className = 'w-4 h-4'): React.ReactNode {
  switch (id) {
    case Arseh.Maanvi:
      return <ArsehMaanviIcon className={className} />;
    case Arseh.Elmi:
      return <ArsehElmiIcon className={className} />;
    case Arseh.Maharati:
      return <ArsehMaharatiIcon className={className} />;
    case Arseh.Basirati:
      return <ArsehBasiratiIcon className={className} />;
    case Arseh.Jesmani:
      return <ArsehJesmaniIcon className={className} />;
    case Arseh.KariTashkilati:
      return <ArsehKariIcon className={className} />;
    case Arseh.Khanevadeh:
      return <ArsehKhanevadehIcon className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

// آیکون ورزش و تحرک در انتخابگر نمادها
export function WalkingPersonIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className}>
      <circle cx="13" cy="4" r="2" />
      <path d="m8 21 3-6 2 2 3 4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 11l-3 4-4-2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="m10 8 3 2 4-2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// مختصات ثابت نقش زیلوی میبد برای دکمه افزودن (۱۷ در ۱۷ پیکسل)
const ZILOU_ADD_CELLS: readonly [number, number][] = [
  // ردیف ۰
  [0, 0], [6, 0], [12, 0],
  // ردیف ۱
  [1, 1], [2, 1], [3, 1], [5, 1], [7, 1], [9, 1], [10, 1], [11, 1],
  // ردیف ۲
  [1, 2], [4, 2], [8, 2], [11, 2],
  // ردیف ۳
  [1, 3], [3, 3], [9, 3], [11, 3],
  // ردیف ۴
  [2, 4], [10, 4],
  // ردیف ۵
  [1, 5], [6, 5], [11, 5],
  // ردیف ۶
  [0, 6], [5, 6], [6, 6], [7, 6], [12, 6],
  // ردیف ۷
  [1, 7], [6, 7], [11, 7],
  // ردیف ۸
  [2, 8], [10, 8],
  // ردیف ۹
  [1, 9], [3, 9], [9, 9], [11, 9],
  // ردیف ۱۰
  [1, 10], [4, 10], [8, 10], [11, 10],
  // ردیف ۱۱
  [1, 11], [2, 11], [3, 11], [5, 11], [7, 11], [9, 11], [10, 11], [11, 11],
  // ردیف ۱۲
  [0, 12], [6, 12], [12, 12],
];

// دکمه افزودن شناور با نقشه پیکسلی زیلوی میبد
export function ZilouAddIcon({
  className = 'w-12 h-12',
  isDarkMode = false,
}: {
  className?: string;
  isDarkMode?: boolean;
}) {
  const frameColor = isDarkMode ? '#4456b8' : '#10167a';
  const bgColor = isDarkMode ? '#0b0e24' : '#ffffff';
  const motifColor = isDarkMode ? '#dce3ff' : '#133199';

  return (
    <svg
      viewBox="0 0 17 17"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {/* قاب بیرونی */}
      <rect x="0" y="0" width="17" height="17" fill={frameColor} />
      {/* بوم ۱۵ در ۱۵ داخلی */}
      <rect x="1" y="1" width="15" height="15" fill={bgColor} />
      {/* مربع‌های متقارن زیلو و علامت به‌علاوه مرکزی */}
      {ZILOU_ADD_CELLS.map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx + 2}
          y={cy + 2}
          width="1"
          height="1"
          fill={motifColor}
        />
      ))}
    </svg>
  );
}

// نشان مربعی لوزی+به‌علاوه در کنار عنوان مودال افزودن کار (منطبق بر هندسه دقیق ZilouAddIcon)
export function ZilouTitleSquareIcon({
  className = 'w-7 h-7',
  isDarkMode = false,
  bgColor,
  fgColor,
  accentColor,
}: {
  className?: string;
  isDarkMode?: boolean;
  bgColor?: string;
  fgColor?: string;
  accentColor?: string;
}) {
  const bg = bgColor ?? (isDarkMode ? '#3f51b5' : '#1b227a');
  const fg = fgColor ?? '#ffffff';
  const accent = accentColor ?? (isDarkMode ? '#93a6ff' : '#9ca9e8');

  const isCornerMotif = (x: number, y: number) =>
    (x === 0 && y === 0) ||
    (x === 12 && y === 0) ||
    (x === 0 && y === 12) ||
    (x === 12 && y === 12) ||
    (y === 1 && (x <= 3 || x >= 9)) ||
    (y === 11 && (x <= 3 || x >= 9)) ||
    (x === 1 && (y <= 3 || y >= 9)) ||
    (x === 11 && (y <= 3 || y >= 9));

  return (
    <svg
      viewBox="0 0 15 15"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="15" height="15" fill={bg} />
      {ZILOU_ADD_CELLS.map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx + 1}
          y={cy + 1}
          width="1"
          height="1"
          fill={isCornerMotif(cx, cy) ? accent : fg}
        />
      ))}
    </svg>
  );
}

// مختصات ثابت نقش زیلوی هدف (۱۳ در ۱۳ برگرفته از نشان افزودن هدف)
const ZILOU_GOAL_ADD_CELLS: readonly [number, number][] = [
  // ردیف ۰
  [0, 0], [1, 0], [6, 0], [11, 0], [12, 0],
  // ردیف ۱
  [0, 1], [5, 1], [7, 1], [12, 1],
  // ردیف ۲
  [4, 2], [8, 2],
  // ردیف ۳
  [3, 3], [5, 3], [7, 3], [9, 3],
  // ردیف ۴
  [2, 4], [5, 4], [7, 4], [10, 4],
  // ردیف ۵
  [1, 5], [3, 5], [4, 5], [5, 5], [7, 5], [8, 5], [9, 5], [11, 5],
  // ردیف ۶
  [0, 6], [6, 6], [12, 6],
  // ردیف ۷
  [1, 7], [3, 7], [4, 7], [5, 7], [7, 7], [8, 7], [9, 7], [11, 7],
  // ردیف ۸
  [2, 8], [5, 8], [7, 8], [10, 8],
  // ردیف ۹
  [3, 9], [5, 9], [7, 9], [9, 9],
  // ردیف ۱۰
  [4, 10], [8, 10],
  // ردیف ۱۱
  [0, 11], [5, 11], [7, 11], [12, 11],
  // ردیف ۱۲
  [0, 12], [1, 12], [6, 12], [11, 12], [12, 12],
];

// دکمه افزودن هدف شناور با نقشه پیکسلی هدف و پشتیبانی کامل از حالت شب مشابه ZilouAddIcon
export function ZilouGoalAddIcon({
  className = 'w-12 h-12',
  isDarkMode = false,
}: {
  className?: string;
  isDarkMode?: boolean;
}) {
  const frameColor = isDarkMode ? '#4456b8' : '#00009d';
  const bgColor = isDarkMode ? '#0b0e24' : '#ffffff';
  const motifColor = isDarkMode ? '#dce3ff' : '#0047bc';

  return (
    <svg
      viewBox="0 0 17 17"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="17" height="17" fill={frameColor} />
      <rect x="1" y="1" width="15" height="15" fill={bgColor} />
      {ZILOU_GOAL_ADD_CELLS.map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx + 2}
          y={cy + 2}
          width="1"
          height="1"
          fill={motifColor}
        />
      ))}
    </svg>
  );
}

// نشان مربعی اختصاصی مودال ایجاد هدف در گوشه راست بالا
export function ZilouGoalTitleSquareIcon({
  className = 'w-7 h-7',
  isDarkMode = false,
}: {
  className?: string;
  isDarkMode?: boolean;
}) {
  const bg = isDarkMode ? '#3f51b5' : '#1b227a';
  const fg = '#ffffff';
  const accent = isDarkMode ? '#93a6ff' : '#9ca9e8';

  const isCornerBracket = (x: number, y: number) =>
    (x <= 1 && y <= 1) ||
    (x >= 11 && y <= 1) ||
    (x <= 1 && y >= 11) ||
    (x >= 11 && y >= 11);

  return (
    <svg
      viewBox="0 0 15 15"
      className={className}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <rect x="0" y="0" width="15" height="15" fill={bg} />
      {ZILOU_GOAL_ADD_CELLS.map(([cx, cy], i) => (
        <rect
          key={i}
          x={cx + 1}
          y={cy + 1}
          width="1"
          height="1"
          fill={isCornerBracket(cx, cy) ? accent : fg}
        />
      ))}
    </svg>
  );
}

// نماد اختصاصی کنار عنوان روایت‌ها با استفاده از تصویر برش‌خورده PNG کاربر و رنگ‌پذیری پویا در روز و شب
export function ZilouStoryTitleIcon({
  className = 'w-6 h-6',
  color = '#94928d',
}: {
  className?: string;
  color?: string;
}) {
  return (
    <span
      className={`inline-block shrink-0 select-none pointer-events-none ${className}`}
      style={{
        backgroundColor: color,
        maskImage: "url('/assets/ui/v2/story_title_icon.png')",
        WebkitMaskImage: "url('/assets/ui/v2/story_title_icon.png')",
        maskSize: 'contain',
        WebkitMaskSize: 'contain',
        maskRepeat: 'no-repeat',
        WebkitMaskRepeat: 'no-repeat',
        maskPosition: 'center',
        WebkitMaskPosition: 'center',
      }}
      aria-hidden="true"
    />
  );
}
