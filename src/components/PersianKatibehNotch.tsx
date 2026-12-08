import React from 'react';

// مشخصات ورودی کتیبه کوچک دنباله‌دار در نوار بالا و پایین
interface PersianKatibehNotchProps {
  orientation?: 'top' | 'bottom'; // چسبیده به لبه بالا یا پایین نوار
  width?: number; // عرض بر حسب پیکسل
  height?: number; // ارتفاع بر حسب پیکسل
  color?: string; // رنگ پرکننده کتیبه
  borderColor?: string;
  borderWidth?: number; // پیش‌فرض صفر (بدون حاشیه)
  className?: string;
  onClick?: () => void;
  title?: string;
  active?: boolean;
  children?: React.ReactNode;
}

// مسیر برداری ثابت برای شبکه ۵۰ در ۷۰ کتیبه پله‌ای و پایه آن
const KATIBEH_NOTCH_PATH =
  'M 20 0 L 30 0 L 30 10 L 40 10 L 40 20 L 50 20 L 50 30 L 40 30 L 40 40 L 30 40 L 30 50 L 40 50 L 40 60 L 50 60 L 50 70 L 0 70 L 0 60 L 10 60 L 10 50 L 20 50 L 20 40 L 10 40 L 10 30 L 0 30 L 0 20 L 10 20 L 10 10 L 20 10 Z';

/**
 * کتیبه پله‌ای ایرانی دنباله‌دار با شبکه پیکسلی دقیق برای دکمه‌های هدر و تب‌های غیرفعال پایین
 */
const PersianKatibehNotchComponent: React.FC<PersianKatibehNotchProps> = ({
  orientation = 'bottom',
  width = 37.5,
  height = 52.5,
  color,
  borderColor,
  borderWidth = 0,
  className = '',
  onClick,
  title,
  active = false,
  children,
}) => {
  const defaultFill = active ? '#1f2275' : '#ffffff';
  const fillColor = color || defaultFill;
  const isTop = orientation === 'top';

  return (
    <div
      onClick={onClick}
      title={title}
      className={`relative select-none transition-transform flex flex-col items-center justify-center shrink-0 ${
        onClick ? 'cursor-pointer active:scale-95' : ''
      } ${className}`}
      style={{ width: `${width}px`, height: `${height}px` }}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
    >
      {/* پس‌زمینه برداری پله‌ای بدون خطوط اضافی */}
      <svg
        viewBox="0 0 50 70"
        fill={fillColor}
        stroke={borderWidth > 0 ? (borderColor || fillColor) : 'none'}
        strokeWidth={borderWidth}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full pointer-events-none transition-colors"
        style={{
          transform: isTop ? 'rotate(180deg)' : undefined,
        }}
        aria-hidden="true"
      >
        <path d={KATIBEH_NOTCH_PATH} />
      </svg>

      {/* جایگاه مرکزی آیکون درون سر لوزی‌شکل کتیبه */}
      <div
        className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none z-10 flex items-center justify-center leading-none"
        style={{
          top: isTop ? '64.3%' : '35.7%',
        }}
      >
        <div className="flex items-center justify-center leading-none text-[#1f2275]">
          {children}
        </div>
      </div>
    </div>
  );
};

// بهینه‌سازی کتیبه دنباله‌دار با React.memo
export const PersianKatibehNotch = React.memo(PersianKatibehNotchComponent);
export default PersianKatibehNotch;

