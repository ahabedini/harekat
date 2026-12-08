import React, { useEffect, useRef } from 'react';
import { Vazife, Zarorat, Ahammiat } from '../types';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { ZaroratPngIcon } from './ZaroratPngIcon';
import { Plus, Check, Clock, AlertCircle } from 'lucide-react';
import { toPersianDigits } from '../utils/persianDate';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { getArsehColor } from '../utils/arsehTheme';

// مشخصات ورودی کارت کتیبه‌ای نمایش کار و وظیفه
interface CarpetCardProps {
  vazife: Vazife;
  mode: 'task-library' | 'schedule-untimed';
  isCompleted?: boolean;
  isDarkMode?: boolean;
  onToggleComplete?: () => void;
  onAddToSchedule?: () => void;
  onClickDetails?: () => void;
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onToggleSelect?: () => void;
}

const CarpetCardComponent: React.FC<CarpetCardProps> = ({
  vazife,
  mode,
  isCompleted = false,
  isDarkMode = false,
  onToggleComplete,
  onAddToSchedule,
  onClickDetails,
  selectionMode = false,
  isSelected = false,
  onLongPress,
  onToggleSelect,
}) => {
  // مراجع مدیریت لمس طولانی برای فعال‌سازی انتخاب چندگانه
  const longPressTimerRef = useRef<number | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const suppressNextClickRef = useRef(false);

  // توقف تایمر لمس طولانی
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  // پاک‌سازی تایمر در زمان حذف کامپوننت از صفحه
  useEffect(() => () => clearLongPress(), []);

  // آغاز پایش نگهداشتن انگشت/ماوس برای انتخاب دسته‌جمعی
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
        // در دستگاه‌های فاقد ویبره نادیده گرفته می‌شود
      }
      onLongPress();
    }, 475);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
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
    renderNamayeKarIcon(vazife.namayeKar, vazife.arsehKar, 'w-[18px] h-[18px] text-white stroke-[2.2]');

  const renderZaroratBadge = () => {
    if (vazife.zarorat === undefined) return null;
    if (vazife.zarorat === Zarorat.Zarori) {
      return (
        <span
          title="ضروری"
          className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isDarkMode
              ? 'bg-[#3b49a2] border border-[#637cf7]'
              : 'bg-[#1c2368] border border-[#1c2368]'
          }`}
        >
          <ZaroratPngIcon zarorat={Zarorat.Zarori} tint="white" className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" />
        </span>
      );
    }
    if (vazife.zarorat === Zarorat.KamZarorat) {
      return (
        <span
          title="کم ضرورت"
          className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isDarkMode
              ? 'bg-[#141b3d] border border-[#637cf7]/60'
              : 'bg-white/95 border border-[#1c2368]/40'
          }`}
        >
          <ZaroratPngIcon
            zarorat={Zarorat.KamZarorat}
            tint={isDarkMode ? 'white' : 'navy'}
            className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]"
          />
        </span>
      );
    }
    return (
      <span
        title="غیرضروری"
        className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
          isDarkMode
            ? 'bg-[#0f142e] border border-[#637cf7]/40'
            : 'bg-white/85 border border-[#1c2368]/30'
        }`}
      >
        <ZaroratPngIcon
          zarorat={Zarorat.GheyrZarori}
          tint={isDarkMode ? 'white' : 'navy'}
          className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]"
        />
      </span>
    );
  };

  const renderAhammiatBadge = () => {
    if (vazife.ahammiat === undefined) return null;
    if (vazife.ahammiat === Ahammiat.PorAhammiat) {
      return (
        <span
          title="با اهمیت"
          className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isDarkMode
              ? 'bg-[#351221] text-rose-300 border border-rose-500'
              : 'bg-white/95 text-rose-600 border border-rose-400'
          }`}
        >
          <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2.5]" />
        </span>
      );
    }
    if (vazife.ahammiat === Ahammiat.KamAhammiat) {
      return (
        <span
          title="کم اهمیت"
          className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isDarkMode
              ? 'bg-[#33230e] text-amber-300 border border-amber-500'
              : 'bg-white/90 text-amber-600 border border-amber-400'
          }`}
        >
          <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2.2]" />
        </span>
      );
    }
    return (
      <span
        title="بی اهمیت"
        className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
          isDarkMode
            ? 'bg-[#161c36] text-slate-300 border border-slate-500'
            : 'bg-white/85 text-slate-400 border border-slate-300'
        }`}
      >
        <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2]" />
      </span>
    );
  };

  const taskColor = getArsehColor(vazife.arsehKar, isDarkMode);

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      className={`group relative flex items-center w-full box-border py-0.5 px-0.5 transition-all select-none ${
        isCompleted ? 'opacity-60' : 'hover:-translate-y-0.5'
      }`}
      dir="rtl"
    >
      <div className="flex items-center w-full gap-2">
        {/* Small square checkbox on the RIGHT side in selection mode */}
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
            aria-label="انتخاب کار"
          >
            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
          </button>
        )}

        {/* Right Icon: Authentic Symmetrical Stepped Katibeh */}
        <div className="shrink-0 mr-0.5 sm:mr-1">
          <PersianCardKatibeh size={42} color={taskColor}>
            {renderRightIcon()}
          </PersianCardKatibeh>
        </div>

        {/* Main Elongated Stepped BeytShape Katibeh Card */}
        <div
          onClick={handleCardClick}
          className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-3.5 sm:pr-6 sm:pl-4 flex items-center justify-between gap-2 transition-all cursor-pointer shadow-xs hover:brightness-110"
          style={{ backgroundColor: taskColor }}
        >
          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
            <div className="flex items-center gap-0.5">
              <h3
                className={`font-rooznameh text-[17px] sm:text-[18.5px] font-bold text-white truncate leading-tight translate-y-[3px] ${
                  isCompleted ? 'line-through opacity-50' : ''
                }`}
              >
                {toPersianDigits(vazife.onvan)}
              </h3>
              {vazife.mizanZamanEjra && vazife.mizanZamanEjra > 0 && (
                <span
                  className="inline-flex items-center gap-[2px] text-[11px] sm:text-[11.5px] bg-black/30 text-white border border-white/30 h-[13px] sm:h-[14px] px-[4px] py-0 rounded-none font-rooznameh font-bold shadow-2xs shrink-0 translate-y-[1px] mr-[1px]"
                  title={`مدت تخمینی: ${toPersianDigits(vazife.mizanZamanEjra)} دقیقه`}
                >
                  <Clock className="w-[7px] h-[7px] shrink-0 stroke-[2.2] self-center" />
                  <span className="leading-none pt-[0.5px] translate-y-[2px]">{toPersianDigits(vazife.mizanZamanEjra)}د</span>
                </span>
              )}
            </div>
            {vazife.tozihat && (
              <p className="font-rooznameh text-[13px] sm:text-[14px] text-white/68 truncate -translate-y-[1px] leading-snug">
                {toPersianDigits(vazife.tozihat)}
              </p>
            )}
          </div>

          <div
            className="shrink-0 flex items-center gap-1.5 mr-0.5 ml-1 sm:ml-1.5 translate-x-[5px]"
            onClick={(e) => e.stopPropagation()}
          >
            {(vazife.ahammiat !== undefined || vazife.zarorat !== undefined) && (
              <div className="relative flex items-center shrink-0">
                {vazife.ahammiat !== undefined && (
                  <div className="relative z-10">{renderAhammiatBadge()}</div>
                )}
                {vazife.zarorat !== undefined && (
                  <div className={`${vazife.ahammiat !== undefined ? '-mr-1 sm:-mr-1.25' : ''} relative z-0`}>
                    {renderZaroratBadge()}
                  </div>
                )}
              </div>
            )}

            {mode === 'schedule-untimed' ? (
              <button
                onClick={selectionMode ? onToggleSelect : onToggleComplete}
                className={`w-[20px] h-[20px] sm:w-[21px] sm:h-[21px] rounded-none border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                  isCompleted
                    ? 'bg-[#1d6f72] border-white/80 text-white shadow-xs'
                    : 'bg-transparent border-white/90 text-white hover:bg-white/10'
                }`}
                title={isCompleted ? 'علامت به عنوان انجام‌نشده' : 'علامت به عنوان انجام‌شده'}
              >
                <Check className={`w-3 h-3 stroke-[2] ${isCompleted ? 'opacity-100' : 'opacity-40'}`} />
              </button>
            ) : (
              <button
                onClick={selectionMode ? onToggleSelect : onAddToSchedule}
                className="w-[20px] h-[20px] sm:w-[21px] sm:h-[21px] bg-transparent hover:bg-white/15 text-white border border-white rounded-none flex items-center justify-center transition-all shadow-none active:scale-95 cursor-pointer shrink-0"
                title="افزودن مستقیم به برنامه امروز"
              >
                <Plus className="w-3 h-3 stroke-[2.5]" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// بهینه‌سازی رندر کارت وظیفه با React.memo
export const CarpetCard = React.memo(CarpetCardComponent);
export default CarpetCard;

