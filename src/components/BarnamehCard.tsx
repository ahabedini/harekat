import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Amal, Barname, Vazife, Zarorat, Ahammiat } from '../types';
import { BeytShape } from './BeytShape';
import { toPersianDigits, formatDurationPersian, getTimelineItemHeight } from '../utils/persianDate';
import { getArsehColor } from '../utils/arsehTheme';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { ZaroratPngIcon } from './ZaroratPngIcon';
import { StatusKatibehBox } from './StatusKatibehBox';
import { Check, X, AlertCircle } from 'lucide-react';

// مشخصات یک کار بدون زمان زیرمجموعه برنامه زمان‌دار
export interface SubAmalItem {
  amal: Amal;
  vazife: Vazife;
}

// مشخصات ورودی کارت برنامه زمان‌دار در جدول روزانه
interface BarnamehCardProps {
  barname: Barname;
  vazife: Vazife;
  replacementVazife?: Vazife;
  subAmalItems?: SubAmalItem[];
  highlightedSearchKey?: string | null;
  index?: number;
  isFirst?: boolean;
  isLast?: boolean;
  onTap: () => void;
  onToggleDone: () => void;
  onToggleClose: () => void;
  onEditStatusNote?: () => void;
  onToggleSubAmal?: (amalId: string) => void;
  onTapSubAmal?: (amal: Amal, vazife: Vazife) => void;
  onEditSubAmalStatusNote?: (amal: Amal, vazife: Vazife) => void;
  isDarkMode?: boolean;
  selectionMode?: boolean;
  isSelected?: boolean;
  onLongPress?: () => void;
  onToggleSelect?: () => void;
}

// پالت رنگی کمکی نوارهای برنامه
export const BAR_PALETTE = [
  { barColor: '#d8c8df', iconBoxBg: 'rgba(255, 255, 255, 0.7)', iconColor: '#222b82' },
  { barColor: '#d7dcab', iconBoxBg: 'rgba(255, 255, 255, 0.7)', iconColor: '#2e3a13' },
  { barColor: '#e5c4cd', iconBoxBg: 'rgba(255, 255, 255, 0.7)', iconColor: '#542635' },
  { barColor: '#e5d7a8', iconBoxBg: 'rgba(255, 255, 255, 0.7)', iconColor: '#4c3f15' },
  { barColor: '#c7dee5', iconBoxBg: 'rgba(255, 255, 255, 0.7)', iconColor: '#1e3d4a' },
];

