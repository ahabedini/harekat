import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Hadaf } from '../types';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { Check } from 'lucide-react';
import { toPersianDigits } from '../utils/persianDate';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { getArsehColor } from '../utils/arsehTheme';
import { GoalProgressSlider, hexToRgba } from './GoalProgressSlider';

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

const BADGE_GAP_PX = 4;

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

  // مراجع چیدمان هوشمند برچسب‌ها بین ردیف اول و ردیف دوم زیر کتیبه
  const badgesContainerRef = useRef<HTMLDivElement>(null);
  const datedRef = useRef<HTMLDivElement>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const subtitleBoxRef = useRef<HTMLDivElement>(null);
  const row2TagRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cachedTagWidthsRef = useRef<number[]>([]);
  const [row1TagCount, setRow1TagCount] = useState(0);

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
  const subtitle = hadaf.tozihat?.trim() || '';
  const tags = useMemo(
    () => (hadaf.barchasb || []).map((t) => t.trim()).filter(Boolean),
    [hadaf.barchasb]
  );

  const hasRow1Core = Boolean(datedDeadline || headlineDeadline || subtitle);
  const hasAnySubBadges = hasRow1Core || tags.length > 0;
  const tagsSignature = tags.join('\u0001');

  // ریست کردن شمارش برچسب‌های ردیف بالا هنگام تغییر محتوا تا عرض واقعی همه برچسب‌ها اندازه‌گیری شود
  useLayoutEffect(() => {
    cachedTagWidthsRef.current = [];
    setRow1TagCount(0);
  }, [datedDeadline, headlineDeadline, subtitle, tagsSignature, selectionMode]);

  // محاسبه دقیق تعداد برچسب‌هایی که در فضای باقیمانده ردیف اول جا می‌شوند
  useLayoutEffect(() => {
    if (!hasAnySubBadges || tags.length === 0) {
      if (row1TagCount !== 0) setRow1TagCount(0);
      return;
    }

    const computeFit = () => {
      const container = badgesContainerRef.current;
      if (!container) return;

      const style = window.getComputedStyle(container);
      const padL = parseFloat(style.paddingLeft) || 0;
      const padR = parseFloat(style.paddingRight) || 0;
      const availableWidth = container.clientWidth - padL - padR;
      if (availableWidth <= 0) return;

      // ثبت عرض واقعی برچسب‌های ردیف دوم در اولین عبور
      tags.forEach((_, idx) => {
        const el = row2TagRefs.current[idx];
        if (el && el.offsetWidth > 0) {
          cachedTagWidthsRef.current[idx] = el.offsetWidth;
        }
      });

      if (cachedTagWidthsRef.current.length < tags.length) return;

      const fixedItems: number[] = [];
      if (datedRef.current) fixedItems.push(datedRef.current.offsetWidth);
      if (headlineRef.current) fixedItems.push(headlineRef.current.offsetWidth);
      if (subtitleBoxRef.current) {
        const subEl = subtitleBoxRef.current;
        const subText = subEl.querySelector('span');
        const subNaturalWidth = subText
          ? Math.ceil(subText.scrollWidth + (subEl.offsetWidth - subText.clientWidth))
          : subEl.scrollWidth;
        fixedItems.push(Math.max(subEl.offsetWidth, subNaturalWidth));
      }

      let usedWidth = fixedItems.reduce(
        (acc, w, idx) => acc + w + (idx > 0 ? BADGE_GAP_PX : 0),
        0
      );

      let fitCount = 0;
      for (let i = 0; i < tags.length; i += 1) {
        const tagW = cachedTagWidthsRef.current[i] ?? 0;
        const needed = tagW + (usedWidth > 0 ? BADGE_GAP_PX : 0);
        if (usedWidth + needed <= availableWidth - 1) {
          usedWidth += needed;
          fitCount += 1;
        } else {
          break;
        }
      }

      setRow1TagCount((prev) => (prev === fitCount ? prev : fitCount));
    };

    computeFit();

    if (typeof ResizeObserver !== 'undefined' && badgesContainerRef.current) {
      const ro = new ResizeObserver(computeFit);
      ro.observe(badgesContainerRef.current);
      return () => ro.disconnect();
    }
    return undefined;
  }, [hasAnySubBadges, tags, datedDeadline, headlineDeadline, subtitle, selectionMode, row1TagCount]);

  const row1Tags = tags.slice(0, row1TagCount);
  const row2Tags = tags.slice(row1TagCount);
  const showRow1 = hasRow1Core || row1Tags.length > 0;

  const deadlineStyle: React.CSSProperties = {
    backgroundColor: hexToRgba(goalColor, isDarkMode ? 0.34 : 0.15),
    borderColor: hexToRgba(goalColor, isDarkMode ? 0.56 : 0.3),
    color: isDarkMode ? '#eef2ff' : goalColor,
  };

  const neutralBadgeStyle: React.CSSProperties = {
    backgroundColor: isDarkMode ? 'rgba(148, 163, 184, 0.18)' : 'rgba(100, 108, 130, 0.13)',
    borderColor: isDarkMode ? 'rgba(148, 163, 184, 0.3)' : 'rgba(100, 108, 130, 0.24)',
    color: isDarkMode ? '#cbd5e1' : '#464d63',
  };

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
      {/* کارت هدف + مستطیل‌های اطلاعات زیر کتیبه + خط کشویی گرادیانی پیشرفت */}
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

          {/* کتیبه کشیده اصلی هدف (تمام عرض برای عنوان هدف) */}
          <div
            onClick={handleCardClick}
            className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-5.5 sm:pr-6 sm:pl-6 flex items-center justify-between gap-2 transition-all cursor-pointer shadow-xs hover:brightness-110"
            style={{ backgroundColor: goalColor }}
          >
            <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center">
              <h3
                className={`font-rooznameh font-bold text-white ${
                  hadaf.onvan.trim().length > 32
                    ? 'text-[14.5px] sm:text-[15.5px] leading-[1.18] line-clamp-2 translate-y-[1px]'
                    : 'text-[17px] sm:text-[18.5px] leading-[1.2] line-clamp-2 translate-y-[2.5px]'
                } ${hadaf.tahaqoqYafte ? 'line-through opacity-55' : ''}`}
              >
                {toPersianDigits(hadaf.onvan)}
              </h3>
            </div>
          </div>
        </div>

        {/* مستطیل‌های زمان رسیدن، زیرعنوان و برچسب‌ها هم‌راستا با دندانه دوم کتیبه کشیده از چپ و کتیبه کوچک از راست */}
        {hasAnySubBadges && (
          <div
            ref={badgesContainerRef}
            onClick={handleCardClick}
            className={`w-full flex flex-col gap-[3px] mt-[3px] pl-[8.5px] pr-[10.5px] sm:pr-[12.5px] cursor-pointer ${
              selectionMode ? 'pr-[36.5px] sm:pr-[40.5px]' : ''
            }`}
          >
            {/* ردیف اول از چپ: [تاریخ] [زمان] [زیرعنوان] و در صورت وجود فضای آزاد [برچسب‌ها] */}
            {showRow1 && (
              <div dir="ltr" className="w-full min-w-0 flex flex-nowrap items-center gap-[4px] overflow-hidden">
                {datedDeadline && (
                  <div
                    ref={datedRef}
                    className="shrink-0 max-w-[92px] h-[16px] px-1.5 flex items-center justify-center border overflow-hidden"
                    style={deadlineStyle}
                    title={toPersianDigits(datedDeadline)}
                  >
                    <span
                      dir="rtl"
                      className="block truncate font-rooznameh font-bold text-[11px] sm:text-[11.5px] leading-none translate-y-[1px]"
                    >
                      {toPersianDigits(datedDeadline)}
                    </span>
                  </div>
                )}

                {headlineDeadline && (
                  <div
                    ref={headlineRef}
                    className="shrink-0 max-w-[92px] h-[16px] px-1.5 flex items-center justify-center border overflow-hidden"
                    style={deadlineStyle}
                    title={toPersianDigits(headlineDeadline)}
                  >
                    <span
                      dir="rtl"
                      className="block truncate font-rooznameh font-bold text-[11px] sm:text-[11.5px] leading-none translate-y-[1px]"
                    >
                      {toPersianDigits(headlineDeadline)}
                    </span>
                  </div>
                )}

                {subtitle && (
                  <div
                    ref={subtitleBoxRef}
                    className="min-w-0 w-fit max-w-full h-[16px] px-1.5 flex items-center border overflow-hidden"
                    style={neutralBadgeStyle}
                    title={toPersianDigits(subtitle)}
                  >
                    <span
                      dir="rtl"
                      className="block w-full truncate font-rooznameh font-bold text-[11px] sm:text-[11.5px] leading-none translate-y-[1px]"
                    >
                      {toPersianDigits(subtitle)}
                    </span>
                  </div>
                )}

                {row1Tags.map((tag, idx) => (
                  <div
                    key={`r1-${tag}-${idx}`}
                    className="shrink-0 max-w-[120px] h-[16px] px-1.5 flex items-center justify-center border overflow-hidden"
                    style={neutralBadgeStyle}
                    title={toPersianDigits(tag)}
                  >
                    <span
                      dir="rtl"
                      className="block truncate font-rooznameh font-bold text-[10.5px] sm:text-[11px] leading-none translate-y-[1px]"
                    >
                      #{toPersianDigits(tag)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* ردیف دوم: برچسب‌های باقیمانده با رنگ طوسی کم‌رنگ */}
            {row2Tags.length > 0 && (
              <div dir="ltr" className="w-full min-w-0 flex flex-wrap items-center gap-[4px]">
                {row2Tags.map((tag, idx) => {
                  const globalIdx = row1TagCount + idx;
                  return (
                    <div
                      key={`r2-${tag}-${globalIdx}`}
                      ref={(el) => {
                        row2TagRefs.current[globalIdx] = el;
                      }}
                      className="shrink-0 max-w-[140px] h-[16px] px-1.5 flex items-center justify-center border overflow-hidden"
                      style={neutralBadgeStyle}
                      title={toPersianDigits(tag)}
                    >
                      <span
                        dir="rtl"
                        className="block truncate font-rooznameh font-bold text-[10.5px] sm:text-[11px] leading-none translate-y-[1px]"
                      >
                        #{toPersianDigits(tag)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* خط کشویی گرادیانی میزان پیشرفت هدف زیر ردیف‌های مستطیلی */}
        <div
          className={`w-full pr-[10.5px] sm:pr-[12.5px] pl-[8.5px] mt-[2px] ${
            selectionMode ? 'pr-[36.5px] sm:pr-[40.5px]' : ''
          }`}
        >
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
