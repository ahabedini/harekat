// پنجره انتخاب و مدیریت بازه‌های تاریخی برنامه‌ریزی (شامل الگوهای آماده، تقویم شمسی و سابقه بازه‌ها)
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarRange, Eye, EyeOff, Trash2 } from 'lucide-react';
import {
  CarpetCornerBracket,
  COLOR_DEEP,
  COLOR_DEEP_DARK,
} from './PersianHeader';
import {
  PERSIAN_MONTH_NAMES,
  PERSIAN_WEEKDAYS,
  PlanningDateRange,
  PlanningRangeRecord,
  addDaysToJalaliKey,
  classifyPlanningRange,
  diffJalaliKeysDays,
  formatJalaliKey,
  formatJalaliKeyCompact,
  getJalaliMonthLength,
  getJalaliWeekdayIndex,
  getTodayJalaliKey,
  parseJalaliKey,
  toPersianDigits,
} from '../utils/persianDate';

interface PlanningRangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  savedRanges: PlanningRangeRecord[];
  onApplyRange: (range: PlanningDateRange) => void;
  onToggleRangeVisibility: (rangeId: string) => void;
  onDeleteRange: (rangeId: string) => void;
  onJumpToRange?: (range: PlanningRangeRecord) => void;
  isDarkMode?: boolean;
}

// هشت بازه پیش‌فرض آماده در دو ردیف چهار‌تایی و حداکثر طول مجاز بازه
const LENGTH_PRESETS = [1, 3, 5, 7, 14, 21, 33, 40] as const;
const MAX_RANGE_DAYS = 60;

