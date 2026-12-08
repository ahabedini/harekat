import React, { useEffect, useRef } from 'react';
import { Amal, Vazife, Zarorat, Ahammiat } from '../types';
import { toPersianDigits } from '../utils/persianDate';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { getArsehColor } from '../utils/arsehTheme';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { ZaroratPngIcon } from './ZaroratPngIcon';
import { StatusKatibehBox } from './StatusKatibehBox';
import { Check, X, AlertCircle } from 'lucide-react';

// مشخصات ورودی کارت عمل بدون زمان در برنامه روزانه
interface AmalCardProps {
  amal: Amal;
  vazife: Vazife;
  onToggleDone: () => void;
  onTapDetails: () => void;
  onEditStatusNote?: () => void;
  isDarkMode?: boolean;
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onToggleSelect?: () => void;
}

const AmalCardComponent: React.FC<AmalCardProps> = ({
  amal,
  vazife,
  onToggleDone,
  onTapDetails,
  onEditStatusNote,
  isDarkMode = false,
  selectionMode = false,
  isSelected = false,
  onLongPress,
  onToggleSelect,
}) => {
  // مراجع مدیریت لمس طولانی برای ورود به حالت انتخاب چندگانه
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

  // پاک‌سازی تایمر در زمان خروج کامپوننت
  useEffect(() => () => clearLongPress(), []);

  // شروع پایش لمس طولانی با تاخیر ۴۷۵ میلی‌ثانیه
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
        // خطای دستگاه‌های بدون پشتیبانی ویبره نادیده گرفته می‌شود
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
    onTapDetails();
  };

  const renderNamayeIcon = () =>
    renderNamayeKarIcon(vazife.namayeKar, vazife.arsehKar, 'w-[18px] h-[18px] text-white stroke-[2.2]');

  const renderZaroratBadge = () => {
    if (vazife.zarorat === undefined) return null;
    if (vazife.zarorat === Zarorat.Zarori) {
      return (
        <span
          title="ضروری"
          className={`w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full flex items-center justify-center shadow-2xs shrink-0 ${
            isDarkMode ? 'bg-[#3b49a2] border border-[#637cf7]' : 'bg-[#1c2368] border border-[#1c2368]'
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
            isDarkMode ? 'bg-[#351221] text-rose-300 border border-rose-500' : 'bg-white/95 text-rose-600 border border-rose-400'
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
            isDarkMode ? 'bg-[#33230e] text-amber-300 border border-amber-500' : 'bg-white/90 text-amber-600 border border-amber-400'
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
          isDarkMode ? 'bg-[#161c36] text-slate-300 border border-slate-500' : 'bg-white/85 text-slate-400 border border-slate-300'
        }`}
      >
        <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2]" />
      </span>
    );
  };

  const taskColor = getArsehColor(vazife.arsehKar, isDarkMode);

  return (
    <div
      onClick={handleCardClick}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={clearLongPress}
      onPointerCancel={clearLongPress}
      onPointerLeave={clearLongPress}
      onContextMenu={(e) => {
        if (onLongPress) e.preventDefault();
      }}
      className="w-full box-border cursor-pointer select-none py-0.5 px-0.5 transition-all"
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
            aria-label="انتخاب عمل"
          >
            {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
          </button>
        )}

        {/* Right Icon */}
        <div className="shrink-0 mr-0.5 sm:mr-1">
          <PersianCardKatibeh size={42} color={taskColor}>
            {renderNamayeIcon()}
          </PersianCardKatibeh>
        </div>

        {/* Main Elongated Stepped BeytShape Katibeh Card */}
        <div
          className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5 pl-3.5 sm:pr-5.5 sm:pl-4 flex items-center justify-between gap-2 transition-all shadow-xs hover:brightness-110"
          style={{ backgroundColor: taskColor }}
        >
          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
            <h4
              className={`font-rooznameh text-[18px] sm:text-[19.5px] font-bold text-white truncate leading-tight translate-y-[3px] ${
                amal.anjamShode || amal.radShode ? 'line-through opacity-55' : ''
              }`}
            >
              {toPersianDigits(vazife.onvan)}
            </h4>
            {(amal.tozihat || vazife.tozihat) && (
              <p className="font-rooznameh text-[14px] sm:text-[15px] text-white/68 truncate -translate-y-[1px] leading-snug">
                {toPersianDigits(amal.tozihat || vazife.tozihat)}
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

            <button
              onClick={(e) => {
                e.stopPropagation();
                if (selectionMode) {
                  onToggleSelect?.();
                } else {
                  onToggleDone();
                }
              }}
              className={`w-[20px] h-[20px] sm:w-[21px] sm:h-[21px] rounded-none border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                amal.anjamShode
                  ? isDarkMode
                    ? 'bg-[#247e82] border-white/80 text-white shadow-xs'
                    : 'bg-[#1d6f72] border-white/80 text-white shadow-xs'
                  : amal.radShode
                  ? isDarkMode
                    ? 'bg-[#9e3764] border-white/80 text-white shadow-xs'
                    : 'bg-[#8a2e56] border-white/80 text-white shadow-xs'
                  : 'bg-transparent border-white/90 text-white hover:bg-white/10'
              }`}
              title={
                amal.anjamShode
                  ? 'انجام شد (برای علامت انجام‌نشده دوباره بزنید)'
                  : amal.radShode
                  ? 'انجام نشد (برای پاک کردن وضعیت بزنید)'
                  : 'ثبت وضعیت انجام کار'
              }
            >
              {amal.radShode ? (
                <X className="w-3 h-3 stroke-[2.6] text-white" />
              ) : (
                <Check
                  className={`w-3 h-3 ${
                    amal.anjamShode ? 'opacity-100 text-white stroke-[2.6]' : 'opacity-45 text-white stroke-[2]'
                  }`}
                />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* کتیبه توضیحات وضعیت محاسبه زیر کار بدون زمان: راست هم‌تراز ضلع چپ دندانه چپ کتیبه کوچک، بالا هم‌تراز ضلع بالای دندانه پایین کتیبه کوچک، چپ هم‌تراز انتهای کتیبه کار */}
      {amal.tozihatVazeiyat && amal.tozihatVazeiyat.trim().length > 0 && (
        <div className="flex items-start w-full -mt-[8.4px] pl-0 relative z-10">
          {selectionMode && (
            <div className="shrink-0 w-[18px] sm:w-[20px] ml-2" aria-hidden="true" />
          )}
          <div className="shrink-0 mr-0.5 sm:mr-1 w-[42px]" aria-hidden="true" />
          <div className="flex-1 min-w-0 pr-0 pl-0">
            <StatusKatibehBox
              step={8.4}
              strokeColor={taskColor}
              strokeWidth={1.9}
              fitContent
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (selectionMode) {
                  onToggleSelect?.();
                  return;
                }
                onEditStatusNote?.();
              }}
              className="cursor-pointer transition-all hover:opacity-85"
              contentClassName="pr-[8px] pl-[15.5px] pt-[1px] pb-[1px]"
              title="ویرایش توضیحات وضعیت"
            >
              <div
                className="text-[11.5px] sm:text-[12px] font-bold leading-[12.5px] font-rooznameh opacity-80 translate-y-[2px]"
                style={{ color: isDarkMode ? '#c5d2ff' : taskColor }}
              >
                توضیحات وضعیت «محاسبه»:
              </div>
              <p
                className="text-[13.5px] sm:text-[14px] font-bold leading-[15.5px] mt-0 mr-[7.5px] translate-y-[1px] truncate font-rooznameh"
                style={{ color: isDarkMode ? '#ffffff' : taskColor }}
              >
                {toPersianDigits(amal.tozihatVazeiyat.trim())}
              </p>
            </StatusKatibehBox>
          </div>
        </div>
      )}
    </div>
  );
};

// بهینه‌سازی رندر کارت عمل با React.memo
export const AmalCard = React.memo(AmalCardComponent);
export default AmalCard;