const BarnamehCardComponent: React.FC<BarnamehCardProps> = ({
  barname,
  vazife,
  replacementVazife,
  subAmalItems = [],
  highlightedSearchKey = null,
  isFirst = false,
  isLast = false,
  onTap,
  onToggleDone,
  onToggleClose,
  onEditStatusNote,
  onToggleSubAmal,
  onTapSubAmal,
  onEditSubAmalStatusNote,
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
  const originalRowRef = useRef<HTMLDivElement | null>(null);
  const subAmalRowRef = useRef<HTMLDivElement | null>(null);
  const replacementRowRef = useRef<HTMLDivElement | null>(null);
  const [measuredHeights, setMeasuredHeights] = useState<{ orig: number; subs: number; repl: number }>({
    orig: 90,
    subs: 0,
    repl: 64,
  });

  // توقف تایمر لمس طولانی
  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    pointerStartRef.current = null;
  };

  // پاک‌سازی تایمر در زمان حذف کامپوننت
  useEffect(() => () => clearLongPress(), []);

  const hasReplacement = Boolean(barname.radShode && replacementVazife);
  const hasSubAmals = subAmalItems.length > 0;
  const subAmalSignature = subAmalItems
    .map(
      (item) =>
        `${item.amal.shenaseAmal}:${item.vazife.onvan}:${item.amal.tozihat || ''}:${
          item.amal.tozihatVazeiyat || ''
        }:${item.amal.anjamShode ? 1 : 0}:${item.amal.radShode ? 1 : 0}`
    )
    .join('|');

  // اندازه‌گیری مستقل ارتفاع محتوای کار اصلی، کارهای زیرمجموعه و کار جایگزین
  useLayoutEffect(() => {
    if (!hasReplacement) return;
    const origEl = originalRowRef.current;
    const replEl = replacementRowRef.current;
    const subsEl = subAmalRowRef.current;
    if (!origEl || !replEl) return;

    const updateHeights = () => {
      const orig = origEl.offsetHeight;
      const repl = replEl.offsetHeight;
      const subs = subsEl ? subsEl.offsetHeight : 0;
      if (orig > 0 && repl > 0) {
        setMeasuredHeights((prev) =>
          prev.orig === orig && prev.subs === subs && prev.repl === repl
            ? prev
            : { orig, subs, repl }
        );
      }
    };

    updateHeights();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateHeights);
    observer.observe(origEl);
    observer.observe(replEl);
    if (subsEl) observer.observe(subsEl);
    return () => observer.disconnect();
  }, [
    hasReplacement,
    hasSubAmals,
    subAmalSignature,
    vazife.onvan,
    vazife.tozihat,
    vazife.ahammiat,
    vazife.zarorat,
    barname.zamanSarfShode,
    replacementVazife?.onvan,
    replacementVazife?.tozihat,
    replacementVazife?.ahammiat,
    replacementVazife?.zarorat,
  ]);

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
        // در دستگاه‌های بدون پشتیبانی لرزش نادیده گرفته می‌شود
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
    onTap();
  };

  const duration = barname.mizanZamanEjra || 30;
  const barHeight = getTimelineItemHeight(duration);
  const baseSpineLength = Math.round(barHeight * 1.06);
  const MIN_REPLACEMENT_GAP = 14;
  // کتیبه کوچک ۳۵×۳۵ کار جایگزین با دندانه‌های ۷×۷ برابر
  const REPLACEMENT_KATIBEH_HEIGHT = 35;
  const REPLACEMENT_KATIBEH_HALF = REPLACEMENT_KATIBEH_HEIGHT / 2;
  const originalZoneHeight = hasReplacement
    ? Math.max(baseSpineLength, measuredHeights.orig)
    : baseSpineLength;
  const origBottomY = hasReplacement
    ? Math.round((originalZoneHeight + measuredHeights.orig) / 2)
    : baseSpineLength;
  const subAmalsTopInSpine = origBottomY + 8;
  const contentBottomBeforeReplacement =
    hasReplacement && hasSubAmals
      ? subAmalsTopInSpine + measuredHeights.subs
      : origBottomY;
  // میانه ارتفاع کار جایگزین هم‌تراز با میانه کتیبه کوچک انتهایی (L - 17.5) است
  const requiredSpineLength =
    contentBottomBeforeReplacement +
    MIN_REPLACEMENT_GAP +
    Math.max(measuredHeights.repl / 2 + REPLACEMENT_KATIBEH_HALF, REPLACEMENT_KATIBEH_HEIGHT);
  const effectiveSpineLength = hasReplacement
    ? Math.max(baseSpineLength, Math.ceil(requiredSpineLength))
    : baseSpineLength;
  const replacementTopInSpine = Math.round(
    effectiveSpineLength - REPLACEMENT_KATIBEH_HALF - measuredHeights.repl / 2
  );
  const replacementBottomOverflow = hasReplacement
    ? Math.max(0, Math.ceil((measuredHeights.repl - REPLACEMENT_KATIBEH_HEIGHT) / 2))
    : 0;
  const upperSpineMidHeight = Math.max(24, effectiveSpineLength - REPLACEMENT_KATIBEH_HEIGHT);

  const domainColor = getArsehColor(vazife.arsehKar, isDarkMode);
  const replacementColor = replacementVazife
    ? getArsehColor(replacementVazife.arsehKar, isDarkMode)
    : domainColor;

  const renderNamayeIcon = (customColor = '#ffffff') => (
    <span style={{ color: customColor }}>
      {renderNamayeKarIcon(vazife.namayeKar, vazife.arsehKar, 'w-5 h-5')}
    </span>
  );

  const renderZaroratBadge = (item: Vazife = vazife) => {
    if (item.zarorat === undefined) return null;
    if (item.zarorat === Zarorat.Zarori) {
      return (
        <span
          title="ضروری"
          className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-[#222b82] flex items-center justify-center border border-[#222b82] shadow-2xs shrink-0"
        >
          <ZaroratPngIcon zarorat={Zarorat.Zarori} tint="white" className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" />
        </span>
      );
    }
    if (item.zarorat === Zarorat.KamZarorat) {
      return (
        <span
          title="کم ضرورت"
          className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-white/95 flex items-center justify-center border border-[#222b82]/40 shadow-2xs shrink-0"
        >
          <ZaroratPngIcon zarorat={Zarorat.KamZarorat} tint="navy" className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" />
        </span>
      );
    }
    return (
      <span
        title="غیرضروری"
        className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-white/85 flex items-center justify-center border border-[#222b82]/30 shadow-2xs shrink-0"
      >
        <ZaroratPngIcon zarorat={Zarorat.GheyrZarori} tint="navy" className="w-2.5 h-2.5 sm:w-[11px] sm:h-[11px]" />
      </span>
    );
  };

  const renderAhammiatBadge = (item: Vazife = vazife) => {
    if (item.ahammiat === undefined) return null;
    if (item.ahammiat === Ahammiat.PorAhammiat) {
      return (
        <span
          title="با اهمیت"
          className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-white/95 text-[#8a2e56] flex items-center justify-center border border-[#8a2e56]/45 shadow-2xs shrink-0"
        >
          <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2.5]" />
        </span>
      );
    }
    if (item.ahammiat === Ahammiat.KamAhammiat) {
      return (
        <span
          title="کم اهمیت"
          className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-white/90 text-amber-600 flex items-center justify-center border border-amber-400 shadow-2xs shrink-0"
        >
          <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2.2]" />
        </span>
      );
    }
    return (
      <span
        title="بی اهمیت"
        className="w-4 h-4 sm:w-[17px] sm:h-[17px] rounded-full bg-white/85 text-slate-400 flex items-center justify-center border border-slate-300 shadow-2xs shrink-0"
      >
        <AlertCircle className="w-2 h-2 sm:w-[9px] sm:h-[9px] stroke-[2]" />
      </span>
    );
  };

  const hasStatusNote = Boolean(
    barname.tozihatVazeiyat && barname.tozihatVazeiyat.trim().length > 0
  );

  // دکمه‌های تیک و ضربدر با رنگ نزدیک‌تر به تم نیلی/زیلو
  const renderActionButtons = () => (
    <div
      className="shrink-0 flex items-center pl-2 sm:pl-3"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        className={`flex items-center rounded-none overflow-hidden border shadow-2xs ${
          isDarkMode ? 'border-[#3b49a2]/80 bg-[#1a2254]' : 'border-slate-300/80 bg-white/80'
        }`}
      >
        <button
          onClick={selectionMode ? onToggleSelect : onToggleClose}
          className={`w-7 h-7 sm:w-7.5 sm:h-7.5 flex items-center justify-center transition-all cursor-pointer rounded-none ${
            barname.radShode
              ? isDarkMode
                ? 'bg-[#9e3764] text-white shadow-xs'
                : 'bg-[#8a2e56] text-white shadow-xs'
              : isDarkMode
              ? 'text-slate-400 hover:text-[#e386ad] hover:bg-[#9e3764]/25'
              : 'text-slate-400 hover:text-[#8a2e56] hover:bg-[#8a2e56]/10'
          }`}
          title="انصراف / انجام نشد"
        >
          <X className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>

        <div className={`w-[1px] h-5 shrink-0 ${isDarkMode ? 'bg-[#3b49a2]' : 'bg-slate-300'}`} aria-hidden="true" />

        <button
          onClick={selectionMode ? onToggleSelect : onToggleDone}
          className={`w-7 h-7 sm:w-7.5 sm:h-7.5 flex items-center justify-center transition-all cursor-pointer rounded-none ${
            barname.anjamShode
              ? isDarkMode
                ? 'bg-[#247e82] text-white shadow-xs'
                : 'bg-[#1d6f72] text-white shadow-xs'
              : isDarkMode
              ? 'text-slate-400 hover:text-[#63cdd1] hover:bg-[#247e82]/25'
              : 'text-slate-400 hover:text-[#1d6f72] hover:bg-[#1d6f72]/10'
          }`}
          title="ثبت انجام کار"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
        </button>
      </div>
    </div>
  );

  // بلوک جزئیات کار اصلی (۶ پیکسل فاصله به سمت چپ تا به کتیبه نچسبد)
  const renderOriginalTaskInfo = () => (
    <div className="flex-1 pr-[6px] pl-2 flex flex-col justify-center min-w-0">
      <span
        className="text-[14.5px] sm:text-[15.5px] font-bold font-rooznameh leading-none mb-0"
        style={{ color: isDarkMode ? '#b5c5ff' : domainColor }}
      >
        {toPersianDigits(barname.saatAnjam)} تا {toPersianDigits(barname.saatPayan)} ({formatDurationPersian(duration)})
      </span>

      <h3
        className={`text-[25px] sm:text-[28px] font-bold tracking-tight mt-0 truncate leading-tight font-rooznameh ${
          barname.anjamShode || barname.radShode ? 'line-through opacity-60' : ''
        }`}
        style={{ color: isDarkMode ? '#ffffff' : domainColor }}
      >
        {toPersianDigits(vazife.onvan)}
      </h3>

      <p
        className="text-[14.5px] sm:text-[15.5px] truncate mt-0 leading-tight font-rooznameh font-medium"
        style={{
          color: isDarkMode ? 'rgba(202, 214, 255, 0.72)' : domainColor,
          opacity: isDarkMode ? 1 : 0.68,
        }}
      >
        {toPersianDigits(vazife.tozihat || 'بدون توضیحات')}
      </p>

      <div className="flex items-center mt-1">
        {(vazife.ahammiat !== undefined || vazife.zarorat !== undefined) && (
          <div className="relative flex items-center shrink-0">
            {vazife.ahammiat !== undefined && (
              <div className="relative z-10">{renderAhammiatBadge(vazife)}</div>
            )}
            {vazife.zarorat !== undefined && (
              <div className={`${vazife.ahammiat !== undefined ? '-mr-1 sm:-mr-1.25' : ''} relative z-0`}>
                {renderZaroratBadge(vazife)}
              </div>
            )}
          </div>
        )}

        {barname.zamanSarfShode && barname.zamanSarfShode > 0 && (
          <span
            className={`text-xs px-1.5 py-0.5 rounded-none font-bold mr-1.5 font-rooznameh ${
              isDarkMode ? 'bg-[#247e82]/30 text-[#9ae8eb]' : 'bg-[#1d6f72]/15 text-[#1d6f72]'
            }`}
          >
            ثبت: {toPersianDigits(barname.zamanSarfShode)} دقیقه
          </span>
        )}
      </div>
    </div>
  );

  // رندر یک کار بدون زمانِ زیرمجموعه کار زمان‌دار (فقط کتیبه کشیده پله‌ای بدون کتیبه کوچک آیکون + محاسبه اختیاری)
  const renderSubAmalItem = ({ amal: subAmal, vazife: subVazife }: SubAmalItem) => {
    const subColor = getArsehColor(subVazife.arsehKar, isDarkMode);
    const subKey = `amal-${subAmal.shenaseAmal}`;
    const isSubHighlighted = highlightedSearchKey === subKey;
    const subNote = subAmal.tozihatVazeiyat?.trim();

    return (
      <div
        key={subAmal.shenaseAmal}
        data-katibeh-key={subKey}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          if (selectionMode) {
            onToggleSelect?.();
            return;
          }
          onTapSubAmal?.(subAmal, subVazife);
        }}
        className={`w-full cursor-pointer transition-all ${
          isSubHighlighted
            ? isDarkMode
              ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
              : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
            : ''
        }`}
      >
        <div className="w-full pr-[4px]">
          <div
            className="w-full h-[42px] beyt-shape-horizontal pr-5 pl-3.5 sm:pr-5.5 sm:pl-4 flex items-center justify-between gap-2 transition-all shadow-xs hover:brightness-110"
            style={{ backgroundColor: subColor }}
          >
          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
            <h4
              className={`font-rooznameh text-[17.5px] sm:text-[18.5px] font-bold text-white truncate leading-tight translate-y-[2.5px] ${
                subAmal.anjamShode || subAmal.radShode ? 'line-through opacity-55' : ''
              }`}
            >
              {toPersianDigits(subVazife.onvan)}
            </h4>
            {(subAmal.tozihat || subVazife.tozihat) && (
              <p className="font-rooznameh text-[13.5px] sm:text-[14.5px] text-white/68 truncate -translate-y-[1px] leading-snug">
                {toPersianDigits(subAmal.tozihat || subVazife.tozihat)}
              </p>
            )}
          </div>

          <div
            className="shrink-0 flex items-center gap-1.5 mr-0.5 ml-1 sm:ml-1.5 translate-x-[5px]"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => e.stopPropagation()}
          >
            {(subVazife.ahammiat !== undefined || subVazife.zarorat !== undefined) && (
              <div className="relative flex items-center shrink-0">
                {subVazife.ahammiat !== undefined && (
                  <div className="relative z-10">{renderAhammiatBadge(subVazife)}</div>
                )}
                {subVazife.zarorat !== undefined && (
                  <div
                    className={`${
                      subVazife.ahammiat !== undefined ? '-mr-1 sm:-mr-1.25' : ''
                    } relative z-0`}
                  >
                    {renderZaroratBadge(subVazife)}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (selectionMode) {
                  onToggleSelect?.();
                } else {
                  onToggleSubAmal?.(subAmal.shenaseAmal);
                }
              }}
              className={`w-[20px] h-[20px] sm:w-[21px] sm:h-[21px] rounded-none border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                subAmal.anjamShode
                  ? isDarkMode
                    ? 'bg-[#247e82] border-white/80 text-white shadow-xs'
                    : 'bg-[#1d6f72] border-white/80 text-white shadow-xs'
                  : subAmal.radShode
                  ? isDarkMode
                    ? 'bg-[#9e3764] border-white/80 text-white shadow-xs'
                    : 'bg-[#8a2e56] border-white/80 text-white shadow-xs'
                  : 'bg-transparent border-white/90 text-white hover:bg-white/10'
              }`}
              title={
                subAmal.anjamShode
                  ? 'انجام شد (برای علامت انجام‌نشده دوباره بزنید)'
                  : subAmal.radShode
                  ? 'انجام نشد (برای پاک کردن وضعیت بزنید)'
                  : 'ثبت وضعیت انجام کار'
              }
            >
              {subAmal.radShode ? (
                <X className="w-3 h-3 stroke-[2.6] text-white" />
              ) : (
                <Check
                  className={`w-3 h-3 ${
                    subAmal.anjamShode
                      ? 'opacity-100 text-white stroke-[2.6]'
                      : 'opacity-45 text-white stroke-[2]'
                  }`}
                />
              )}
            </button>
          </div>
          </div>
        </div>

        {subNote && subNote.length > 0 && (
          <div className="w-full -mt-[14px] pt-0.5 relative z-10">
            <StatusKatibehBox
              step={8.4}
              strokeColor={subColor}
              strokeWidth={1.9}
              fitContent
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                if (selectionMode) {
                  onToggleSelect?.();
                  return;
                }
                onEditSubAmalStatusNote?.(subAmal, subVazife);
              }}
              className="cursor-pointer transition-all hover:opacity-85"
              contentClassName="pr-[8px] pl-[15.5px] pt-[1px] pb-[1px]"
              title="ویرایش توضیحات وضعیت"
            >
              <div
                className="text-[11.5px] sm:text-[12px] font-bold leading-[12.5px] font-rooznameh opacity-80 translate-y-[2px]"
                style={{ color: isDarkMode ? '#c5d2ff' : subColor }}
              >
                توضیحات وضعیت «محاسبه»:
              </div>
              <p
                className="text-[13.5px] sm:text-[14px] font-bold leading-[15.5px] mt-0 mr-[7.5px] translate-y-[1px] truncate font-rooznameh"
                style={{ color: isDarkMode ? '#ffffff' : subColor }}
              >
                {toPersianDigits(subNote)}
              </p>
            </StatusKatibehBox>
          </div>
        )}
      </div>
    );
  };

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
      className={`w-full py-1 cursor-pointer select-none transition-all pr-0 sm:pr-[4px] ${
        isLast ? 'flex-1 flex flex-col justify-start' : ''
      } ${
        barname.radShode || barname.anjamShode
          ? 'opacity-90'
          : isDarkMode
          ? 'hover:bg-white/[0.03]'
          : 'hover:bg-black/[0.02]'
      }`}
      dir="rtl"
    >
      {/* ردیف اصلی کارت: در صورت داشتن کار جایگزین، کار اصلی بالا و کار جایگزین در انتهای کتیبه عمودی پایین قرار می‌گیرد */}
      <div
        className={`flex ${hasReplacement ? 'items-stretch' : 'items-center'} w-full ${
          isLast && !hasStatusNote ? 'flex-1' : ''
        }`}
      >
        {/* چک‌باکس انتخاب چندگانه در سمت راست */}
        {selectionMode && (
          <div className={`shrink-0 ml-1.5 flex ${hasReplacement ? 'items-start pt-5' : 'items-center'}`}>
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect?.();
              }}
              className={`w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] rounded-none border-2 flex items-center justify-center cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#1f2275] border-[#1f2275] text-white dark:bg-[#4456b8] dark:border-[#7c92ff]'
                  : isDarkMode
                  ? 'bg-[#0b0e24] border-[#6782ff]/70'
                  : 'bg-white border-[#1f2275]/55'
              }`}
              aria-label="انتخاب برنامه"
            >
              {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
            </button>
          </div>
        )}

        {/* ۱. ستون ساعت شروع و پایان در سمت راست (هم‌تراز با کار اصلی) */}
        <div
          className={`shrink-0 w-11 sm:w-12 flex justify-center pl-0.5 sm:pl-1 ${
            hasReplacement ? (isFirst ? 'items-start pt-[8px]' : 'items-start pt-[6px]') : 'items-center'
          }`}
        >
          <div
            className="flex flex-col items-center justify-center text-center"
            style={hasReplacement ? { height: `${originalZoneHeight}px` } : undefined}
          >
            <span
              className={`text-[22px] sm:text-[24px] font-bold leading-tight font-rooznameh ${
                isDarkMode ? 'text-[#e2e8ff]' : 'text-[#1c223a]'
              }`}
            >
              {toPersianDigits(barname.saatAnjam)}
            </span>
            <span
              className={`text-[14px] sm:text-[15px] font-medium leading-tight font-rooznameh ${
                isDarkMode ? 'text-[#9fb0e8]' : 'text-[#222b82]/65'
              }`}
            >
              {toPersianDigits(barname.saatPayan)}
            </span>
          </div>
        </div>

        {/* ۲. کتیبه عمودی پله‌ای (+ کتیبه کوچک هم‌اندازه کار جایگزین دقیقاً روی دندانه‌های پایینی) */}
        <div
          className={`shrink-0 w-[40px] flex flex-col items-center mr-[1px] ml-[1px] self-stretch ${
            hasReplacement ? 'justify-start' : 'justify-center'
          }`}
        >
          <div
            className={`w-[2.5px] shrink-0 ${
              hasReplacement
                ? isFirst
                  ? 'h-[8px]'
                  : 'h-[6px]'
                : isFirst
                ? 'flex-1 min-h-[8px]'
                : 'h-[6px]'
            }`}
            style={{ backgroundColor: domainColor }}
          />

          <div className="relative flex items-center justify-center shrink-0">
            <BeytShape
              length={effectiveSpineLength}
              step={7}
              direction="vertical"
              color={domainColor}
            />

            {hasReplacement && replacementVazife ? (
              <>
                {/* آیکون کار قبلی دقیقاً در میانه حد فاصله بالای کتیبه عمودی و بالای کتیبه کوچک */}
                <div
                  className="absolute top-0 inset-x-0 flex items-center justify-center pointer-events-none text-white"
                  style={{ height: `${upperSpineMidHeight}px` }}
                >
                  {renderNamayeIcon('#ffffff')}
                </div>

                {/* کتیبه کوچک ۳۵×۳۵ کار جایگزین با دندانه‌های ۷×۷ کاملاً برابر و هم‌تراز با انتهای کتیبه عمودی */}
                <div className="absolute bottom-0 inset-x-0 flex justify-center pointer-events-none">
                  <div className="relative w-[35px] h-[35px] flex items-center justify-center">
                    <svg
                      width={35}
                      height={35}
                      viewBox="0 0 35 35"
                      className="absolute inset-0 overflow-visible"
                      shapeRendering="crispEdges"
                      aria-hidden="true"
                    >
                      <path
                        d="M 0 14 V 21 H 7 V 28 H 14 V 35 H 21 V 28 H 28 V 21 H 35 V 14 H 28 V 7 H 21 V 0 H 14 V 7 H 7 V 14 Z"
                        fill={replacementColor}
                      />
                    </svg>
                    <span className="relative z-10 text-white flex items-center justify-center scale-95">
                      {renderNamayeKarIcon(
                        replacementVazife.namayeKar,
                        replacementVazife.arsehKar,
                        'w-4 h-4 text-white stroke-[2.2]'
                      )}
                    </span>
                  </div>
                </div>
              </>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-white">
                {renderNamayeIcon('#ffffff')}
              </div>
            )}
          </div>

          <div
            className={`w-[2.5px] ${
              hasReplacement || (!hasSubAmals && isLast && !hasStatusNote) ? 'flex-1 min-h-[8px]' : 'h-[6px] shrink-0'
            }`}
            style={{ backgroundColor: hasReplacement ? replacementColor : domainColor }}
          />
        </div>

        {/* ۳ و ۴. ستون جزئیات کار و دکمه‌ها */}
        {hasReplacement && replacementVazife ? (
          <div className="flex-1 min-w-0">
            <div
              className={`relative w-full ${isFirst ? 'mt-[8px]' : 'mt-[6px]'}`}
              style={{
                height: `${effectiveSpineLength}px`,
                marginBottom: `${Math.max(6, replacementBottomOverflow + 6)}px`,
              }}
            >
              {/* ۱. ردیف بالایی در ارتفاع ثابت خود (جای محتوای اصلی اصلاً جابه‌جا نمی‌شود) */}
              <div
                className="w-full flex items-center"
                style={{ height: `${originalZoneHeight}px` }}
              >
                <div ref={originalRowRef} className="flex items-center w-full">
                  {renderOriginalTaskInfo()}
                  {renderActionButtons()}
                </div>
              </div>

              {/* ۲. کارهای بدون زمانِ زیرمجموعه کار زمان‌دار (بین محتوای اصلی و کار جایگزین) */}
              {hasSubAmals && (
                <div
                  ref={subAmalRowRef}
                  className="absolute inset-x-0 pr-[2px] pl-2 sm:pl-3 space-y-[5px]"
                  style={{ top: `${subAmalsTopInSpine}px` }}
                >
                  {subAmalItems.map(renderSubAmalItem)}
                </div>
              )}

              {/* ۳. ردیف پایینی: میانه محتوای کار جایگزین دقیقاً هم‌راستا با میانه کتیبه کوچک انتهایی */}
              <div
                ref={replacementRowRef}
                className="absolute inset-x-0 pr-[6px] pl-2 sm:pl-3 flex flex-col justify-center min-w-0 min-h-[35px]"
                style={{ top: `${replacementTopInSpine}px` }}
              >
              <span
                className="text-[12.5px] sm:text-[13px] font-bold font-rooznameh leading-none mb-0.5 opacity-85"
                style={{ color: isDarkMode ? '#b5c5ff' : replacementColor }}
              >
                کار جایگزین:
              </span>
              <h4
                className="text-[21px] sm:text-[23px] font-bold tracking-tight mt-0 truncate leading-tight font-rooznameh"
                style={{ color: isDarkMode ? '#ffffff' : replacementColor }}
              >
                {toPersianDigits(replacementVazife.onvan)}
              </h4>
              {replacementVazife.tozihat && (
                <p
                  className="text-[13.5px] sm:text-[14.5px] truncate mt-0 leading-tight font-rooznameh font-medium"
                  style={{
                    color: isDarkMode ? 'rgba(202, 214, 255, 0.72)' : replacementColor,
                    opacity: isDarkMode ? 1 : 0.68,
                  }}
                >
                  {toPersianDigits(replacementVazife.tozihat)}
                </p>
              )}
              {(replacementVazife.ahammiat !== undefined || replacementVazife.zarorat !== undefined) && (
                <div className="flex items-center mt-0.5">
                  <div className="relative flex items-center shrink-0">
                    {replacementVazife.ahammiat !== undefined && (
                      <div className="relative z-10">{renderAhammiatBadge(replacementVazife)}</div>
                    )}
                    {replacementVazife.zarorat !== undefined && (
                      <div
                        className={`${
                          replacementVazife.ahammiat !== undefined ? '-mr-1 sm:-mr-1.25' : ''
                        } relative z-0`}
                      >
                        {renderZaroratBadge(replacementVazife)}
                      </div>
                    )}
                  </div>
                </div>
              )}
              </div>
            </div>
          </div>
        ) : (
          <>
            {renderOriginalTaskInfo()}
            {renderActionButtons()}
          </>
        )}
      </div>

      {/* ردیف کارهای زیرمجموعه کار زمان‌دار (در حالت بدون جایگزین، مستقیم زیر محتوای کار اصلی و بالای کادر محاسبه) */}
      {!hasReplacement && hasSubAmals && (
        <div className={`flex items-stretch w-full ${isLast && !hasStatusNote ? 'flex-1' : ''}`}>
          {selectionMode && (
            <div className="shrink-0 w-[18px] sm:w-[20px] ml-1.5" aria-hidden="true" />
          )}
          <div className="shrink-0 w-11 sm:w-12 pl-0.5 sm:pl-1" aria-hidden="true" />
          <div className="shrink-0 w-[40px] flex flex-col items-center mr-[1px] ml-[1px]" aria-hidden="true">
            <div
              className="w-[2.5px] flex-1 min-h-[8px]"
              style={{ backgroundColor: domainColor }}
            />
          </div>

          <div className="flex-1 min-w-0 pr-[2px] pl-2 sm:pl-3 pt-1 pb-1.5 space-y-[5px]">
            {subAmalItems.map(renderSubAmalItem)}
          </div>
        </div>
      )}

      {/* ۴. ردیف پایانی: کتیبه توضیحات وضعیت «محاسبه» زیر کارهای زیرمجموعه / کار جایگزین */}
      {hasStatusNote && (
        <div className={`flex items-stretch w-full ${isLast ? 'flex-1' : ''}`}>
          {selectionMode && (
            <div className="shrink-0 w-[18px] sm:w-[20px] ml-1.5" aria-hidden="true" />
          )}
          <div className="shrink-0 w-11 sm:w-12 pl-0.5 sm:pl-1" aria-hidden="true" />
          <div className="shrink-0 w-[40px] flex flex-col items-center mr-[1px] ml-[9px]" aria-hidden="true">
            <div
              className="w-[2.5px] flex-1 min-h-[8px]"
              style={{ backgroundColor: hasReplacement ? replacementColor : domainColor }}
            />
          </div>

          <div
            className={`flex-1 min-w-0 pr-0 -mr-[3.5px] pl-2 sm:pl-3 ${
              hasReplacement || hasSubAmals ? 'mt-[2px]' : '-mt-[14px]'
            } pt-0.5 pb-1 self-start relative z-10`}
          >
            <StatusKatibehBox
              step={8.4}
              strokeColor={hasReplacement ? replacementColor : domainColor}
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
                style={{
                  color: isDarkMode
                    ? '#c5d2ff'
                    : hasReplacement
                    ? replacementColor
                    : domainColor,
                }}
              >
                توضیحات وضعیت «محاسبه»:
              </div>
              <p
                className="text-[13.5px] sm:text-[14px] font-bold leading-[15.5px] mt-0 mr-[7.5px] translate-y-[1px] truncate font-rooznameh"
                style={{
                  color: isDarkMode ? '#ffffff' : hasReplacement ? replacementColor : domainColor,
                }}
              >
                {toPersianDigits(barname.tozihatVazeiyat!.trim())}
              </p>
            </StatusKatibehBox>
          </div>
        </div>
      )}
    </div>
  );
};

// بهینه‌سازی رندر کارت برنامه با React.memo
export const BarnamehCard = React.memo(BarnamehCardComponent);
export default BarnamehCard;
