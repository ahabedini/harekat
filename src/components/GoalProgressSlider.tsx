import React, { useRef, useState } from 'react';
import { toPersianDigits } from '../utils/persianDate';

// تبدیل کد رنگ هگز (#RRGGBB یا #RGB) به RGBA برای ساخت گرادیان هماهنگ با رنگ هر عرصه
export function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    const r = parseInt(cleaned[0] + cleaned[0], 16);
    const g = parseInt(cleaned[1] + cleaned[1], 16);
    const b = parseInt(cleaned[2] + cleaned[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  } else if (cleaned.length === 6) {
    const r = parseInt(cleaned.slice(0, 2), 16);
    const g = parseInt(cleaned.slice(2, 4), 16);
    const b = parseInt(cleaned.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }
  }
  return `rgba(31, 34, 117, ${alpha})`;
}

// مشخصات ورودی خط کشویی گرادیانی میزان تحقق/پیشرفت هدف (مشترک بین کارت هدف و فرم افزودن هدف)
interface GoalProgressSliderProps {
  value: number;
  color: string;
  isDarkMode?: boolean;
  disabled?: boolean;
  commitOnEndOnly?: boolean;
  onChange?: (progress: number) => void;
  onDragStart?: () => void;
  stopPropagation?: boolean;
  trackHeight?: number;
  thumbSize?: number;
}

const GoalProgressSliderComponent: React.FC<GoalProgressSliderProps> = ({
  value,
  color,
  isDarkMode = false,
  disabled = false,
  commitOnEndOnly = false,
  onChange,
  onDragStart,
  stopPropagation = false,
  trackHeight = 3.5,
  thumbSize = 10.5,
}) => {
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const latestDragPctRef = useRef<number>(0);
  const [dragProgress, setDragProgress] = useState<number | null>(null);

  // محاسبه درصد پیشرفت از چپ به راست (۰٪ چپ تا ۱۰۰٪ راست) بر اساس مختصات افقی اشاره‌گر
  const computeLtrProgressFromClientX = (clientX: number): number | null => {
    if (!sliderTrackRef.current) return null;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    if (rect.width <= 0) return null;
    const raw = ((clientX - rect.left) / rect.width) * 100;
    return Math.max(0, Math.min(100, raw));
  };

  const handleThumbPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (stopPropagation) e.stopPropagation();
    onDragStart?.();
    if (disabled || !onChange) return;
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pct = computeLtrProgressFromClientX(e.clientX);
    if (pct !== null) {
      latestDragPctRef.current = pct;
      setDragProgress(pct);
      if (!commitOnEndOnly) {
        onChange(Math.round(pct));
      }
    }
  };

  const handleThumbPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    if (stopPropagation) e.stopPropagation();
    const pct = computeLtrProgressFromClientX(e.clientX);
    if (pct !== null) {
      latestDragPctRef.current = pct;
      setDragProgress(pct);
      if (!commitOnEndOnly) {
        onChange?.(Math.round(pct));
      }
    }
  };

  const handleThumbPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    if (stopPropagation) e.stopPropagation();
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const pct = computeLtrProgressFromClientX(e.clientX);
    const finalPct = Math.round(pct !== null ? pct : latestDragPctRef.current);
    onChange?.(finalPct);
    setDragProgress(null);
  };

  const clampedValue = Math.max(0, Math.min(100, value));
  const isDragging = dragProgress !== null;
  const displayProgress = isDragging ? dragProgress : clampedValue;
  const roundedDisplayProgress = Math.round(displayProgress);

  // گرادیان از ابتدای خط (کم‌رنگ و ملایم) تا نزدیک مربع (پررنگ و غلیظ‌تر)
  const trackGradient = `linear-gradient(to right, ${hexToRgba(color, 0.2)} 0%, ${hexToRgba(
    color,
    0.46
  )} 52%, ${hexToRgba(color, 0.82)} 82%, ${color} 100%)`;

  return (
    <div
      ref={sliderTrackRef}
      dir="ltr"
      onClick={(e) => {
        if (stopPropagation) e.stopPropagation();
      }}
      title={`میزان تحقق هدف: ${toPersianDigits(roundedDisplayProgress)}٪`}
      className={`relative w-full h-[16px] flex items-center select-none ${
        disabled ? 'pointer-events-none opacity-60' : ''
      }`}
    >
      {/* خط زمینه نازک تمام‌عرض */}
      <div
        className="relative w-full overflow-visible"
        style={{
          height: `${trackHeight}px`,
          backgroundColor: isDarkMode ? 'rgba(130, 148, 255, 0.25)' : 'rgba(31, 34, 117, 0.18)',
        }}
      >
        {/* بخش پرشده خط از سمت چپ تا محل مربع با گرادیان تقویت‌شونده در نزدیکی مربع */}
        <div
          className="absolute inset-y-0 left-0 pointer-events-none"
          style={{
            width: `${displayProgress}%`,
            background: trackGradient,
          }}
        />

        {/* دستگیره مربع قابل کشیدن (شروع درگ منحصراً از روی خود مربع) */}
        <div
          onPointerDown={handleThumbPointerDown}
          onPointerMove={handleThumbPointerMove}
          onPointerUp={handleThumbPointerEnd}
          onPointerCancel={handleThumbPointerEnd}
          onClick={(e) => {
            if (stopPropagation) e.stopPropagation();
          }}
          className={`absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-[26px] h-[22px] flex items-center justify-center touch-none select-none z-10 ${
            disabled ? 'pointer-events-none' : isDragging ? 'cursor-grabbing' : 'cursor-grab'
          }`}
          style={{
            left: `calc(${displayProgress}% - ${(displayProgress / 100) * thumbSize}px + ${thumbSize / 2}px)`,
          }}
        >
          <div
            className="rounded-none border-[1.5px] shadow-2xs pointer-events-none"
            style={{
              width: `${thumbSize}px`,
              height: `${thumbSize}px`,
              backgroundColor: color,
              borderColor: isDarkMode ? '#e4ebff' : '#ffffff',
            }}
          />
        </div>
      </div>
    </div>
  );
};

// مموآیز کردن اسلایدر گرادیانی پیشرفت هدف برای رندر روان هنگام کشیدن
export const GoalProgressSlider = React.memo(GoalProgressSliderComponent);
export default GoalProgressSlider;
