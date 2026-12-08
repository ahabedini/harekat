import React from 'react';

// مشخصات ورودی کتیبه مربعی متقارن کنار هر کارت
interface PersianCardKatibehProps {
  size?: number; // اندازه ضلع مربع بر حسب پیکسل (نسبت ۱ به ۱)
  width?: number; // پشتیبانی از پارامترهای قبلی
  height?: number;
  color?: string; // رنگ پس‌زمینه کتیبه متناسب با عرصه کار
  className?: string;
  children?: React.ReactNode;
}

/**
 * کتیبه کوچک متقارن میانی برای نمایش آیکون کارت‌ها:
 * با حفظ نسبت دقیق ۱ به ۱ از کشیدگی عمودی آیکون جلوگیری می‌کند.
 */
const PersianCardKatibehComponent: React.FC<PersianCardKatibehProps> = ({
  size = 38,
  width,
  height,
  color = '#1f2275',
  className = '',
  children,
}) => {
  const finalSize = size || (width && height ? Math.min(width, height) : 38);

  return (
    <div
      className={`shrink-0 beyt-shape-small flex items-center justify-center select-none shadow-xs transition-transform ${className}`}
      style={{
        width: `${finalSize}px`,
        height: `${finalSize}px`,
        backgroundColor: color,
      }}
    >
      <div className="flex items-center justify-center leading-none text-white pointer-events-none">
        {children}
      </div>
    </div>
  );
};

// بهینه‌سازی کتیبه کارت با React.memo
export const PersianCardKatibeh = React.memo(PersianCardKatibehComponent);
export default PersianCardKatibeh;