export const PlanningRangeModal: React.FC<PlanningRangeModalProps> = ({
  isOpen,
  onClose,
  savedRanges,
  onApplyRange,
  onToggleRangeVisibility,
  onDeleteRange,
  onJumpToRange,
  isDarkMode = false,
}) => {
  const todayKey = useMemo(() => getTodayJalaliKey(), []);
  const todayParsed = useMemo(() => parseJalaliKey(todayKey)!, [todayKey]);

  const [draftStart, setDraftStart] = useState<string>(todayKey);
  const [draftEnd, setDraftEnd] = useState<string>(() => addDaysToJalaliKey(todayKey, 6));
  const [activePreset, setActivePreset] = useState<number | null>(7);
  const [pickTarget, setPickTarget] = useState<'start' | 'end'>('start');
  const [viewYear, setViewYear] = useState<number>(todayParsed.jy);
  const [viewMonth, setViewMonth] = useState<number>(todayParsed.jm);

  useEffect(() => {
    if (!isOpen) return;
    // Default draft to current active range (clamped >= today) or today + 7 days
    const currentActive =
      savedRanges.find((r) => classifyPlanningRange(r, todayKey) === 'current') ||
      savedRanges[0] ||
      null;

    const rawStart = currentActive?.startKey || todayKey;
    const baseStart = diffJalaliKeysDays(todayKey, rawStart) < 0 ? todayKey : rawStart;
    const baseLen = currentActive?.lengthDays || 7;
    const rawEnd = currentActive?.endKey || addDaysToJalaliKey(baseStart, baseLen - 1);
    const baseEnd = diffJalaliKeysDays(baseStart, rawEnd) < 0 ? addDaysToJalaliKey(baseStart, 6) : rawEnd;
    const effectiveLen = Math.max(1, diffJalaliKeysDays(baseStart, baseEnd) + 1);

    setDraftStart(baseStart);
    setDraftEnd(baseEnd);
    setActivePreset(
      LENGTH_PRESETS.includes(effectiveLen as (typeof LENGTH_PRESETS)[number]) ? effectiveLen : null
    );
    setPickTarget('start');

    const parsedStart = parseJalaliKey(baseStart) || todayParsed;
    setViewYear(parsedStart.jy);
    setViewMonth(parsedStart.jm);
  }, [isOpen, savedRanges, todayKey, todayParsed]);

  if (!isOpen) return null;

  const btnSolidBg = isDarkMode ? '#3344a6' : '#1f2275';
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const boxClass = isDarkMode
    ? 'bg-[#0b0e24] border-[#4456b8] text-white'
    : 'bg-white border-[#1f2275]/30 text-[#1f2275]';
  const softBgClass = isDarkMode ? 'bg-[#181f4a]' : 'bg-[#dbe1f6]/65';

  const currentLengthDays = Math.max(1, diffJalaliKeysDays(draftStart, draftEnd) + 1);

  // Check if creating this range would cut short an active earlier range (e.g. 40 days -> 13 days)
  const overlappedEarlierRange = savedRanges.find(
    (r) => diffJalaliKeysDays(r.startKey, draftStart) > 0 && diffJalaliKeysDays(draftStart, r.endKey) >= 0
  );
  const truncatedPreviewLen = overlappedEarlierRange
    ? diffJalaliKeysDays(overlappedEarlierRange.startKey, addDaysToJalaliKey(draftStart, -1)) + 1
    : null;

  const canGoPrevMonth =
    viewYear > todayParsed.jy || (viewYear === todayParsed.jy && viewMonth > todayParsed.jm);

  const handleSelectPreset = (days: number) => {
    setActivePreset(days);
    setDraftEnd(addDaysToJalaliKey(draftStart, days - 1));
    setPickTarget('start');
  };

  const handlePrevMonth = () => {
    if (!canGoPrevMonth) return;
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (clickedKey: string) => {
    // Disallow selecting dates earlier than today
    if (diffJalaliKeysDays(todayKey, clickedKey) < 0) return;

    if (activePreset !== null && pickTarget === 'start') {
      setDraftStart(clickedKey);
      setDraftEnd(addDaysToJalaliKey(clickedKey, activePreset - 1));
      return;
    }

    if (pickTarget === 'start') {
      setDraftStart(clickedKey);
      if (diffJalaliKeysDays(clickedKey, draftEnd) < 0) {
        setDraftEnd(clickedKey);
      } else {
        const nextLen = diffJalaliKeysDays(clickedKey, draftEnd) + 1;
        if (nextLen > MAX_RANGE_DAYS) {
          setDraftEnd(addDaysToJalaliKey(clickedKey, MAX_RANGE_DAYS - 1));
        }
      }
      setPickTarget('end');
    } else {
      let nextStart = draftStart;
      let nextEnd = clickedKey;
      if (diffJalaliKeysDays(nextStart, nextEnd) < 0) {
        nextStart = clickedKey;
        nextEnd = draftStart;
      }
      let len = diffJalaliKeysDays(nextStart, nextEnd) + 1;
      if (len > MAX_RANGE_DAYS) {
        nextEnd = addDaysToJalaliKey(nextStart, MAX_RANGE_DAYS - 1);
        len = MAX_RANGE_DAYS;
      }
      setDraftStart(nextStart);
      setDraftEnd(nextEnd);
      setActivePreset(
        LENGTH_PRESETS.includes(len as (typeof LENGTH_PRESETS)[number]) ? len : null
      );
      setPickTarget('start');
    }
  };

  const monthLen = getJalaliMonthLength(viewYear, viewMonth);
  const firstWeekday = getJalaliWeekdayIndex(viewYear, viewMonth, 1);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0e24]/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        className={`relative w-full max-w-[332px] max-h-[88dvh] flex flex-col p-[2px] font-rooznameh overflow-hidden ${
          isDarkMode
            ? 'bg-[#111738] text-white'
            : 'bg-white text-[#1f2275]'
        }`}
        style={{
          boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
        }}
      >
        <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.85)" size={10} />
        <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.85)" size={10} />
        <CarpetCornerBracket position="br" color={currentDeepColor} size={10} />
        <CarpetCornerBracket position="bl" color={currentDeepColor} size={10} />

        {/* Popup Header */}
        <div className="px-3.5 py-2.5 text-white shrink-0" style={{ backgroundColor: btnSolidBg }}>
          <div className="flex items-center justify-between gap-2 mb-1">
            <div className="flex items-center gap-1.5 text-[15px] font-bold">
              <CalendarRange className="w-4 h-4 shrink-0" />
              <span>تنظیم بازهٔ برنامه‌ریزی</span>
            </div>
            <span className="text-[13.5px] font-bold bg-white/15 px-2 py-0.5 leading-none pt-[3px]">
              {toPersianDigits(currentLengthDays)} روزه
            </span>
          </div>
          <div className="text-[15.5px] font-bold text-white/95 text-right leading-snug">
            {currentLengthDays === 1
              ? `فقط ${formatJalaliKeyCompact(draftStart)} ${toPersianDigits(parseJalaliKey(draftStart)?.jy || '')}`
              : `از ${formatJalaliKeyCompact(draftStart)} تا ${formatJalaliKeyCompact(draftEnd)}`}
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-3 space-y-2.5 overflow-y-auto overscroll-contain no-scrollbar flex-1 min-h-0">
          {/* 1. 8 Presets strictly in 2 rows (grid-cols-4), no custom button */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-[14.5px] font-bold">طول بازه:</span>
              <span className="text-[12px] opacity-75">
                {pickTarget === 'start'
                  ? 'روز شروع را در تقویم بزنید'
                  : 'روز پایان را در تقویم بزنید'}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {LENGTH_PRESETS.map((days) => {
                const selected = activePreset === days;
                return (
                  <button
                    key={days}
                    type="button"
                    onClick={() => handleSelectPreset(days)}
                    className={`h-[26px] text-[13px] font-bold border cursor-pointer transition-colors flex items-center justify-center ${
                      selected
                        ? 'text-white border-transparent'
                        : isDarkMode
                        ? 'bg-[#1a2252] border-[#4456b8]/50 text-[#dce3ff] hover:bg-[#232e6d]'
                        : 'bg-[#dbe1f6]/55 border-[#1f2275]/20 text-[#1f2275] hover:bg-[#dbe1f6]'
                    }`}
                    style={selected ? { backgroundColor: btnSolidBg } : undefined}
                  >
                    <span className="leading-none pt-[2px]">
                      {toPersianDigits(days)} روزه
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Start & End Clickable Indicators */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => setPickTarget('start')}
              className={`h-[28px] px-2 border flex items-center justify-between text-[13.5px] font-bold cursor-pointer transition-colors ${
                pickTarget === 'start'
                  ? isDarkMode
                    ? 'border-[#7c92ff] bg-[#1f2966] text-white'
                    : 'border-[#1f2275] bg-[#dbe1f6] text-[#1f2275]'
                  : boxClass
              }`}
            >
              <span className="opacity-75 text-[12.5px]">شروع:</span>
              <span className="pt-[2px]">{formatJalaliKeyCompact(draftStart)}</span>
            </button>

            <button
              type="button"
              onClick={() => setPickTarget('end')}
              className={`h-[28px] px-2 border flex items-center justify-between text-[13.5px] font-bold cursor-pointer transition-colors ${
                pickTarget === 'end'
                  ? isDarkMode
                    ? 'border-[#7c92ff] bg-[#1f2966] text-white'
                    : 'border-[#1f2275] bg-[#dbe1f6] text-[#1f2275]'
                  : boxClass
              }`}
            >
              <span className="opacity-75 text-[12.5px]">پایان:</span>
              <span className="pt-[2px]">{formatJalaliKeyCompact(draftEnd)}</span>
            </button>
          </div>

          {/* 3. Jalali Monthly Calendar (dates earlier than today disabled) */}
          <div
            className={`border p-2 ${
              isDarkMode
                ? 'bg-[#171e46] border-[#4456b8]/60'
                : 'bg-[#f4f6fc] border-[#1f2275]/20'
            }`}
          >
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-1.5">
              <button
                type="button"
                disabled={!canGoPrevMonth}
                onClick={handlePrevMonth}
                className={`w-7 h-7 flex items-center justify-center border ${
                  !canGoPrevMonth ? 'opacity-30 cursor-not-allowed' : 'cursor-pointer'
                } ${boxClass}`}
                title="ماه قبل"
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-2">
                <span className="text-[15px] font-bold pt-[2px]">
                  {PERSIAN_MONTH_NAMES[viewMonth - 1]} {toPersianDigits(viewYear)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setViewYear(todayParsed.jy);
                    setViewMonth(todayParsed.jm);
                  }}
                  className={`px-1.5 h-[20px] text-[12px] font-bold cursor-pointer border ${
                    isDarkMode
                      ? 'border-[#4456b8] text-[#bfcaff] hover:bg-[#1f2966]'
                      : 'border-[#1f2275]/30 text-[#1f2275] bg-white hover:bg-[#dbe1f6]'
                  }`}
                >
                  امروز
                </button>
              </div>

              <button
                type="button"
                onClick={handleNextMonth}
                className={`w-7 h-7 flex items-center justify-center border cursor-pointer ${boxClass}`}
                title="ماه بعد"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Weekday Header Row */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {PERSIAN_WEEKDAYS.map((wd) => (
                <div
                  key={wd.id}
                  className="text-center text-[12.5px] font-bold opacity-75 leading-none py-0.5"
                >
                  {wd.short}
                </div>
              ))}
            </div>

            {/* Calendar Days Grid */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: firstWeekday }).map((_, idx) => (
                <div key={`empty-${idx}`} className="h-[26px]" />
              ))}

              {Array.from({ length: monthLen }, (_, idx) => idx + 1).map((dayNum) => {
                const cellKey = formatJalaliKey(viewYear, viewMonth, dayNum);
                const isPast = diffJalaliKeysDays(todayKey, cellKey) < 0;
                const isStart = cellKey === draftStart;
                const isEnd = cellKey === draftEnd;
                const isInRange =
                  diffJalaliKeysDays(draftStart, cellKey) >= 0 &&
                  diffJalaliKeysDays(cellKey, draftEnd) >= 0;
                const isToday = cellKey === todayKey;

                return (
                  <button
                    key={cellKey}
                    type="button"
                    disabled={isPast}
                    onClick={() => handleDayClick(cellKey)}
                    className={`relative h-[26px] text-[14px] font-bold flex items-center justify-center transition-colors ${
                      isPast
                        ? isDarkMode
                          ? 'bg-[#0b0e24]/25 text-[#6d76a3]/45 cursor-not-allowed'
                          : 'bg-white/40 text-[#8a8fa8]/55 cursor-not-allowed'
                        : isStart || isEnd
                        ? 'text-white cursor-pointer'
                        : isInRange
                        ? `${softBgClass} ${isDarkMode ? 'text-white' : 'text-[#1f2275]'} cursor-pointer`
                        : isDarkMode
                        ? 'bg-[#0b0e24]/55 text-[#dce3ff] hover:bg-[#232e6d] cursor-pointer'
                        : 'bg-white text-[#1f2275] hover:bg-[#dbe1f6]/70 cursor-pointer'
                    } ${
                      isToday && !isStart && !isEnd
                        ? isDarkMode
                          ? 'ring-1 ring-[#7c92ff]'
                          : 'ring-1 ring-[#1f2275]'
                        : ''
                    }`}
                    style={!isPast && (isStart || isEnd) ? { backgroundColor: btnSolidBg } : undefined}
                  >
                    <span className="leading-none pt-[2px]">{toPersianDigits(dayNum)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Early switch truncation hint */}
          {overlappedEarlierRange && truncatedPreviewLen !== null && truncatedPreviewLen >= 1 && (
            <div
              className={`px-2.5 py-1.5 text-[12.5px] font-bold border leading-snug ${
                isDarkMode
                  ? 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                  : 'bg-amber-50 border-amber-500/40 text-amber-900'
              }`}
            >
              بازهٔ قبلی تا روز قبل از این شروع به صورت{' '}
              <span className="underline">{toPersianDigits(truncatedPreviewLen)} روزه</span> در سابقهٔ بازه‌ها ثبت می‌شود.
            </div>
          )}

          {/* 4. Saved Ranges History (Past, Current, Future) with Show/Hide toggle */}
          {savedRanges.length > 0 && (
            <div className="space-y-1.5 pt-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-bold">
                  بازه‌های ثبت‌شده ({toPersianDigits(savedRanges.length)}):
                </span>
                <span className="text-[11.5px] opacity-70">نمایش / مخفی در نوار تاریخ</span>
              </div>

              <div className="space-y-1 max-h-[126px] overflow-y-auto no-scrollbar">
                {savedRanges.map((r) => {
                  const kind = classifyPlanningRange(r, todayKey);
                  const kindLabel =
                    kind === 'current' ? 'بازه امروز' : kind === 'past' ? 'قبلی' : 'آینده';

                  return (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between gap-1.5 px-2 py-1 border text-[12.5px] ${
                        isDarkMode
                          ? r.visible
                            ? 'bg-[#1a2252] border-[#4456b8]/70 text-[#eef2ff]'
                            : 'bg-[#0b0e24]/50 border-[#4456b8]/30 text-[#8690b8]'
                          : r.visible
                          ? kind === 'current'
                            ? 'bg-[#dbe1f6]/75 border-[#1f2275]/35 text-[#1f2275]'
                            : 'bg-[#c5d1f7]/75 border-[#3d4ba8]/40 text-[#1f2275]'
                          : 'bg-slate-100/75 border-slate-300 text-slate-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (onJumpToRange) onJumpToRange(r);
                        }}
                        className="flex-1 min-w-0 text-right flex items-center gap-1.5 cursor-pointer"
                        title="رفتن به این بازه"
                      >
                        <span
                          className={`shrink-0 px-1.5 py-0.5 text-[11px] font-bold leading-none pt-[3px] ${
                            kind === 'current'
                              ? 'bg-[#1f2275] text-white'
                              : kind === 'future'
                              ? 'bg-[#3d4ba8] text-white'
                              : isDarkMode
                              ? 'bg-[#2a366b] text-[#cfd8ff]'
                              : 'bg-white/80 text-[#3d4ba8] border border-[#3d4ba8]/30'
                          }`}
                        >
                          {kindLabel}
                        </span>
                        <span className="truncate font-bold pt-[1px]">
                          {toPersianDigits(r.lengthDays)} روزه: {formatJalaliKeyCompact(r.startKey)}
                          {r.lengthDays > 1 ? ` تا ${formatJalaliKeyCompact(r.endKey)}` : ''}
                        </span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleRangeVisibility(r.id)}
                          className={`px-1.5 h-[22px] flex items-center gap-1 border text-[11.5px] font-bold cursor-pointer transition-colors ${
                            r.visible
                              ? isDarkMode
                                ? 'bg-[#3344a6] border-[#5b71e6] text-white'
                                : 'bg-[#1f2275] border-[#1f2275] text-white'
                              : isDarkMode
                              ? 'bg-transparent border-[#4456b8]/50 text-[#9ca7e6]'
                              : 'bg-white border-[#1f2275]/25 text-[#5d6494]'
                          }`}
                          title={r.visible ? 'مخفی کردن از نوار تاریخ' : 'نمایش در نوار تاریخ'}
                        >
                          {r.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                          <span className="leading-none pt-[2px]">
                            {r.visible ? 'نمایش' : 'مخفی'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onDeleteRange(r.id)}
                          className="w-[22px] h-[22px] flex items-center justify-center text-rose-500 hover:bg-rose-500/15 cursor-pointer transition-colors"
                          title="حذف بازه"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Confirm / Cancel */}
        <div
          className={`flex items-center justify-end gap-2 px-3 py-2.5 border-t shrink-0 ${
            isDarkMode ? 'border-[#3344a6]/50' : 'border-[#1f2275]/15'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className={`px-3.5 py-1 text-[15px] font-bold cursor-pointer border ${
              isDarkMode
                ? 'border-[#4456b8] text-[#dce3ff] hover:bg-[#1a2252]'
                : 'border-[#1f2275]/30 text-[#1f2275] hover:bg-[#dbe1f6]/50'
            }`}
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={() => {
              onApplyRange({
                startKey: draftStart,
                endKey: draftEnd,
                lengthDays: currentLengthDays,
              });
              onClose();
            }}
            className="px-4 py-1 text-[15px] font-bold text-white cursor-pointer"
            style={{ backgroundColor: btnSolidBg }}
          >
            تأیید بازه ({toPersianDigits(currentLengthDays)} روز)
          </button>
        </div>
      </div>
    </div>
  );
};

export default PlanningRangeModal;
