// صفحه ایجاد یا ویرایش هدف (دارای افق زمانی، عرصه زندگی، نماد، تاریخ گام‌به‌گام شمسی و برچسب)
import React, { useState, useEffect } from 'react';
import {
  Hadaf,
  GoalHorizon,
  Arseh,
  NamayeKarIcon,
} from '../types';
import { ARSEH_CONFIG } from '../data/initialData';
import {
  ZilouGoalTitleSquareIcon,
  renderArsehIcon,
} from './PersianIcons';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';
import {
  DoubleBlueLine,
  CarpetCornerBracket,
  CarpetDividerNotch,
  COLOR_RECT_BG,
  COLOR_LINE,
  COLOR_DEEP,
  COLOR_RECT_BG_DARK,
  COLOR_LINE_DARK,
  COLOR_DEEP_DARK,
} from './PersianHeader';
import { BeytShape } from './BeytShape';
import { toPersianDigits } from '../utils/persianDate';
import { ChevronLeft, Hash, Plus, Trash2, X } from 'lucide-react';
import { NamayeIconPicker, renderNamayeKarIcon } from './NamayeIconPicker';
import { GoalProgressSlider } from './GoalProgressSlider';
import { getArsehColor, getArsehChipLength } from '../utils/arsehTheme';

interface CreateGoalModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveGoal: (goalData: Omit<Hadaf, 'shenasehHadaf' | 'zamanEijad'>) => Hadaf;
  onUpdateGoal?: (
    goalId: string,
    goalData: Omit<Hadaf, 'shenasehHadaf' | 'zamanEijad'>
  ) => Hadaf | undefined;
  onDeleteGoal?: (goalId: string) => void;
  editingHadaf?: Hadaf | null;
  initialHorizon?: GoalHorizon;
  isDarkMode?: boolean;
}

// گزینه‌های سه‌گانه افق زمانی هدف همراه با مسیر تصویر خوشنویسی
const HORIZON_OPTIONS: { id: GoalHorizon; label: string; pngSrc: string }[] = [
  { id: 'long', label: 'بلند مدت', pngSrc: '/assets/ui/v2/horizon_long.png' },
  { id: 'mid', label: 'میان مدت', pngSrc: '/assets/ui/v2/horizon_mid.png' },
  { id: 'short', label: 'کوتاه مدت', pngSrc: '/assets/ui/v2/horizon_short.png' },
];

// سال‌ها و ماه‌های مجاز برای انتخاب تاریخ رسیدن به هدف
const JALALI_YEARS = [1404, 1405, 1406, 1407, 1408, 1409, 1410, 1411, 1412, 1413, 1414, 1415];

const JALALI_MONTHS = [
  { num: 1, name: 'فروردین' },
  { num: 2, name: 'اردیبهشت' },
  { num: 3, name: 'خرداد' },
  { num: 4, name: 'تیر' },
  { num: 5, name: 'مرداد' },
  { num: 6, name: 'شهریور' },
  { num: 7, name: 'مهر' },
  { num: 8, name: 'آبان' },
  { num: 9, name: 'آذر' },
  { num: 10, name: 'دی' },
  { num: 11, name: 'بهمن' },
  { num: 12, name: 'اسفند' },
];

// تبدیل ارقام فارسی/عربی رشته تاریخ به ارقام لاتین برای تجزیه عددی
const toAsciiDigits = (input: string): string =>
  input
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 1776))
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));

// استخراج سال، ماه و روز از رشته تاریخ هدف ذخیره شده
const parseJalaliTargetDate = (
  raw?: string
): { year: number | null; month: number | null; day: number | null } => {
  if (!raw || !raw.trim()) return { year: null, month: null, day: null };
  const parts = toAsciiDigits(raw.trim())
    .split(/[/\-.]/)
    .map((p) => parseInt(p, 10))
    .filter((n) => !Number.isNaN(n));
  const year = parts[0] && parts[0] >= 1300 ? parts[0] : null;
  const month = year && parts[1] && parts[1] >= 1 && parts[1] <= 12 ? parts[1] : null;
  const day = year && month && parts[2] && parts[2] >= 1 && parts[2] <= 31 ? parts[2] : null;
  return { year, month, day };
};

