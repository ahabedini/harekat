// پنجره ثبت توضیحات وضعیت «محاسبه» و انتخاب کار جایگزین برای برنامه‌های انجام‌نشده
import React, { useEffect, useRef, useState } from 'react';
import { Vazife } from '../types';
import { StatusKatibehBox } from './StatusKatibehBox';
import { getArsehColor } from '../utils/arsehTheme';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { toPersianDigits } from '../utils/persianDate';
import { Plus, X } from 'lucide-react';
import {
  CarpetCornerBracket,
  COLOR_DEEP,
  COLOR_DEEP_DARK,
} from './PersianHeader';

interface StatusNoteModalProps {
  isOpen: boolean;
  initialNote: string;
  katibehColor: string;
  isDarkMode?: boolean;
  allowReplacementSelection?: boolean;
  replacementTask?: Vazife | null;
  onPickReplacement?: (draftNote: string) => void;
  onClearReplacement?: () => void;
  onClose: () => void;
  onSave: (note?: string) => void;
}

export const StatusNoteModal: React.FC<StatusNoteModalProps> = ({
  isOpen,
  initialNote,
  katibehColor,
  isDarkMode = false,
  allowReplacementSelection = false,
  replacementTask = null,
  onPickReplacement,
  onClearReplacement,
  onClose,
  onSave,
}) => {
  const [noteText, setNoteText] = useState(initialNote);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setNoteText(initialNote);
    const timerId = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 60);
    return () => window.clearTimeout(timerId);
  }, [isOpen, initialNote]);

  if (!isOpen) return null;

  const btnSolidBg = isDarkMode ? '#3344a6' : '#1f2275';
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const replacementColor = replacementTask
    ? getArsehColor(replacementTask.arsehKar, isDarkMode)
    : katibehColor;

  const handleConfirm = () => {
    const trimmed = noteText.trim();
    onSave(trimmed.length > 0 ? trimmed : undefined);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0e24]/55 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        className={`relative w-full max-w-[336px] flex flex-col p-[2px] font-rooznameh overflow-hidden ${
          isDarkMode
            ? 'bg-[#111738] text-white'
            : 'bg-white text-[#1f2275]'
        }`}
        style={{
          boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
        }}
      >
        <CarpetCornerBracket position="tr" color={currentDeepColor} size={10} />
        <CarpetCornerBracket position="tl" color={currentDeepColor} size={10} />
        <CarpetCornerBracket position="br" color={currentDeepColor} size={10} />
        <CarpetCornerBracket position="bl" color={currentDeepColor} size={10} />

        {/* نوار بالای منو شامل دکمه ضربدر بستن کل پنجره */}
        <div
          className={`flex items-center justify-between px-4 pt-3 pb-2 border-b ${
            isDarkMode ? 'border-[#3344a6]/45' : 'border-[#1f2275]/15'
          }`}
        >
          <span
            className="text-[15px] sm:text-[16px] font-bold leading-none pt-[2px]"
            style={{ color: isDarkMode ? '#dce3ff' : '#1f2275' }}
          >
            وضعیت و «محاسبه»
          </span>
          <button
            type="button"
            onClick={onClose}
            className={`w-7 h-7 flex items-center justify-center border cursor-pointer transition-opacity hover:opacity-75 ${
              isDarkMode
                ? 'bg-[#0b0e24]/70 border-[#4456b8]/60 text-[#dce3ff]'
                : 'bg-[#dbe1f6]/45 border-[#1f2275]/25 text-[#1f2275]'
            }`}
            aria-label="بستن منو"
            title="بستن"
          >
            <X className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        <div className="p-4 pt-3 space-y-3">
          {/* قسمت اول: انتخاب کار جایگزین (فقط برای برنامه زمان‌دار انجام‌نشده فعال است) */}
          <div
            className={`transition-opacity ${
              allowReplacementSelection
                ? ''
                : 'opacity-40 grayscale pointer-events-none select-none'
            }`}
            aria-disabled={!allowReplacementSelection}
          >
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <span
                className="text-[14.5px] sm:text-[15.5px] font-bold leading-none"
                style={{ color: isDarkMode ? '#c5d2ff' : katibehColor }}
              >
                کار جایگزین:
              </span>
              {!allowReplacementSelection && (
                <span className="text-[12px] font-bold opacity-75">
                  (ویژه برنامه زمان‌دار انجام‌نشده)
                </span>
              )}
            </div>

            {replacementTask ? (
              <div
                className="relative flex items-center justify-between gap-2 px-[12px] py-[10px]"
                style={{
                  boxShadow: `inset 0 0 0 2px ${
                    isDarkMode ? 'rgba(91, 113, 230, 0.6)' : 'rgba(31, 34, 117, 0.35)'
                  }`,
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
                <button
                  type="button"
                  disabled={!allowReplacementSelection}
                  onClick={() => onPickReplacement?.(noteText)}
                  className="flex items-center gap-2 min-w-0 flex-1 text-right cursor-pointer hover:opacity-80 transition-opacity"
                  title="تغییر کار جایگزین"
                >
                  <span
                    className="w-7 h-7 beyt-shape-small flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: replacementColor }}
                  >
                    {renderNamayeKarIcon(
                      replacementTask.namayeKar,
                      replacementTask.arsehKar,
                      'w-3.5 h-3.5 text-white'
                    )}
                  </span>
                  <span className="truncate font-bold text-[15px]">
                    {toPersianDigits(replacementTask.onvan)}
                  </span>
                </button>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={!allowReplacementSelection}
                    onClick={() => onPickReplacement?.(noteText)}
                    className="w-6 h-6 flex items-center justify-center text-white cursor-pointer hover:opacity-90"
                    style={{ backgroundColor: btnSolidBg }}
                    title="انتخاب کار جایگزین دیگر"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                  {onClearReplacement && (
                    <button
                      type="button"
                      disabled={!allowReplacementSelection}
                      onClick={onClearReplacement}
                      className={`w-6 h-6 flex items-center justify-center border cursor-pointer ${
                        isDarkMode
                          ? 'border-rose-400/50 text-rose-300 hover:bg-rose-950/40'
                          : 'border-[#8a2e56]/40 text-[#8a2e56] hover:bg-[#8a2e56]/10'
                      }`}
                      title="حذف کار جایگزین"
                    >
                      <X className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <button
                type="button"
                disabled={!allowReplacementSelection}
                onClick={() => onPickReplacement?.(noteText)}
                className={`relative w-full flex items-center gap-2.5 px-[14px] py-[10px] cursor-pointer transition-colors ${
                  isDarkMode
                    ? 'hover:bg-[#1a2252] text-[#e4e9ff]'
                    : 'hover:bg-[#dbe1f6]/45 text-[#1f2275]'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 2px ${
                    isDarkMode ? 'rgba(91, 113, 230, 0.65)' : 'rgba(31, 34, 117, 0.35)'
                  }`,
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
                <span
                  className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: btnSolidBg }}
                >
                  <Plus className="w-4 h-4 stroke-[2.6]" />
                </span>
                <span className="text-[15px] font-bold">انتخاب یا افزودن کار جایگزین</span>
              </button>
            )}
          </div>

          {/* قسمت دوم: کتیبه کشیده پله‌ای توخالی با کادر نوشتاری توخالی برای وضعیت محاسبه */}
          <StatusKatibehBox
            step={13}
            strokeColor={katibehColor}
            strokeWidth={2}
            onClick={() => inputRef.current?.focus()}
            className="cursor-text"
            contentClassName="pr-[20px] pl-[20px] pt-[11px] pb-[9px]"
          >
            {/* خط اول */}
            <div
              className="text-[14.5px] sm:text-[15.5px] font-bold leading-snug select-none opacity-85 -translate-y-[1px]"
              style={{ color: isDarkMode ? '#c5d2ff' : katibehColor }}
            >
              توضیحات وضعیت «محاسبه»:
            </div>

            {/* خط دوم تک‌خطی و وسط‌چین عمودی */}
            <input
              ref={inputRef}
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirm();
                }
              }}
              placeholder="توضیح وضعیت را اینجا بنویسید..."
              className={`w-full h-[34px] mt-1.5 bg-transparent border px-2 py-0 text-[15.5px] sm:text-[16.5px] font-bold outline-hidden leading-normal text-right transition-colors ${
                isDarkMode
                  ? 'border-white/30 focus:border-white/75 text-white placeholder:text-white/50'
                  : 'border-[#1f2275]/30 focus:border-[#1f2275]/75 text-[#1f2275] placeholder:text-[#1f2275]/45'
              }`}
            />
          </StatusKatibehBox>
        </div>

        {/* دکمه‌های پایین همسان با پنجره بازه زمانی */}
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
            onClick={handleConfirm}
            className="px-4 py-1 text-[15px] font-bold text-white cursor-pointer"
            style={{ backgroundColor: btnSolidBg }}
          >
            ثبت
          </button>
        </div>
      </div>
    </div>
  );
};

export default StatusNoteModal;
