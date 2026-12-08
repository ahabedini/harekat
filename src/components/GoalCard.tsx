import React, { useEffect, useRef } from 'react';
import { Hadaf } from '../types';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { Check } from 'lucide-react';
import { toPersianDigits } from '../utils/persianDate';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { getArsehColor } from '../utils/arsehTheme';
import { GoalProgressSlider } from './GoalProgressSlider';

// مشخصات ورودی کارت نمایش هر هدف
interface GoalCardProps {
  hadaf: Hadaf;
  isDarkMode?: boolean;
  onToggleAchieved?: () => void;
  onUpdateProgress?: (progress: number) => void;
  onClickDetails?: () => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onToggleSelect?: () => void;
}

const GoalCardComponent: React.FC<GoalCardProps> = ({
  hadaf,
  isDarkMode = false,
  onUpdateProgress,
  onClickDetails,
  selectionMode = false,
  isSelected = false,
  onLongPress,
  onToggleSelect,
}) => {
  // مراجع مدیریت نگهداشتن طولانی (Long Press) برای ورود به حالت انتخاب چندتایی
  const longPressTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  // پاک‌سازی تایمر لمس طولانی و مختصات شروع
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  // پاک‌سازی تایمر در زمان حذف کامپوننت از صفحه برای جلوگیری از نشت حافظه
  useEffect(() => () => clearLongPress(), []);

  // شروع پایش لمس طولانی با تاخیر ۴۷۵ میلی‌ثانیه
  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || selectionMode || !onLongPress) return;
    suppressNextClickRef.current = false;
    clearLongPress();
    pointerStartRef.current = { x: e.clientX, y: e.clientY };
    longPressTimerRef.current = window.setTimeout(() => {
      suppressNextClickRef.current = true;
      longPressTimerRef.current = null;
      try {
        navigator.vibrate?.(25);
      } catch {
        // در دستگاه‌های بدون پشتیبانی لرزش نادیده گرفته می‌شود
      }
      onLongPress();
    }, 475);
  };

  const handleCardPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointerStartRef.current) return;
    const dist = Math.hypot(
      e.clientX - pointerStartRef.current.x,
      e.clientY - pointerStartRef.current.y
    );
    if (dist > 10) clearLongPress();
  };

  const handleCardClick = () => {
    if (suppressNextClickRef.current) {
      suppressNextClickRef.current = false;
      return;
    }
    if (selectionMode) {
      onToggleSelect?.();
      return;
    }
    onClickDetails?.();
  };

  const renderRightIcon = () =>
    renderNamayeKarIcon(hadaf.namayeKar, hadaf.arsehKar, 'w-[18px] h-[18px] text-white stroke-[2.2]');

  const goalColor = getArsehColor(hadaf.arsehKar, isDarkMode);
  const savedProgress = Math.max(0, Math.min(100, hadaf.meghdarPishraft ?? 0));
  const datedDeadline = hadaf.tarikhHadaf?.trim() || '';
  const headlineDeadline = hadaf.mohlat?.trim() || '';
  const hasDeadlineBadges = Boolean(datedDeadline || headlineDeadline);

  return (
    <div
      onPointerDown={handleCardPointerDown}
      onPointerMove={handleCardPointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      className={`group relative flex items-center w-full box-border py-0.5 px-0.5 select-none ${
        hadaf.tahaqoqYafte ? 'opacity-65' : ''
      }`}
      dir="rtl"
    >
      {/* کارت هدف + خط کشویی گرادیانی پیشرفت در پایین */}
      <div className="flex-1 min-w-0 flex flex-col">
        <div className="flex items-center w-full gap-2">
          {/* چک‌باکس انتخاب چندتایی هم‌راستا با وسط کتیبه */}
          {selectionMode && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect?.();
              }}
              className={`shrink-0 w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-none border-2 flex items-center justify-center cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#1f2275] border-[#1f2275] text-white dark:bg-[#4456b8] dark:border-[#7c92ff]'
                  : isDarkMode
                  ? 'bg-[#0b0e24] border-[#6782ff]/70'
                  : 'bg-white border-[#1f2275]/55'
              }`}
              aria-label="انتخاب هدف"
            >
              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
          )}

          {/* کتیبه کوچک سمت راست (نماد هدف) */}
          <div className="shrink-0 mr-0.5 sm:mr-1">
            <PersianCardKatibeh size={42} color={goalColor}>
              {renderRightIcon()}
            </PersianCardKatibeh>
          </div>

          {/* کتیبه کشیده اصلی هدف */}
          <div
            onClick={handleCardClick}
            className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-3.5 sm:pr-6 sm:pl-4 flex items-center justify-between gap-2 transition-all cursor-pointer shadow-xs hover:brightness-110"
            style={{ backgroundColor: goalColor }}
          >
            {/* عنوان هدف (در صورت طولانی‌بودن تا دو خط در کتیبه نمایش داده می‌شود) */}
            <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
              <h3
                className={`font-rooznameh font-bold text-white ${
                  hadaf.onvan.trim().length > 24
                    ? 'text-[14.5px] sm:text-[15.5px] leading-[1.18] line-clamp-2 translate-y-[1px]'
                    : 'text-[17px] sm:text-[18.5px] leading-[1.2] line-clamp-2 translate-y-[2.5px]'
                } ${hadaf.tahaqoqYafte ? 'line-through opacity-55' : ''}`}
              >
                {toPersianDigits(hadaf.onvan)}
              </h3>
            </div>

            {/* مستطیل‌های زمان رسیدن به هدف (بالایی: تاریخ‌دار، پایینی: تیتری؛ حداکثر ۱/۴ طول کتیبه با برش نقطه‌چین) */}
            {hasDeadlineBadges && (
              <div className="shrink-0 max-w-[25%] min-w-0 flex flex-col items-end justify-center gap-[2.5px] ml-1 sm:ml-1.5 translate-x-[5px]">
                {datedDeadline && (
                  <div
                    className="w-fit max-w-full h-[13.5px] px-1.5 flex items-center justify-center border overflow-hidden"
                    style={{
                      backgroundColor: isDarkMode
                        ? 'rgba(8, 10, 28, 0.44)'
                        : 'rgba(11, 14, 46, 0.32)',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: 'rgba(255, 255, 255, 0.94)',
                    }}
                    title={toPersianDigits(datedDeadline)}
                  >
                    <span className="block truncate font-rooznameh font-bold text-[11.5px] sm:text-[12px] leading-none pt-[0.5px] translate-y-[1px]">
                      {toPersianDigits(datedDeadline)}
                    </span>
                  </div>
                )}

                {headlineDeadline && (
                  <div
                    className="w-fit max-w-full h-[15.5px] px-1.5 flex items-center justify-center border overflow-hidden"
                    style={{
                      backgroundColor: isDarkMode
                        ? 'rgba(8, 10, 28, 0.44)'
                        : 'rgba(11, 14, 46, 0.32)',
                      borderColor: 'rgba(255, 255, 255, 0.16)',
                      color: 'rgba(255, 255, 255, 0.94)',
                    }}
                    title={toPersianDigits(headlineDeadline)}
                  >
                    <span className="block truncate font-rooznameh font-bold text-[11.5px] sm:text-[12px] leading-none pt-[1.5px]">
                      {toPersianDigits(headlineDeadline)}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* خط کشویی گرادیانی میزان پیشرفت هدف زیر کتیبه */}
        <div className="w-full pr-1.5 pl-1 mt-[2px]">
          <GoalProgressSlider
            value={savedProgress}
            color={goalColor}
            isDarkMode={isDarkMode}
            disabled={selectionMode}
            commitOnEndOnly
            onChange={onUpdateProgress}
            onDragStart={clearLongPress}
            stopPropagation
          />
        </div>
      </div>
    </div>
  );
};

// بهینه‌سازی رندر کارت هدف با React.memo
export const GoalCard = React.memo(GoalCardComponent);
export default GoalCard;