// قالب‌بندی تاریخ انتخابی به شکل استاندارد فارسی (سال / سال-ماه / سال-ماه-روز)
const formatJalaliTargetDate = (
  year: number | null,
  month: number | null,
  day: number | null
): string | undefined => {
  if (!year) return undefined;
  const yStr = toPersianDigits(year);
  if (!month) return yStr;
  const mStr = toPersianDigits(String(month).padStart(2, '0'));
  if (!day) return `${yStr}/${mStr}`;
  const dStr = toPersianDigits(String(day).padStart(2, '0'));
  return `${yStr}/${mStr}/${dStr}`;
};

// فهرست یکپارچه نمادها از NamayeIconPicker وارد می‌شود

export const CreateGoalModal: React.FC<CreateGoalModalProps> = ({
  isOpen,
  onClose,
  onSaveGoal,
  onUpdateGoal,
  onDeleteGoal,
  editingHadaf = null,
  initialHorizon = 'long',
  isDarkMode = false,
}) => {
  const [ofogh, setOfogh] = useState<GoalHorizon>(initialHorizon);
  const [selectedArseh, setSelectedArseh] = useState<Arseh | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [mohlat, setMohlat] = useState('');
  const [targetYear, setTargetYear] = useState<number | null>(null);
  const [targetMonth, setTargetMonth] = useState<number | null>(null);
  const [targetDay, setTargetDay] = useState<number | null>(null);
  const [dateStep, setDateStep] = useState<'year' | 'month' | 'day'>('year');
  const [namayeKar, setNamayeKar] = useState<NamayeKarIcon>('mosque');
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [progress, setProgress] = useState<number>(0);
  const [tags, setTags] = useState<string[]>([]);
  const [showTagInput, setShowTagInput] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setValidationError(null);
    setConfirmDelete(false);
    setShowIconPicker(false);
    setShowTagInput(false);

    if (editingHadaf) {
      setOfogh(editingHadaf.ofogh);
      setSelectedArseh(editingHadaf.arsehKar);
      setTitle(editingHadaf.onvan);
      setDescription(editingHadaf.tozihat || '');
      setMohlat(editingHadaf.mohlat || '');
      const parsedDate = parseJalaliTargetDate(editingHadaf.tarikhHadaf);
      setTargetYear(parsedDate.year);
      setTargetMonth(parsedDate.month);
      setTargetDay(parsedDate.day);
      setDateStep(parsedDate.month ? 'day' : parsedDate.year ? 'month' : 'year');
      setNamayeKar(editingHadaf.namayeKar || 'earth');
      setProgress(Math.max(0, Math.min(100, editingHadaf.meghdarPishraft ?? 0)));
      setTags(editingHadaf.barchasb || []);
    } else {
      setOfogh(initialHorizon);
      setSelectedArseh(null);
      setTitle('');
      setDescription('');
      setMohlat('');
      setTargetYear(null);
      setTargetMonth(null);
      setTargetDay(null);
      setDateStep('year');
      setNamayeKar('mosque');
      setProgress(0);
      setTags([]);
    }
  }, [isOpen, editingHadaf, initialHorizon]);

  if (!isOpen) return null;

  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const currentKatibehBg = isDarkMode ? '#0b0e24' : '#ffffff';
  const unselectedCategoryTextColor = isDarkMode ? '#ffffff' : '#3d4ba8';
  const labelColor = isDarkMode ? 'text-[#dce3ff]' : 'text-[#2b326c]';
  const btnSolidBg = isDarkMode ? '#3344a6' : '#1f2275';
  const pngTintFilter = isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER;

  // رندر نماد انتخاب‌شده هدف متناسب با رنگ عرصه
  const renderSelectedNamayeIcon = (icon: NamayeKarIcon, className = 'w-5 h-5') =>
    renderNamayeKarIcon(icon, selectedArseh ?? undefined, className);

  // افزودن و حذف برچسب‌های اختیاری هدف
  const addTag = () => {
    const trimmed = newTagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      setTags([...tags, trimmed]);
      setNewTagInput('');
      setShowTagInput(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // اعتبارسنجی فیلدهای ضروری (انتخاب عرصه و عنوان هدف)
  const validateFields = (): string | null => {
    if (selectedArseh === null) return 'لطفاً عرصه زندگی هدف را انتخاب کنید.';
    if (!title.trim()) return 'لطفاً عنوان هدف را وارد کنید.';
    return null;
  };

  // ساخت آبجکت استاندارد هدف برای ثبت جدید یا به‌روزرسانی
  const buildPayload = (): Omit<Hadaf, 'shenasehHadaf' | 'zamanEijad'> => {
    const roundedProgress = Math.max(0, Math.min(100, Math.round(progress)));
    return {
      onvan: title.trim(),
      tozihat: description.trim() || undefined,
      ofogh,
      arsehKar: selectedArseh!,
      namayeKar,
      meghdarPishraft: roundedProgress,
      shakhesSanjesh: editingHadaf?.shakhesSanjesh,
      mohlat: mohlat.trim() || undefined,
      tarikhHadaf: formatJalaliTargetDate(targetYear, targetMonth, targetDay),
      barchasb: tags,
      tahaqoqYafte: roundedProgress >= 100,
    };
  };

  // ثبت هدف جدید یا ذخیره تغییرات هدف در حال ویرایش
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateFields();
    if (err) {
      setValidationError(err);
      return;
    }

    const payload = buildPayload();
    if (editingHadaf && onUpdateGoal) {
      onUpdateGoal(editingHadaf.shenasehHadaf, payload);
    } else {
      onSaveGoal(payload);
    }
    onClose();
  };

  const handleCreateNewFromEdit = () => {
    const err = validateFields();
    if (err) {
      setValidationError(err);
      return;
    }
    onSaveGoal(buildPayload());
    onClose();
  };

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden select-none font-rooznameh transition-colors ${
        isDarkMode ? 'bg-[#0b0e24] dark-theme text-[#e4e9ff]' : 'bg-white text-[#1f2275]'
      } zilou-canvas`}
      dir="rtl"
    >
      <div className="zilou-weave-overlay" aria-hidden="true" />

      {/* Fixed Top Bar */}
      <div
        className={`relative z-20 w-full shrink-0 px-3 sm:px-4 overflow-visible ${
          isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
        }`}
        style={{ paddingTop: 'var(--zilou-gap, 8px)' }}
      >
        <DoubleBlueLine color={currentLineColor} />
        <div className="flex items-center justify-end pt-2 pb-1 px-1 overflow-visible">
          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80 -translate-y-[12px] overflow-visible"
            aria-label="بازگشت"
          >
            <img
              src="/assets/ui/bazgasht.png"
              alt="بازگشت"
              draggable={false}
              className="h-[34px] sm:h-[38px] w-auto object-contain select-none pointer-events-none translate-y-[0.5px]"
              style={{ filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER }}
            />
            <ChevronLeft
              className="w-6 h-6 stroke-[2.5] translate-y-[8px]"
              style={{ color: isDarkMode ? '#6782ff' : '#9ca7e6' }}
            />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative z-10 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-3 sm:px-4 pb-6 pt-1 space-y-2.5 text-right font-rooznameh"
      >
        <div className="space-y-[7px]">
          {/* Title Row ("ایجاد هدف جدید" PNG) */}
          <div>
            <div className="flex items-center justify-between px-1 pb-1.5">
              <div className="flex items-center gap-2">
                <ZilouGoalTitleSquareIcon className="w-8 h-8 shrink-0" isDarkMode={isDarkMode} />
                <img
                  src="/assets/ui/v2/add_goal_title.png"
                  alt="ایجاد هدف جدید"
                  draggable={false}
                  className="h-[36px] sm:h-[40px] w-auto object-contain select-none pointer-events-none"
                  style={{ filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER }}
                />
              </div>

              {editingHadaf && onDeleteGoal && (
                <div>
                  {confirmDelete ? (
                    <div className="flex items-center gap-1 font-rooznameh">
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteGoal(editingHadaf.shenasehHadaf);
                          onClose();
                        }}
                        className="px-2.5 py-1 text-[14px] font-bold bg-rose-700 text-white cursor-pointer"
                      >
                        تأیید حذف
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1 text-[14px] font-bold bg-slate-200 text-slate-800 cursor-pointer"
                      >
                        لغو
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="p-1.5 text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="حذف این هدف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}
            </div>
            <div className="w-full h-[4px]" style={{ backgroundColor: currentLineColor }} />
          </div>

          <div className="px-[15px] space-y-[7px]">
            {/* 1. افق زمانی هدف (3-part subtab rectangle matching system goals header) */}
            <div>
              <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
                افق زمانی هدف:
              </label>
              <div
                className="relative w-full h-[46px] sm:h-[48px] grid grid-cols-3 items-center px-0 overflow-visible transition-colors"
                style={{ backgroundColor: currentRectBg }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={11} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={11} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={11} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={11} />

                {['33.3333%', '66.6667%'].map((pos) => (
                  <React.Fragment key={pos}>
                    <div
                      className="absolute top-0 -translate-x-1/2 z-20 pointer-events-none"
                      style={{ left: pos }}
                    >
                      <CarpetDividerNotch orientation="top" color={currentDeepColor} width={15} height={9} />
                    </div>
                    <div
                      className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-[1.5px] h-4 z-10 pointer-events-none opacity-40"
                      style={{ left: pos, backgroundColor: currentDeepColor }}
                    />
                    <div
                      className="absolute bottom-0 -translate-x-1/2 z-20 pointer-events-none"
                      style={{ left: pos }}
                    >
                      <CarpetDividerNotch orientation="bottom" color={currentDeepColor} width={15} height={9} />
                    </div>
                  </React.Fragment>
                ))}

                {HORIZON_OPTIONS.map((opt) => {
                  const isActive = ofogh === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setValidationError(null);
                        setOfogh(opt.id);
                      }}
                      className={`relative h-full flex items-center justify-center cursor-pointer transition-opacity px-1 overflow-visible ${
                        isActive ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                      }`}
                    >
                      <img
                        src={opt.pngSrc}
                        alt={opt.label}
                        draggable={false}
                        className={`h-[38px] sm:h-[41px] w-auto max-w-none object-contain select-none pointer-events-none -translate-y-[4.5px] ${
                          opt.id === 'short' ? 'translate-x-[10px]' : ''
                        }`}
                        style={{ filter: pngTintFilter }}
                      />
                      {isActive && (
                        <div
                          className="absolute bottom-[7px] sm:bottom-[7.5px] left-1/2 -translate-x-1/2 w-16 sm:w-20 h-[2.5px]"
                          style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. عرصه زندگی */}
            <div>
              <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
              <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
                توی کدام یک از عرصه‌های زندگی‌ت می‌گنجه:
              </label>
              <div
                className="relative w-full h-[44px] flex items-center overflow-x-auto no-scrollbar px-2 gap-1.5 transition-colors"
                style={{ backgroundColor: currentRectBg }}
              >
                {ARSEH_CONFIG.map((arseh) => {
                  const isSelected = selectedArseh === arseh.id;
                  const chipLength = getArsehChipLength(arseh.id, arseh.titleFa, 'modal');

                  return (
                    <button
                      key={arseh.id}
                      type="button"
                      onClick={() => {
                        setValidationError(null);
                        setSelectedArseh(arseh.id);
                      }}
                      className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                      style={{ width: `${chipLength}px`, height: '34px' }}
                    >
                      <BeytShape
                        length={chipLength}
                        step={6}
                        color={
                          isSelected
                            ? isDarkMode
                              ? '#4456b8'
                              : currentDeepColor
                            : currentKatibehBg
                        }
                        borderWidth={0}
                        className="absolute inset-0 m-auto"
                      />
                      <div className="relative z-10 flex items-center justify-center gap-1 px-2 h-full leading-none">
                        <span
                          className="shrink-0 flex items-center justify-center leading-none"
                          style={{ color: isSelected ? '#ffffff' : unselectedCategoryTextColor }}
                        >
                          {renderArsehIcon(arseh.id, 'w-4 h-4')}
                        </span>
                        <span
                          className="font-rooznameh font-bold text-[17px] leading-none whitespace-nowrap translate-y-[1px]"
                          style={{ color: isSelected ? '#ffffff' : unselectedCategoryTextColor }}
                        >
                          {arseh.titleFa}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Double thin line */}
            <div className="space-y-[3px] py-0" aria-hidden="true">
              <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />
              <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />
            </div>

            {/* 3. عنوان هدف (PNG placeholder when empty) */}
            <div>
              <div
                className="w-full p-1.5 flex items-center gap-1.5 rounded-none"
                style={{ backgroundColor: btnSolidBg }}
              >
                <button
                  type="button"
                  onClick={() => setShowIconPicker(!showIconPicker)}
                  className={`w-11 h-11 shrink-0 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                    isDarkMode ? 'bg-[#0b0e24] text-[#dce3ff]' : 'bg-white text-[#1f2275]'
                  }`}
                  title="تغییر نماد هدف"
                >
                  {renderSelectedNamayeIcon(namayeKar, 'w-5 h-5 stroke-[2]')}
                </button>

                <div className="relative flex-1 h-11 border-2 border-white/95 flex items-center pr-3.5 pl-2.5 overflow-visible">
                  {title.length === 0 && (
                    <img
                      src="/assets/ui/v2/onvan_hadaf.png"
                      alt="عنوان هدف"
                      draggable={false}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 h-[25px] sm:h-[27px] w-auto object-contain select-none pointer-events-none opacity-85"
                      style={{ filter: WHITE_INK_FILTER }}
                    />
                  )}
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setValidationError(null);
                      setTitle(e.target.value);
                    }}
                    aria-label="عنوان هدف"
                    className="relative z-10 w-full h-auto py-0 bg-transparent text-white font-rooznameh text-[20px] sm:text-[21px] font-bold outline-hidden text-right leading-[1.7] translate-y-[3px]"
                  />
                </div>
              </div>

              {showIconPicker && (
                <NamayeIconPicker
                  selected={namayeKar}
                  onSelect={(iconId) => {
                    setNamayeKar(iconId);
                    setShowIconPicker(false);
                  }}
                  onClose={() => setShowIconPicker(false)}
                  isDarkMode={isDarkMode}
                />
              )}
            </div>

            {/* 4. توضیحات و چشم‌انداز هدف (کاهش ارتفاع یک‌پنجم: ۴۵px با حفظ تراز مرکزی متن و کنج‌های زیلو) */}
            <div
              className="relative h-[45px] box-border p-[4px]"
              style={{
                backgroundColor: isDarkMode ? 'rgba(11,14,36,0.85)' : 'rgba(255,255,255,0.85)',
                boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#4456b8' : '#1f2275'}`,
              }}
            >
              <CarpetCornerBracket position="tr" color={isDarkMode ? '#4456b8' : '#1f2275'} size={10} />
              <CarpetCornerBracket position="tl" color={isDarkMode ? '#4456b8' : '#1f2275'} size={10} />
              <CarpetCornerBracket position="br" color={isDarkMode ? '#4456b8' : '#1f2275'} size={10} />
              <CarpetCornerBracket position="bl" color={isDarkMode ? '#4456b8' : '#1f2275'} size={10} />
              <div
                className="h-full border pr-3.5 pl-2.5 flex items-center"
                style={{
                  borderColor: isDarkMode ? 'rgba(68,86,184,0.45)' : 'rgba(31,34,117,0.45)',
                }}
              >
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="توضیحات و انگیزه هدف"
                  className={`w-full h-full py-0 bg-transparent font-rooznameh text-[17px] sm:text-[18px] outline-hidden text-right placeholder:text-right leading-normal ${
                    isDarkMode
                      ? 'text-[#eef2ff] placeholder:text-[#9cb0ff]/75'
                      : 'text-[#1f2275] placeholder:text-[#5d6494]'
                  }`}
                />
              </div>
            </div>

            {/* 5. زمان رسیدن به هدف (تیترگونه و تاریخ گام‌به‌گام شمسی) */}
            <div className="space-y-2">
              <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />

              {/* 5A. زمان رسیدن به هدف (تیترگونه) */}
              <div>
                <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
                  زمان رسیدن به هدف (تیترگونه):
                </label>
                <div className="relative overflow-hidden">
                  <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
                  <input
                    type="text"
                    value={mohlat}
                    onChange={(e) => setMohlat(e.target.value)}
                    placeholder="مثلاً پایان ترم تحصیلی، پایان سال تحصیلی، پایان دوره کارشناسی..."
                    className={`w-full h-[36px] px-2.5 border text-[15px] font-rooznameh outline-hidden text-right placeholder:text-right ${
                      isDarkMode
                        ? 'bg-[#0b0e24] border-[#4456b8]/60 text-white placeholder:text-[#8690b8]'
                        : 'bg-white border-[#1f2275]/35 text-[#1f2275] placeholder:text-[#69709d]'
                    }`}
                  />
                </div>
              </div>

              {/* خط جداکننده بین زمان رسیدن تیترگونه و زمان رسیدن با تاریخ */}
              <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />

              {/* 5B. زمان رسیدن به هدف (تاریخ شمسی گام‌به‌گام - سال / ماه / روز اختیاری) */}
              <div className="space-y-1.5">
                <label className={`block text-[16px] sm:text-[17px] font-bold ${labelColor}`}>
                  زمان رسیدن به هدف (تاریخ):
                </label>

                {/* کادر نمایش تاریخ انتخاب‌شده (زیر عنوان، کم‌ارتفاع‌تر و پهن‌تر) */}
                <div
                  className={`relative overflow-hidden w-full h-[28px] px-[13px] flex items-center justify-between transition-colors ${
                    targetYear
                      ? isDarkMode
                        ? 'bg-[#181f4a] text-[#eef2ff]'
                        : 'bg-[#dbe1f6]/75 text-[#1f2275]'
                      : isDarkMode
                      ? 'bg-[#0b0e24] text-[#8690b8]'
                      : 'bg-white text-[#69709d]'
                  }`}
                  style={{
                    boxShadow: `inset 0 0 0 1px ${
                      targetYear
                        ? isDarkMode
                          ? '#4456b8'
                          : 'rgba(31, 34, 117, 0.35)'
                        : isDarkMode
                        ? 'rgba(68, 86, 184, 0.4)'
                        : 'rgba(31, 34, 117, 0.25)'
                    }`,
                  }}
                >
                  <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
                  <span className="font-rooznameh font-bold text-[15px] leading-none pt-[2px]">
                    {formatJalaliTargetDate(targetYear, targetMonth, targetDay) ||
                      'هنوز تاریخی انتخاب نشده است'}
                  </span>
                  {targetYear && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetYear(null);
                        setTargetMonth(null);
                        setTargetDay(null);
                        setDateStep('year');
                      }}
                      className="text-[13px] font-rooznameh font-bold text-rose-600 hover:text-rose-800 cursor-pointer leading-none pt-[1px]"
                    >
                      پاک کردن
                    </button>
                  )}
                </div>

                {/* Step Tabs: ۱. سال | ۲. ماه | ۳. روز */}
                <div
                  className="relative overflow-hidden p-[7px]"
                  style={{
                    backgroundColor: isDarkMode ? 'rgba(24,31,74,0.45)' : 'rgba(219,225,246,0.45)',
                    boxShadow: `inset 0 0 0 1px ${
                      isDarkMode ? 'rgba(68,86,184,0.5)' : 'rgba(31,34,117,0.22)'
                    }`,
                  }}
                >
                  <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
                  <div className="space-y-1.5">
                  <div className="grid grid-cols-3 gap-1">
                    <button
                      type="button"
                      onClick={() => setDateStep('year')}
                      className={`h-[28px] text-[13.5px] font-rooznameh font-bold cursor-pointer transition-colors ${
                        dateStep === 'year'
                          ? 'text-white'
                          : isDarkMode
                          ? 'bg-[#0b0e24]/70 text-[#dce3ff]'
                          : 'bg-white text-[#1f2275]'
                      }`}
                      style={dateStep === 'year' ? { backgroundColor: btnSolidBg } : undefined}
                    >
                      ۱. سال {targetYear ? `(${toPersianDigits(targetYear)})` : ''}
                    </button>
                    <button
                      type="button"
                      disabled={!targetYear}
                      onClick={() => targetYear && setDateStep('month')}
                      className={`h-[28px] text-[13.5px] font-rooznameh font-bold transition-colors ${
                        !targetYear
                          ? 'opacity-40 cursor-not-allowed bg-white/40 text-[#69709d]'
                          : dateStep === 'month'
                          ? 'text-white cursor-pointer'
                          : isDarkMode
                          ? 'bg-[#0b0e24]/70 text-[#dce3ff] cursor-pointer'
                          : 'bg-white text-[#1f2275] cursor-pointer'
                      }`}
                      style={dateStep === 'month' && targetYear ? { backgroundColor: btnSolidBg } : undefined}
                    >
                      ۲. ماه{targetMonth ? ` (${JALALI_MONTHS[targetMonth - 1].name})` : ''}
                    </button>
                    <button
                      type="button"
                      disabled={!targetYear || !targetMonth}
                      onClick={() => targetYear && targetMonth && setDateStep('day')}
                      className={`h-[28px] text-[13.5px] font-rooznameh font-bold transition-colors ${
                        !targetYear || !targetMonth
                          ? 'opacity-40 cursor-not-allowed bg-white/40 text-[#69709d]'
                          : dateStep === 'day'
                          ? 'text-white cursor-pointer'
                          : isDarkMode
                          ? 'bg-[#0b0e24]/70 text-[#dce3ff] cursor-pointer'
                          : 'bg-white text-[#1f2275] cursor-pointer'
                      }`}
                      style={
                        dateStep === 'day' && targetYear && targetMonth
                          ? { backgroundColor: btnSolidBg }
                          : undefined
                      }
                    >
                      ۳. روز{targetDay ? ` (${toPersianDigits(targetDay)})` : ''}
                    </button>
                  </div>

                  {/* Row 2: Horizontal Scrollable Strip for Year / Month / Day */}
                  {dateStep === 'year' && (
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {JALALI_YEARS.map((yr) => {
                        const active = targetYear === yr;
                        return (
                          <button
                            key={yr}
                            type="button"
                            onClick={() => {
                              if (active) {
                                setTargetYear(null);
                                setTargetMonth(null);
                                setTargetDay(null);
                              } else {
                                setTargetYear(yr);
                                setDateStep('month');
                              }
                            }}
                            className={`shrink-0 h-[28px] px-3 text-[14.5px] font-rooznameh font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? 'text-white'
                                : isDarkMode
                                ? 'bg-[#0b0e24]/75 text-[#dce3ff] hover:bg-[#1f2966]'
                                : 'bg-white/90 text-[#1f2275] hover:bg-white'
                            }`}
                            style={active ? { backgroundColor: btnSolidBg } : undefined}
                          >
                            {toPersianDigits(yr)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {dateStep === 'month' && targetYear && (
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {JALALI_MONTHS.map((m) => {
                        const active = targetMonth === m.num;
                        return (
                          <button
                            key={m.num}
                            type="button"
                            onClick={() => {
                              if (active) {
                                setTargetMonth(null);
                                setTargetDay(null);
                              } else {
                                setTargetMonth(m.num);
                                const maxDays = m.num <= 6 ? 31 : 30;
                                if (targetDay && targetDay > maxDays) setTargetDay(maxDays);
                                setDateStep('day');
                              }
                            }}
                            className={`shrink-0 h-[28px] px-3 text-[13.5px] font-rooznameh font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? 'text-white'
                                : isDarkMode
                                ? 'bg-[#0b0e24]/75 text-[#dce3ff] hover:bg-[#1f2966]'
                                : 'bg-white/90 text-[#1f2275] hover:bg-white'
                            }`}
                            style={active ? { backgroundColor: btnSolidBg } : undefined}
                          >
                            {m.name}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {dateStep === 'day' && targetYear && targetMonth && (
                    <div className="flex items-center gap-1 overflow-x-auto no-scrollbar touch-pan-x pb-0.5">
                      {Array.from(
                        { length: targetMonth <= 6 ? 31 : 30 },
                        (_, i) => i + 1
                      ).map((d) => {
                        const active = targetDay === d;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setTargetDay(active ? null : d)}
                            className={`shrink-0 min-w-[34px] h-[28px] px-2 text-[13.5px] font-rooznameh font-bold whitespace-nowrap cursor-pointer transition-colors ${
                              active
                                ? 'text-white'
                                : isDarkMode
                                ? 'bg-[#0b0e24]/75 text-[#dce3ff] hover:bg-[#1f2966]'
                                : 'bg-white/90 text-[#1f2275] hover:bg-white'
                            }`}
                            style={active ? { backgroundColor: btnSolidBg } : undefined}
                          >
                            {toPersianDigits(d)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                  </div>
                </div>
              </div>
            </div>

            {/* 6. سنجه وضعیت کنونی در نسبت با تحقق هدف */}
            <div>
              <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
              <label className={`block text-[16px] sm:text-[17px] font-bold mb-1.5 ${labelColor}`}>
                سنجه وضعیت کنونی در نسبت با تحقق هدف:
              </label>
              <div className="px-0.5 py-0.5">
                <GoalProgressSlider
                  value={progress}
                  color={getArsehColor(selectedArseh ?? undefined, isDarkMode)}
                  isDarkMode={isDarkMode}
                  trackHeight={5.5}
                  thumbSize={12.5}
                  onChange={setProgress}
                />
              </div>
            </div>

            {/* 7. برچسب‌ها */}
            <div>
              <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
              <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
                برچسب‌ها:
              </label>
              <div className="flex items-center gap-1.5 flex-wrap">
                <div
                  className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                  style={{ backgroundColor: btnSolidBg }}
                  title="برچسب‌ها"
                >
                  <Hash className="w-3.5 h-3.5 stroke-[2.6]" />
                </div>

                {tags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 h-6 px-2 text-[14px] font-rooznameh font-bold border leading-none"
                    style={{
                      backgroundColor: currentRectBg,
                      borderColor: isDarkMode ? 'rgba(68,86,184,0.45)' : 'rgba(31,34,117,0.2)',
                      color: isDarkMode ? '#dce3ff' : '#1f2275',
                    }}
                  >
                    <span className="translate-y-[1px]">{tag}</span>
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className={`inline-flex items-center justify-center cursor-pointer transition-colors ${
                        isDarkMode
                          ? 'text-rose-300 hover:text-rose-200'
                          : 'text-[#8a2e56] hover:text-[#681d3e]'
                      }`}
                      aria-label={`حذف برچسب ${tag}`}
                    >
                      <X className="w-3 h-3 stroke-[2.6]" />
                    </button>
                  </span>
                ))}

                {showTagInput ? (
                  <div className="flex items-center gap-1 font-rooznameh">
                    <input
                      type="text"
                      autoFocus
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addTag();
                        }
                      }}
                      placeholder="نام برچسب..."
                      className={`h-6 w-28 px-2 text-[14px] font-rooznameh font-bold border outline-hidden text-right placeholder:text-right ${
                        isDarkMode
                          ? 'bg-[#0b0e24] border-[#4456b8] text-white'
                          : 'bg-white border-[#1f2275]/40 text-[#1f2275]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="h-6 px-2.5 text-white text-[13px] font-rooznameh font-bold cursor-pointer"
                      style={{ backgroundColor: btnSolidBg }}
                    >
                      ثبت
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowTagInput(true)}
                    className="h-6 px-2 flex items-center justify-center cursor-pointer transition-colors border"
                    style={{
                      backgroundColor: currentRectBg,
                      borderColor: isDarkMode ? 'rgba(68,86,184,0.45)' : 'rgba(31,34,117,0.2)',
                      color: isDarkMode ? '#dce3ff' : '#1f2275',
                    }}
                    title="افزودن برچسب"
                  >
                    <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </div>

            {validationError && (
              <div className="px-3 py-2 text-[14.5px] font-rooznameh font-bold bg-rose-500/12 border border-rose-500/45 text-rose-700 dark:text-rose-300">
                {validationError}
              </div>
            )}

            {/* Primary Submit Buttons using Uploaded Goal PNGs (matched calligraphy font scale) */}
            <div className="pt-2">
              {editingHadaf ? (
                <div className="flex items-stretch gap-2 w-full">
                  <button
                    type="submit"
                    className="p-1 transition-all active:scale-[0.99] cursor-pointer flex items-stretch"
                    style={{ flex: '258 1 0%', backgroundColor: btnSolidBg }}
                    aria-label="ذخیره تغییرات هدف"
                  >
                    <div className="w-full h-[50px] border-2 border-white flex items-center justify-center px-2">
                      <img
                        src="/assets/ui/v2/save_goal_changes.png"
                        alt="ذخیره تغییرات هدف"
                        draggable={false}
                        className="h-[37px] sm:h-[39px] w-auto max-w-full object-contain select-none pointer-events-none"
                        style={{ filter: WHITE_INK_FILTER }}
                      />
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleCreateNewFromEdit}
                    className="p-1 transition-all active:scale-[0.99] cursor-pointer flex items-stretch"
                    style={{ flex: '196 1 0%', backgroundColor: btnSolidBg }}
                    aria-label="ایجاد هدف جدید"
                  >
                    <div className="w-full h-[50px] border-2 border-white flex items-center justify-center px-2">
                      <img
                        src="/assets/ui/v2/create_new_goal.png"
                        alt="ایجاد هدف جدید"
                        draggable={false}
                        className="h-[30px] sm:h-[32px] w-auto max-w-full object-contain select-none pointer-events-none"
                        style={{ filter: WHITE_INK_FILTER }}
                      />
                    </div>
                  </button>
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full p-1 transition-all active:scale-[0.99] cursor-pointer"
                  style={{ backgroundColor: btnSolidBg }}
                  aria-label="ایجاد هدف"
                >
                  <div className="w-full h-[50px] border-2 border-white flex items-center justify-center">
                    <img
                      src="/assets/ui/v2/create_goal.png"
                      alt="ایجاد هدف"
                      draggable={false}
                      className="h-[34px] sm:h-[36px] w-auto object-contain select-none pointer-events-none"
                      style={{ filter: WHITE_INK_FILTER }}
                    />
                  </div>
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default CreateGoalModal;
