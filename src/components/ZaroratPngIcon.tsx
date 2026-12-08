import React from 'react';
import { Zarorat } from '../types';

// نگاشت مسیر تصاویر PNG آیکون‌های سه‌گانه سطح ضرورت کار
export const ZARORAT_ICON_SRC: Record<Zarorat, string> = {
  [Zarorat.Zarori]: '/assets/ui/zarori.png',
  [Zarorat.KamZarorat]: '/assets/ui/kam_zarorat.png',
  [Zarorat.GheyrZarori]: '/assets/ui/gheyr_zarori.png',
};

// فیلترهای استاندارد تغییر رنگ تصاویر PNG مشکی به سرمه‌ای یا سفید در تم روز و شب
export const NAVY_INK_FILTER =
  'brightness(0) saturate(100%) invert(14%) sepia(55%) saturate(2600%) hue-rotate(228deg) brightness(82%) contrast(98%)';
export const WHITE_INK_FILTER = 'brightness(0) invert(1)';

interface ZaroratPngIconProps {
  zarorat: Zarorat;
  tint?: 'white' | 'navy';
  className?: string;
}

// نمایش آیکون تصویر سطح ضرورت کار با تغییر رنگ خودکار بر اساس حالت پس‌زمینه
const ZaroratPngIconComponent: React.FC<ZaroratPngIconProps> = ({
  zarorat,
  tint = 'navy',
  className = 'w-3 h-3',
}) => {
  const label =
    zarorat === Zarorat.Zarori
      ? 'ضروری'
      : zarorat === Zarorat.KamZarorat
      ? 'کم ضرورت'
      : 'غیرضروری';

  return (
    <img
      src={ZARORAT_ICON_SRC[zarorat]}
      alt={label}
      draggable={false}
      className={`object-contain select-none pointer-events-none ${className}`}
      style={{
        filter: tint === 'white' ? WHITE_INK_FILTER : NAVY_INK_FILTER,
      }}
    />
  );
};

// بهینه‌سازی نشانگر تصویر ضرورت با React.memo
export const ZaroratPngIcon = React.memo(ZaroratPngIconComponent);

