// صفحه ایجاد، ویرایش و زمان‌بندی کار و وظیفه در برنامه (شامل اسلایدر مدت‌زمان، ساعت عقربه‌ای فارسی و بازه‌های خالی)
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Vazife,
  Arseh,
  Ahammiat,
  Zarorat,
  NamayeKarIcon,
  Barname,
  Amal,
} from '../types';
import { ARSEH_CONFIG, STORY_SEARCH_TASK_ID } from '../data/initialData';
import {
  ZilouTitleSquareIcon,
  renderArsehIcon,
} from './PersianIcons';
import { ZaroratPngIcon, NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';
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
import { MotorBarnamehRizi } from '../services/motorBarnamehRizi';
import {
  WeekDayItem,
  PlanningStripItem,
  toPersianDigits,
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../utils/persianDate';
import {
  ChevronLeft,
  Hash,
  Plus,
  Clock,
  AlertCircle,
  Info,
  Trash2,
  X,
  Lock,
} from 'lucide-react';
import { NamayeIconPicker, renderNamayeKarIcon } from './NamayeIconPicker';
import { getArsehChipLength } from '../utils/arsehTheme';

interface ScheduleOptionsPayload {
  addToSchedule: boolean;
  dateKey: string;
  dateTitle: string;
  targetDates?: { dateKey: string; dateTitle: string }[];
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  parentBarnameId?: string;
}

interface CreateTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTask: (
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions?: ScheduleOptionsPayload
  ) => Vazife;
  onUpdateTask?: (
    vazifeId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>
  ) => Vazife | undefined;
  onAddExistingToSchedule?: (
    vazifeId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: Omit<ScheduleOptionsPayload, 'addToSchedule'>
  ) => void;
  onUpdateScheduledBarname?: (
    barnameId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: Omit<ScheduleOptionsPayload, 'addToSchedule'>
  ) => void;
  onUpdateScheduledAmal?: (
    amalId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: Omit<ScheduleOptionsPayload, 'addToSchedule'>
  ) => void;
  onDeleteTask?: (vazifeId: string) => void;
  editingVazife?: Vazife | null;
  editingBarname?: Barname | null;
  editingAmal?: Amal | null;
  initialFocusSchedule?: boolean;
  allBarnameha?: Barname[];
  allAmalha?: Amal[];
  allVazayef?: Vazife[];
  initialSabet?: boolean;
  initialStartTime?: string;
  initialEndTime?: string;
  activeDateKey?: string;
  activeDateTitle?: string;
  planningDates?: (WeekDayItem | PlanningStripItem)[];
  lockedReplacementSchedule?: {
    barnameId: string;
    dateKey: string;
    dateTitle: string;
    startTime: string;
    endTime: string;
  } | null;
  onAssignReplacement?: (barnameId: string, vazifeId: string) => void;
  isDarkMode?: boolean;
}

// Visual left-to-right columns for the draggable bar: [۰, ۱۵, ۳۰, ۴۵, ۱, ۱.۵, بیشتر..]
const SLIDER_COLUMNS = [
  { label: '۰', minutes: 0 },
  { label: '۱۵', minutes: 15 },
  { label: '۳۰', minutes: 30 },
  { label: '۴۵', minutes: 45 },
  { label: '۱', minutes: 60 },
  { label: '۱.۵', minutes: 90 },
  { label: 'بیشتر..', minutes: -1 },
];

const WEEK_DAYS = [
  'شنبه',
  'یکشنبه',
  'دوشنبه',
  'سه‌شنبه',
  'چهارشنبه',
  'پنجشنبه',
  'جمعه',
];

// Shared icon catalog imported from NamayeIconPicker

type HintKey = 'zarorat' | 'ahammiat' | null;

const HINT_TEXTS: Record<Exclude<HintKey, null>, string> = {
  zarorat:
    'ضرورت کار: میزان فوریت زمانی انجام کار (ضروری، کم ضرورت، غیرضروری)',
  ahammiat:
    'اهمیت کار: میزان ارزش و اولویت کار (با اهمیت، کم اهمیت، بی اهمیت)',
};

const formatDurationPersian = (mins: number): string => {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${toPersianDigits(m)} دقیقه`;
  if (m === 0) return `${toPersianDigits(h)} ساعت`;
  return `${toPersianDigits(h)} ساعت و ${toPersianDigits(m)} دقیقه`;
};

// Track grid uses 6 equal numeric slots (0..5: ۰, ۱۵, ۳۰, ۴۵, ۱, ۱.۵) + 1.35fr slot for بیشتر.. (total = 7.35 units)
const SLIDER_TOTAL_UNITS = 7.35;
const SLIDER_HEAD_PERCENT = (1 / SLIDER_TOTAL_UNITS) * 100; // ~13.6054% (width of 1 numeric column)
const SLIDER_CUSTOM_PERCENT = (1.35 / SLIDER_TOTAL_UNITS) * 100; // ~18.3673% (width of بیشتر..)

// Maps duration preset (0, 15, 30, 45, 60, 90) or custom (بیشتر..) strictly to column boundaries:
// Col 0 (۰): [0 .. colW], Col 1 (۱۵): [colW .. 2*colW], ..., Col 5 (۱.۵): [5*colW .. 6*colW], Col 6 (بیشتر..): [6*colW .. 100%]
const minutesToFillPercent = (mins: number | null, isCustom: boolean): number => {
  if (isCustom) return 100;
  const colW = (1 / SLIDER_TOTAL_UNITS) * 100;
  if (mins === null || mins <= 0) return colW;
  if (mins <= 15) return 2 * colW;
  if (mins <= 30) return 3 * colW;
  if (mins <= 45) return 4 * colW;
  if (mins <= 60) return 5 * colW;
  if (mins <= 90) return 6 * colW;
  return 100;
};

// Maps pointer X fraction (0..1 LTR) strictly step-by-step onto the 7 discrete stops: [۰, ۱۵, ۳۰, ۴۵, ۱, ۱.۵, بیشتر..]
const relXToDuration = (relX: number): { custom: boolean; minutes: number } => {
  const clamped = Math.max(0, Math.min(1, relX));
  const posUnits = clamped * SLIDER_TOTAL_UNITS; // 0 .. 7.35
  if (posUnits >= 6) {
    return { custom: true, minutes: 120 };
  }
  const idx = Math.min(5, Math.max(0, Math.floor(posUnits)));
  const tickMinutes = [0, 15, 30, 45, 60, 90];
  return { custom: false, minutes: tickMinutes[idx] };
};

// انتخاب‌گر ساعت ۱۲ ساعته با صفحه عقربه‌ای فارسی و کلید تغییر ق.ظ / ب.ظ
const PersianTimePicker: React.FC<{
  value: string;
  onChange: (nextTime: string) => void;
  disabled?: boolean;
  isDarkMode?: boolean;
  btnSolidBg: string;
  pickerTitle: string;
}> = ({ value, onChange, disabled = false, isDarkMode = false, btnSolidBg, pickerTitle }) => {
  const [hStr, mStr] = (value || '08:00').split(':');
  const h24 = Math.min(23, Math.max(0, parseInt(hStr, 10) || 0));
  const mins = Math.min(59, Math.max(0, parseInt(mStr, 10) || 0));
  const isPm = h24 >= 12;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;

  const [isClockOpen, setIsClockOpen] = useState(false);
  const [dialMode, setDialMode] = useState<'hour' | 'minute'>('hour');
  const [draftH12, setDraftH12] = useState(h12);
  const [draftMin, setDraftMin] = useState(mins);
  const [draftIsPm, setDraftIsPm] = useState(isPm);
  const dialRef = useRef<HTMLDivElement>(null);
  const isDraggingDialRef = useRef(false);

  const commit = (nextH12: number, nextMin: number, nextIsPm: boolean) => {
    const nextH24 = nextIsPm
      ? nextH12 === 12
        ? 12
        : nextH12 + 12
      : nextH12 === 12
      ? 0
      : nextH12;
    const hh = String(nextH24).padStart(2, '0');
    const mm = String(nextMin).padStart(2, '0');
    onChange(`${hh}:${mm}`);
  };

  const openClockModal = () => {
    if (disabled) return;
    setDraftH12(h12);
    setDraftMin(mins);
    setDraftIsPm(isPm);
    setDialMode('hour');
    setIsClockOpen(true);
  };

  const updateFromPointer = (clientX: number, clientY: number) => {
    if (!dialRef.current) return;
    const rect = dialRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    // Angle in degrees where 12 o'clock is 0 deg, clockwise
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (dialMode === 'hour') {
      const hourStep = Math.round(deg / 30) % 12;
      setDraftH12(hourStep === 0 ? 12 : hourStep);
    } else {
      const minStep = Math.round(deg / 6) % 60;
      setDraftMin(minStep);
    }
  };

  const handleDialPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isDraggingDialRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingDialRef.current) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handleDialPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingDialRef.current) return;
    isDraggingDialRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    updateFromPointer(e.clientX, e.clientY);
    if (dialMode === 'hour') {
      setDialMode('minute');
    }
  };

  const boxClass = isDarkMode
    ? 'bg-[#0b0e24] border-[#4456b8] text-white'
    : 'bg-white border-[#1f2275]/35 text-[#1f2275]';

  const dialNumbers =
    dialMode === 'hour'
      ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
      : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const activeAngleDeg = dialMode === 'hour' ? (draftH12 % 12) * 30 : draftMin * 6;
  const handRad = ((activeAngleDeg - 90) * Math.PI) / 180;
  const dialSize = 224;
  const center = dialSize / 2;
  const radius = 84;
  const handTipX = center + radius * Math.cos(handRad);
  const handTipY = center + radius * Math.sin(handRad);

  return (
    <>
      <div className="flex items-center gap-1 w-full">
        <button
          type="button"
          disabled={disabled}
          onClick={openClockModal}
          dir="ltr"
          className={`flex-1 h-[29px] px-2.5 border flex items-center justify-center font-rooznameh font-bold cursor-pointer transition-colors ${boxClass}`}
          title={pickerTitle}
        >
          <span className="inline-flex items-center gap-1 text-[20px] sm:text-[21px] leading-none translate-y-[1px]">
            <span>{toPersianDigits(String(h12).padStart(2, '0'))}</span>
            <span>:</span>
            <span>{toPersianDigits(String(mins).padStart(2, '0'))}</span>
          </span>
        </button>

        <button
          type="button"
          disabled={disabled}
          onClick={() => commit(h12, mins, !isPm)}
          className={`h-[29px] px-3 border text-[16px] font-rooznameh font-bold cursor-pointer transition-colors shrink-0 flex items-center justify-center ${
            isDarkMode
              ? 'border-[#4456b8] text-white'
              : 'border-[#1f2275]/35 text-white'
          }`}
          style={{ backgroundColor: btnSolidBg }}
          title="تغییر ق.ظ / ب.ظ"
        >
          <span className="inline-block leading-none translate-y-[1px]">
            {isPm ? 'ب.ظ' : 'ق.ظ'}
          </span>
        </button>
      </div>

      {/* Analog Clock Popup Modal (renders in Far_Rooznameh font + ق.ظ/ب.ظ) */}
      {isClockOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0b0e24]/55 flex items-center justify-center p-4"
          onClick={() => setIsClockOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className={`relative w-full max-w-[300px] p-[2px] font-rooznameh overflow-hidden ${
              isDarkMode
                ? 'bg-[#111738] text-white'
                : 'bg-white text-[#1f2275]'
            }`}
            style={{
              boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
            }}
          >
            <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.88)" size={11} />
            <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.88)" size={11} />
            <CarpetCornerBracket position="br" color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP} size={11} />
            <CarpetCornerBracket position="bl" color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP} size={11} />
            {/* Clock Popup Header */}
            <div className="px-4 py-3 text-white" style={{ backgroundColor: btnSolidBg }}>
              <div className="text-[14px] text-white/80 font-bold mb-1 text-right">
                {pickerTitle}
              </div>
              <div className="flex items-center justify-between gap-3">
                <div dir="ltr" className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setDialMode('hour')}
                    className={`px-2 py-0.5 text-[34px] leading-none font-bold cursor-pointer transition-opacity ${
                      dialMode === 'hour' ? 'text-white opacity-100' : 'text-white/55 hover:opacity-85'
                    }`}
                  >
                    <span className="inline-block translate-y-[2px]">
                      {toPersianDigits(String(draftH12).padStart(2, '0'))}
                    </span>
                  </button>
                  <span className="text-[30px] leading-none text-white/75 pb-1">:</span>
                  <button
                    type="button"
                    onClick={() => setDialMode('minute')}
                    className={`px-2 py-0.5 text-[34px] leading-none font-bold cursor-pointer transition-opacity ${
                      dialMode === 'minute' ? 'text-white opacity-100' : 'text-white/55 hover:opacity-85'
                    }`}
                  >
                    <span className="inline-block translate-y-[2px]">
                      {toPersianDigits(String(draftMin).padStart(2, '0'))}
                    </span>
                  </button>
                </div>

                {/* ق.ظ / ب.ظ selector */}
                <div className="flex flex-col gap-1 border border-white/35 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDraftIsPm(false)}
                    className={`px-2.5 py-0.5 text-[14px] font-bold cursor-pointer transition-colors ${
                      !draftIsPm ? 'bg-white text-[#1f2275]' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    ق.ظ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraftIsPm(true)}
                    className={`px-2.5 py-0.5 text-[14px] font-bold cursor-pointer transition-colors ${
                      draftIsPm ? 'bg-white text-[#1f2275]' : 'text-white/75 hover:text-white'
                    }`}
                  >
                    ب.ظ
                  </button>
                </div>
              </div>
            </div>

            {/* Interactive Circular Analog Clock Face */}
            <div className="pt-4 pb-2 flex flex-col items-center">
              <div
                ref={dialRef}
                onPointerDown={handleDialPointerDown}
                onPointerMove={handleDialPointerMove}
                onPointerUp={handleDialPointerUp}
                onPointerCancel={handleDialPointerUp}
                className={`relative rounded-full select-none touch-none cursor-pointer border ${
                  isDarkMode
                    ? 'bg-[#1a2252] border-[#4456b8]'
                    : 'bg-[#dbe1f6]/75 border-[#1f2275]/20'
                }`}
                style={{ width: `${dialSize}px`, height: `${dialSize}px` }}
              >
                {/* Clock hand & center pivot */}
                <svg
                  width={dialSize}
                  height={dialSize}
                  className="absolute inset-0 pointer-events-none"
                >
                  <line
                    x1={center}
                    y1={center}
                    x2={handTipX}
                    y2={handTipY}
                    stroke={btnSolidBg}
                    strokeWidth="2.5"
                  />
                  <circle cx={center} cy={center} r="4.5" fill={btnSolidBg} />
                  <circle cx={handTipX} cy={handTipY} r="17" fill={btnSolidBg} />
                </svg>

                {/* 12 Dial Numbers in Far_Rooznameh */}
                {dialNumbers.map((num, idx) => {
                  const angleDeg = idx * 30;
                  const rad = ((angleDeg - 90) * Math.PI) / 180;
                  const x = center + radius * Math.cos(rad);
                  const y = center + radius * Math.sin(rad);
                  const isActive =
                    dialMode === 'hour' ? draftH12 === num : draftMin === num;

                  return (
                    <span
                      key={num}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 font-rooznameh font-bold pointer-events-none flex items-center justify-center w-8 h-8 ${
                        dialMode === 'hour' ? 'text-[19px]' : 'text-[16.5px]'
                      } ${
                        isActive
                          ? 'text-white'
                          : isDarkMode
                          ? 'text-[#dce3ff]'
                          : 'text-[#1f2275]'
                      }`}
                      style={{ left: `${x}px`, top: `${y}px` }}
                    >
                      <span className="translate-y-[1px]">
                        {dialMode === 'hour'
                          ? toPersianDigits(num)
                          : toPersianDigits(String(num).padStart(2, '0'))}
                      </span>
                    </span>
                  );
                })}
              </div>

              {/* Fine 1-minute stepper when choosing minutes */}
              <div className="mt-2.5 flex items-center gap-2 text-[14px] font-bold">
                <button
                  type="button"
                  onClick={() => {
                    if (dialMode === 'hour') {
                      setDraftH12((prev) => (prev === 1 ? 12 : prev - 1));
                    } else {
                      setDraftMin((prev) => (prev === 0 ? 59 : prev - 1));
                    }
                  }}
                  className={`px-2.5 py-0.5 border cursor-pointer ${boxClass}`}
                >
                  − ۱ {dialMode === 'hour' ? 'ساعت' : 'دقیقه'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (dialMode === 'hour') {
                      setDraftH12((prev) => (prev === 12 ? 1 : prev + 1));
                    } else {
                      setDraftMin((prev) => (prev === 59 ? 0 : prev + 1));
                    }
                  }}
                  className={`px-2.5 py-0.5 border cursor-pointer ${boxClass}`}
                >
                  + ۱ {dialMode === 'hour' ? 'ساعت' : 'دقیقه'}
                </button>
              </div>
            </div>

            {/* Footer Confirm / Cancel */}
            <div
              className={`flex items-center justify-end gap-2 px-3 py-2.5 border-t ${
                isDarkMode ? 'border-[#3344a6]/50' : 'border-[#1f2275]/15'
              }`}
            >
              <button
                type="button"
                onClick={() => setIsClockOpen(false)}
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
                  commit(draftH12, draftMin, draftIsPm);
                  setIsClockOpen(false);
                }}
                className="px-4 py-1 text-[15px] font-bold text-white cursor-pointer"
                style={{ backgroundColor: btnSolidBg }}
              >
                تأیید
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export const CreateTaskModal: React.FC<CreateTaskModalProps> = ({
  isOpen,
  onClose,
  onSaveTask,
  onUpdateTask,
  onAddExistingToSchedule,
  onUpdateScheduledBarname,
  onUpdateScheduledAmal,
  onDeleteTask,
  editingVazife = null,
  editingBarname = null,
  editingAmal = null,
  initialFocusSchedule = false,
  allBarnameha = [],
  allAmalha = [],
  allVazayef = [],
  initialSabet = false,
  initialStartTime,
  initialEndTime,
  activeDateKey = '',
  activeDateTitle = '',
  planningDates = [],
  lockedReplacementSchedule = null,
  onAssignReplacement,
  isDarkMode = false,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const scheduleSectionRef = useRef<HTMLDivElement>(null);
  const sliderTrackRef = useRef<HTMLDivElement>(null);
  const isDraggingSliderRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const hasDraggedRef = useRef<boolean>(false);

  // Saved-task lifecycle tracking inside modal
  const [activeSavedTask, setActiveSavedTask] = useState<Vazife | null>(editingVazife);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);

  // Task definition fields
  const [sabet, setSabet] = useState<boolean>(initialSabet);
  const [selectedArseh, setSelectedArseh] = useState<Arseh | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [namayeKar, setNamayeKar] = useState<NamayeKarIcon>('earth');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const [durationMinutes, setDurationMinutes] = useState<number | null>(null);
  const [isCustomDuration, setIsCustomDuration] = useState<boolean>(false);

  const [tekrar, setTekrar] = useState<'yekbar' | 'bazi_ayam' | 'har_rooz'>('yekbar');
  const [ayamHafte, setAyamHafte] = useState<string[]>([]);

  const [zarorat, setZarorat] = useState<Zarorat | null>(null);
  const [ahammiat, setAhammiat] = useState<Ahammiat | null>(null);

  const [tags, setTags] = useState<string[]>([]);
  const [showTagInput, setShowTagInput] = useState(false);
  const [newTagInput, setNewTagInput] = useState('');

  // Scheduling state ("افزودن کار به برنامه")
  const [targetDateKey, setTargetDateKey] = useState<string>(activeDateKey);
  const [targetDateTitle, setTargetDateTitle] = useState<string>(activeDateTitle);
  const [startTime, setStartTime] = useState<string>(initialStartTime || '08:00');
  const [endTime, setEndTime] = useState<string>(initialEndTime || '08:30');
  const [isSubTaskOfBarname, setIsSubTaskOfBarname] = useState<boolean>(false);
  const [selectedParentBarnameId, setSelectedParentBarnameId] = useState<string>('');

  // Contextual info hint & validation feedback
  const [activeHintKey, setActiveHintKey] = useState<HintKey>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [pendingConfirmAction, setPendingConfirmAction] = useState<
    'delete' | 'save-type-change' | 'save-props-change' | null
  >(null);

  // Sync form state whenever opened or editingVazife changes
  useEffect(() => {
    if (!isOpen) return;

    setPendingConfirmAction(null);
    setActiveHintKey(null);
    setValidationError(null);
    setScheduleError(null);
    setShowIconPicker(false);
    setShowTagInput(false);
    setHasUnsavedChanges(false);

    if (editingVazife) {
      setActiveSavedTask(editingVazife);
      setSabet(lockedReplacementSchedule ? true : editingVazife.sabet);
      setSelectedArseh(editingVazife.arsehKar);
      setTitle(editingVazife.onvan);
      setDescription(editingVazife.tozihat || '');
      setNamayeKar(editingVazife.namayeKar || 'earth');
      const lockedDiff = lockedReplacementSchedule
        ? parseTimeToMinutes(lockedReplacementSchedule.endTime) -
          parseTimeToMinutes(lockedReplacementSchedule.startTime)
        : null;
      const gapDiff =
        !editingBarname && !lockedReplacementSchedule && initialStartTime && initialEndTime
          ? parseTimeToMinutes(initialEndTime) - parseTimeToMinutes(initialStartTime)
          : null;
      const baseDur = editingBarname?.mizanZamanEjra ?? editingVazife.mizanZamanEjra ?? null;
      const dur =
        lockedDiff && lockedDiff > 0
          ? lockedDiff
          : gapDiff && gapDiff > 0 && baseDur && baseDur > 0
          ? Math.min(baseDur, gapDiff)
          : baseDur;
      setDurationMinutes(dur);
      setIsCustomDuration(dur !== null && dur > 0 && ![15, 30, 45, 60, 90].includes(dur));
      setTekrar(editingVazife.tekrar || 'yekbar');
      setAyamHafte(editingVazife.ayamHafte || []);
      setZarorat(editingVazife.zarorat ?? null);
      setAhammiat(editingVazife.ahammiat ?? null);
      setTags(editingVazife.barchasb || []);
    } else {
      const openedFromGap = Boolean(initialStartTime) || Boolean(lockedReplacementSchedule);
      setActiveSavedTask(null);
      setSabet(openedFromGap ? true : initialSabet);
      setSelectedArseh(null);
      setTitle('');
      setDescription('');
      setNamayeKar('earth');
      setTekrar('yekbar');
      setAyamHafte([]);
      setZarorat(null);
      setAhammiat(null);
      setTags([]);

      const slotStart = lockedReplacementSchedule?.startTime || initialStartTime;
      const slotEnd = lockedReplacementSchedule?.endTime || initialEndTime;
      if (slotStart && slotEnd) {
        const diff = parseTimeToMinutes(slotEnd) - parseTimeToMinutes(slotStart);
        if (diff > 0) {
          setDurationMinutes(diff);
          setIsCustomDuration(![15, 30, 45, 60, 90].includes(diff));
        } else {
          setDurationMinutes(null);
          setIsCustomDuration(false);
        }
      } else {
        setDurationMinutes(null);
        setIsCustomDuration(false);
      }
    }

    if (lockedReplacementSchedule) {
      setTargetDateKey(lockedReplacementSchedule.dateKey);
      setTargetDateTitle(lockedReplacementSchedule.dateTitle);
      setStartTime(lockedReplacementSchedule.startTime);
      setEndTime(lockedReplacementSchedule.endTime);
      setIsSubTaskOfBarname(false);
      setSelectedParentBarnameId('');
    } else if (editingBarname) {
      setTargetDateKey(editingBarname.tarikh || activeDateKey);
      setTargetDateTitle(editingBarname.tarikhOnvan || activeDateTitle);
      setStartTime(editingBarname.saatAnjam);
      setEndTime(editingBarname.saatPayan);
      setIsSubTaskOfBarname(false);
      setSelectedParentBarnameId('');
    } else if (editingAmal) {
      setTargetDateKey(editingAmal.tarikh || activeDateKey);
      setTargetDateTitle(editingAmal.tarikhOnvan || activeDateTitle);
      setStartTime('08:00');
      setEndTime('08:30');
      const linkedParentId = editingAmal.shenaseBarnameMortabet || '';
      const hasLinkedParent = Boolean(
        linkedParentId && allBarnameha.some((b) => b.shenaseBarname === linkedParentId)
      );
      setIsSubTaskOfBarname(hasLinkedParent);
      setSelectedParentBarnameId(hasLinkedParent ? linkedParentId : '');
    } else {
      const resolvedDateKey = activeDateKey || planningDates[0]?.key || '';
      const resolvedDateTitle = activeDateTitle || planningDates[0]?.label || '';
      setTargetDateKey(resolvedDateKey);
      setTargetDateTitle(resolvedDateTitle);
      setIsSubTaskOfBarname(false);
      setSelectedParentBarnameId('');

      if (initialStartTime) {
        setStartTime(initialStartTime);
        const sMin = parseTimeToMinutes(initialStartTime);
        if (editingVazife) {
          const gapDiff = initialEndTime ? parseTimeToMinutes(initialEndTime) - sMin : 0;
          const fitDur =
            gapDiff > 0
              ? Math.min(editingVazife.mizanZamanEjra || 30, gapDiff)
              : editingVazife.mizanZamanEjra || 30;
          setEndTime(formatMinutesToTime(Math.min(23 * 60 + 55, sMin + fitDur)));
        } else if (initialEndTime) {
          setEndTime(initialEndTime);
        } else {
          setEndTime(formatMinutesToTime(Math.min(23 * 60 + 55, sMin + 30)));
        }
      } else if (editingVazife?.shenasehVazife === STORY_SEARCH_TASK_ID) {
        const now = new Date();
        const dur = editingVazife.mizanZamanEjra || 15;
        const nowMin = Math.min(23 * 60 + 59 - dur, now.getHours() * 60 + now.getMinutes());
        setStartTime(formatMinutesToTime(nowMin));
        setEndTime(formatMinutesToTime(Math.min(23 * 60 + 59, nowMin + dur)));
      } else {
        const dayBars = allBarnameha.filter((b) => b.tarikh === resolvedDateKey);
        const gaps = MotorBarnamehRizi.mohasebeBazehayeKhali(dayBars, '05:00', '23:30');
        const dur = editingVazife?.mizanZamanEjra || 30;
        const best = MotorBarnamehRizi.yaftanAvalinZamanKhaliMonaseb(gaps, dur);
        if (best) {
          setStartTime(best.shoro);
          setEndTime(formatMinutesToTime(Math.min(23 * 60 + 55, parseTimeToMinutes(best.shoro) + dur)));
        } else {
          setStartTime('08:00');
          setEndTime(formatMinutesToTime(Math.min(23 * 60 + 55, parseTimeToMinutes('08:00') + dur)));
        }
      }
    }

    // هدایت نرم اسکرول به ابتدای فرم یا بخش زمان‌بندی (با پاک‌سازی امن تایمر هنگام بسته شدن)
    const scrollTimer = window.setTimeout(() => {
      if (initialFocusSchedule && scheduleSectionRef.current && scrollContainerRef.current) {
        const container = scrollContainerRef.current;
        const cRect = container.getBoundingClientRect();
        const sRect = scheduleSectionRef.current.getBoundingClientRect();
        container.scrollTo({
          top: Math.max(0, container.scrollTop + (sRect.top - cRect.top)),
          behavior: 'smooth',
        });
      } else if (scrollContainerRef.current) {
        scrollContainerRef.current.scrollTop = 0;
      }
    }, 60);

    return () => {
      window.clearTimeout(scrollTimer);
    };
  }, [
    isOpen,
    editingVazife,
    editingBarname,
    editingAmal,
    lockedReplacementSchedule,
    initialSabet,
    initialStartTime,
    initialEndTime,
    initialFocusSchedule,
    activeDateKey,
    activeDateTitle,
  ]);

  // Helper: marks task fields modified whenever an activeSavedTask already exists
  const markTaskDirty = () => {
    if (validationError) setValidationError(null);
    if (scheduleError) setScheduleError(null);
    if (activeSavedTask) {
      setHasUnsavedChanges(true);
    }
  };

  const isSystemStoryTask = Boolean(
    activeSavedTask?.shenasehVazife === STORY_SEARCH_TASK_ID ||
      editingVazife?.shenasehVazife === STORY_SEARCH_TASK_ID
  );
  const isReplacementLocked = Boolean(lockedReplacementSchedule);
  const isScheduleEnabled =
    Boolean(activeSavedTask) && (!hasUnsavedChanges || isSystemStoryTask);
  const isEditingDirty = Boolean(activeSavedTask) && hasUnsavedChanges;
  const isNewUnsaved = !activeSavedTask;

  // Compute available gaps & timed Barname list dynamically for targetDateKey
  const targetDayBarnameha = useMemo(
    () =>
      allBarnameha
        .filter((b) => b.tarikh === targetDateKey)
        .sort((a, b) => parseTimeToMinutes(a.saatAnjam) - parseTimeToMinutes(b.saatAnjam)),
    [allBarnameha, targetDateKey]
  );

  const vazifeByIdMap = useMemo(() => {
    const map = new Map<string, Vazife>();
    allVazayef.forEach((v) => map.set(v.shenasehVazife, v));
    return map;
  }, [allVazayef]);

  const availableGaps = useMemo(
    () => MotorBarnamehRizi.mohasebeBazehayeKhali(targetDayBarnameha, '05:00', '23:30'),
    [targetDayBarnameha]
  );

  const activePlanningDates = useMemo(
    () => planningDates || [],
    [planningDates]
  );

  // استخراج بازه تاریخ انتخاب‌شده تا تکرارپذیری فقط در همان بازهٔ زمانی انجام شود
  const selectedRangeId = useMemo(() => {
    const match = activePlanningDates.find((d) => d.key === targetDateKey);
    return match && 'rangeId' in match ? match.rangeId : undefined;
  }, [activePlanningDates, targetDateKey]);

  const selectedRangeDates = useMemo(() => {
    if (!selectedRangeId) return activePlanningDates;
    return activePlanningDates.filter((d) => 'rangeId' in d && d.rangeId === selectedRangeId);
  }, [activePlanningDates, selectedRangeId]);

  // شمارش برنامه‌ها، اعمال و زیرمجموعه‌های وابسته برای نمایش در اخطارهای سه حالته و حذف
  const linkedImpacts = useMemo(() => {
    if (!activeSavedTask) {
      return {
        barnameCount: 0,
        directAmalCount: 0,
        subAmalCount: 0,
        replacementCount: 0,
        totalScheduleCount: 0,
        hasAnyLinkedData: false,
      };
    }
    const vid = activeSavedTask.shenasehVazife;
    const linkedBars = allBarnameha.filter((b) => b.shenaseVazife === vid);
    const barIds = new Set(linkedBars.map((b) => b.shenaseBarname));
    const directAmals = allAmalha.filter((a) => a.shenaseVazife === vid).length;
    const subAmals = allAmalha.filter(
      (a) => a.shenaseBarnameMortabet && barIds.has(a.shenaseBarnameMortabet)
    ).length;
    const replacements = allBarnameha.filter((b) => b.shenasehVazifeJaygozin === vid).length;
    const total = linkedBars.length + directAmals + replacements;
    return {
      barnameCount: linkedBars.length,
      directAmalCount: directAmals,
      subAmalCount: subAmals,
      replacementCount: replacements,
      totalScheduleCount: total,
      hasAnyLinkedData: total > 0 || subAmals > 0,
    };
  }, [activeSavedTask, allBarnameha, allAmalha]);

  // Selected target day's Persian weekday name (e.g. "شنبه")
  const selectedTargetDayName = useMemo(() => {
    return activePlanningDates.find((d) => d.key === targetDateKey)?.dayName || '';
  }, [activePlanningDates, targetDateKey]);

  // Repeat day compatibility check
  const isTargetDayCompatibleWithRepeat = useMemo(() => {
    if (tekrar !== 'bazi_ayam') return true;
    if (ayamHafte.length === 0) return false;
    return ayamHafte.includes(selectedTargetDayName);
  }, [tekrar, ayamHafte, selectedTargetDayName]);

  // Check time overlap
  const hasTimeOverlap = useMemo(() => {
    if (!sabet) return false;
    const sMin = parseTimeToMinutes(startTime);
    const eMin = parseTimeToMinutes(endTime);
    if (eMin <= sMin) return false;
    return targetDayBarnameha.some((b) => {
      if (editingBarname && b.shenaseBarname === editingBarname.shenaseBarname) return false;
      const bStart = parseTimeToMinutes(b.saatAnjam);
      const bEnd = parseTimeToMinutes(b.saatPayan);
      return sMin < bEnd && eMin > bStart;
    });
  }, [sabet, startTime, endTime, targetDayBarnameha, editingBarname]);

  if (!isOpen) return null;

  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const currentKatibehBg = isDarkMode ? '#0b0e24' : '#ffffff';
  const unselectedCategoryTextColor = isDarkMode ? '#ffffff' : '#3d4ba8';
  const labelColor = isDarkMode ? 'text-[#dce3ff]' : 'text-[#2b326c]';
  const btnSolidBg = isDarkMode ? '#3344a6' : '#1f2275';
  const disabledRectBg = isDarkMode ? '#1a1e33' : '#e6e8ef';
  const disabledCellBg = isDarkMode ? 'bg-[#0b0e24]/40 text-[#8690b8]' : 'bg-white/55 text-[#8a8fa8]';

  // رندر نماد انتخاب‌شده کار متناسب با رنگ عرصه
  const renderSelectedNamayeIcon = (icon: NamayeKarIcon, className = 'w-5 h-5') =>
    renderNamayeKarIcon(icon, selectedArseh ?? undefined, className);

  const toggleWeekDay = (day: string) => {
    markTaskDirty();
    setAyamHafte((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const applyDurationSelection = (minutes: number, custom: boolean) => {
    if (isReplacementLocked) return;
    markTaskDirty();
    setIsCustomDuration(custom);
    setDurationMinutes(minutes);
    const sMin = parseTimeToMinutes(startTime);
    setEndTime(formatMinutesToTime(sMin + minutes));
  };

  // Interactive step-by-step sliding bar pointer handlers
  const updateSliderFromClientX = (clientX: number) => {
    if (!sabet || isReplacementLocked || !sliderTrackRef.current) return;
    const rect = sliderTrackRef.current.getBoundingClientRect();
    const relX = (clientX - rect.left) / rect.width;
    const { custom, minutes } = relXToDuration(relX);
    if (custom) {
      applyDurationSelection(durationMinutes && durationMinutes > 90 ? durationMinutes : minutes, true);
    } else {
      applyDurationSelection(minutes, false);
    }
  };

  const handleSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sabet || isReplacementLocked) return;
    isDraggingSliderRef.current = true;
    dragStartXRef.current = e.clientX;
    hasDraggedRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sabet || isReplacementLocked || !isDraggingSliderRef.current) return;
    if (Math.abs(e.clientX - dragStartXRef.current) > 4) {
      hasDraggedRef.current = true;
    }
    updateSliderFromClientX(e.clientX);
  };

  const handleSliderPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSliderRef.current) return;
    isDraggingSliderRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    updateSliderFromClientX(e.clientX);
  };

  const handleStartTimeChange = (newStart: string) => {
    if (isReplacementLocked) return;
    setStartTime(newStart);
    const sMin = parseTimeToMinutes(newStart);
    const curDur = durationMinutes || 30;
    const eMin = Math.min(23 * 60 + 55, sMin + curDur);
    setEndTime(formatMinutesToTime(eMin));
    const actualDiff = eMin - sMin;
    if (actualDiff > 0 && actualDiff !== durationMinutes) {
      setDurationMinutes(actualDiff);
      setIsCustomDuration(![15, 30, 45, 60, 90].includes(actualDiff));
    }
  };

  // تغییر ساعت پایان در بخش زمان‌بندی: همگام‌سازی آنی با مدت زمان بالای فرم (بدون فعال‌شدن حالت ویرایش ذخیره‌نشده)
  const handleEndTimeChange = (newEnd: string) => {
    if (isReplacementLocked) return;
    setScheduleError(null);
    setEndTime(newEnd);
    const diff = parseTimeToMinutes(newEnd) - parseTimeToMinutes(startTime);
    if (diff > 0) {
      setDurationMinutes(diff);
      setIsCustomDuration(![15, 30, 45, 60, 90].includes(diff));
    }
  };

  const handleSelectGap = (shoro: string, payan: string) => {
    if (isReplacementLocked) return;
    setScheduleError(null);
    setStartTime(shoro);
    const sMin = parseTimeToMinutes(shoro);
    const gapEndMin = parseTimeToMinutes(payan);
    const wantedEnd = sMin + (durationMinutes || 30);
    const finalEndMin = Math.min(wantedEnd, gapEndMin);
    setEndTime(formatMinutesToTime(finalEndMin));
    const actualDiff = finalEndMin - sMin;
    if (actualDiff > 0) {
      setDurationMinutes(actualDiff);
      setIsCustomDuration(![15, 30, 45, 60, 90].includes(actualDiff));
    }
  };

  const addTag = () => {
    const trimmed = newTagInput.trim().replace(/^#/, '');
    if (trimmed && !tags.includes(trimmed)) {
      markTaskDirty();
      setTags([...tags, trimmed]);
      setNewTagInput('');
      setShowTagInput(false);
    }
  };

  const removeTag = (tagToRemove: string) => {
    markTaskDirty();
    setTags(tags.filter((t) => t !== tagToRemove));
  };

  // Validate required task fields (importance, urgency, description & tags are optional)
  // NOTE: Arseh.Maanvi === 0, so always check === null (never !selectedArseh)
  const validateTaskFields = (): string | null => {
    if (selectedArseh === null) return 'لطفاً عرصه زندگی کار را انتخاب کنید.';
    if (!title.trim()) return 'لطفاً عنوان کار و وظیفه را وارد کنید.';
    if (sabet && (durationMinutes === null || durationMinutes <= 0)) {
      return 'لطفاً مدت زمان مورد نیاز کار را مشخص کنید.';
    }
    if (tekrar === 'bazi_ayam' && ayamHafte.length === 0) {
      return 'لطفاً حداقل یک روز هفته را برای تکرار انتخاب کنید.';
    }
    return null;
  };

  const buildVazifePayload = (): Omit<Vazife, 'shenasehVazife' | 'zamanEijad'> => ({
    onvan: title.trim(),
    tozihat: description.trim() || undefined,
    sabet,
    mizanZamanEjra: sabet ? (durationMinutes ?? 30) : undefined,
    namayeKar,
    arsehKar: selectedArseh!,
    barchasb: tags,
    shekastani: editingVazife?.shekastani ?? false,
    ahammiat: ahammiat ?? undefined,
    zarorat: zarorat ?? undefined,
    tekrar: tekrar || 'yekbar',
    ayamHafte: tekrar === 'bazi_ayam' ? ayamHafte : undefined,
  });

  // اجرای نهایی به‌روزرسانی کار پس از عبور از دستهٔ تغییرات یا تأیید کاربر
  const executeUpdateTask = (payload: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>) => {
    if (!activeSavedTask || !onUpdateTask) return;
    const typeChanged = payload.sabet !== activeSavedTask.sabet;
    const updated = onUpdateTask(activeSavedTask.shenasehVazife, payload);
    if (updated) setActiveSavedTask(updated);
    if (typeChanged) {
      setIsSubTaskOfBarname(false);
      setSelectedParentBarnameId('');
    }
    setHasUnsavedChanges(false);
    setValidationError(null);
    setPendingConfirmAction(null);
  };

  // Clicking "ایجاد کار" (new) OR "ذخیره تغییرات کار" (edit):
  // دسته‌بندی سه‌گانه تغییرات کار:
  // ۱. تغییر نوع کار (زمان‌دار <-> بدون زمان) -> اخطار حذف کامل برنامه‌های مرتبط و کارهای بدون زمان زیرمجموعه
  // ۲. تغییر فقط زمان یا تکرارپذیری -> ذخیره مستقیم بدون اخطار
  // ۳. تغییر سایر مشخصات کار -> اخطار بازتاب تغییر در برنامه‌های مرتبط
  const handlePrimaryTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = validateTaskFields();
    if (err) {
      setValidationError(err);
      return;
    }

    const payload = buildVazifePayload();

    if (activeSavedTask && onUpdateTask) {
      const typeChanged = payload.sabet !== activeSavedTask.sabet;
      const otherPropsChanged =
        payload.onvan !== activeSavedTask.onvan ||
        (payload.tozihat || '') !== (activeSavedTask.tozihat || '') ||
        payload.arsehKar !== activeSavedTask.arsehKar ||
        payload.namayeKar !== activeSavedTask.namayeKar ||
        (payload.ahammiat ?? null) !== (activeSavedTask.ahammiat ?? null) ||
        (payload.zarorat ?? null) !== (activeSavedTask.zarorat ?? null) ||
        JSON.stringify(payload.barchasb || []) !== JSON.stringify(activeSavedTask.barchasb || []);

      if (typeChanged && linkedImpacts.hasAnyLinkedData) {
        setPendingConfirmAction('save-type-change');
        return;
      }

      if (!typeChanged && otherPropsChanged && linkedImpacts.hasAnyLinkedData) {
        setPendingConfirmAction('save-props-change');
        return;
      }

      // دسته دوم (تغییر مدت زمان / تکرارپذیری) یا کار بدون برنامه مرتبط: ذخیره فوری بدون اخطار
      executeUpdateTask(payload);
      return;
    }

    const created = onSaveTask(payload, undefined);
    setActiveSavedTask(created);
    setHasUnsavedChanges(false);
    setValidationError(null);
  };

  // Clicking "ایجاد کار جدید" (left button in dirty edit mode):
  // Saves edited values as a brand-new Vazife, switches activeSavedTask to it, unlocks schedule section!
  const handleCreateNewFromEdit = () => {
    const err = validateTaskFields();
    if (err) {
      setValidationError(err);
      return;
    }

    const payload = buildVazifePayload();
    const created = onSaveTask(payload, undefined);
    setActiveSavedTask(created);
    setHasUnsavedChanges(false);
    setValidationError(null);
  };

  // Clicking "ایجاد برنامه":
  // Validates chosen day compatibility with repeatability, auto-schedules strictly within the selected date range!
  const handleAddToScheduleClick = () => {
    if (!isScheduleEnabled || !activeSavedTask) return;
    if (lockedReplacementSchedule && onAssignReplacement) {
      onAssignReplacement(lockedReplacementSchedule.barnameId, activeSavedTask.shenasehVazife);
      onClose();
      return;
    }
    const effectiveDateKey = targetDateKey || activePlanningDates[0]?.key || '';
    const effectiveDateTitle = targetDateTitle || activePlanningDates[0]?.label || '';
    if (activePlanningDates.length === 0 || !effectiveDateKey) {
      setScheduleError('ابتدا در بخش برنامه‌ریزی یک بازه تاریخ انتخاب کنید.');
      return;
    }

    if (!isTargetDayCompatibleWithRepeat) {
      setScheduleError(
        `روز انتخاب‌شده (${selectedTargetDayName}) در روزهای تکرار این کار (${ayamHafte.join('، ')}) نیست. لطفاً روز سازگار انتخاب کنید.`
      );
      return;
    }

    const sMin = parseTimeToMinutes(startTime);
    const eMin = parseTimeToMinutes(endTime);
    if (sabet && eMin <= sMin) {
      setScheduleError('ساعت پایان باید بعد از ساعت شروع باشد.');
      return;
    }
    if (!sabet && isSubTaskOfBarname && !selectedParentBarnameId) {
      setScheduleError('لطفاً یکی از برنامه‌های زمان‌دار این روز را انتخاب کنید یا گزینه «خیر» را بزنید.');
      return;
    }
    const effectiveDuration =
      sabet && eMin > sMin ? eMin - sMin : durationMinutes || 30;
    const payload = {
      ...buildVazifePayload(),
      mizanZamanEjra: sabet ? effectiveDuration : undefined,
    };

    // تکرارپذیری فقط در روزهای همان بازهٔ زمانی که تاریخ هدف در آن انتخاب شده اعمال می‌شود
    let targetDates: { dateKey: string; dateTitle: string }[];
    if (tekrar === 'bazi_ayam') {
      targetDates = selectedRangeDates
        .filter((d) => ayamHafte.includes(d.dayName))
        .map((d) => ({
          dateKey: d.key,
          dateTitle: d.label,
        }));
    } else if (tekrar === 'har_rooz') {
      targetDates = selectedRangeDates.map((d) => ({
        dateKey: d.key,
        dateTitle: d.label,
      }));
    } else {
      targetDates = [{ dateKey: effectiveDateKey, dateTitle: effectiveDateTitle }];
    }

    const schedOptions = {
      dateKey: effectiveDateKey,
      dateTitle: effectiveDateTitle,
      targetDates,
      startTime: sabet ? startTime : undefined,
      endTime: sabet ? endTime : undefined,
      durationMinutes: sabet ? effectiveDuration : undefined,
      parentBarnameId:
        !sabet && isSubTaskOfBarname && selectedParentBarnameId
          ? selectedParentBarnameId
          : undefined,
    };

    const editingBarnameStillExists =
      editingBarname &&
      allBarnameha.some((b) => b.shenaseBarname === editingBarname.shenaseBarname);
    const editingAmalStillExists =
      editingAmal && allAmalha.some((a) => a.shenaseAmal === editingAmal.shenaseAmal);

    if (
      editingBarname &&
      editingBarnameStillExists &&
      editingVazife &&
      activeSavedTask.shenasehVazife === editingVazife.shenasehVazife &&
      onUpdateScheduledBarname
    ) {
      onUpdateScheduledBarname(editingBarname.shenaseBarname, payload, schedOptions);
    } else if (
      editingAmal &&
      editingAmalStillExists &&
      editingVazife &&
      activeSavedTask.shenasehVazife === editingVazife.shenasehVazife &&
      onUpdateScheduledAmal
    ) {
      onUpdateScheduledAmal(editingAmal.shenaseAmal, payload, schedOptions);
    } else if (onAddExistingToSchedule) {
      onAddExistingToSchedule(activeSavedTask.shenasehVazife, payload, schedOptions);
    }
    onClose();
  };

  const fillPercent = sabet ? minutesToFillPercent(durationMinutes, isCustomDuration) : 0;
  const customHours = Math.floor((durationMinutes || 120) / 60);
  const customMins = (durationMinutes || 120) % 60;

  // Full-width stretched single-line info hint rectangle displayed right underneath the relevant section
  const renderFullWidthInfoHint = (key: Exclude<HintKey, null>) => {
    return (
      <div
        className="relative mt-1.5 w-full h-[30px] px-[11px] flex items-center text-[13.5px] sm:text-[14px] font-rooznameh leading-none whitespace-nowrap overflow-hidden"
        style={{
          backgroundColor: currentRectBg,
          boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
          color: isDarkMode ? '#e4e9ff' : '#1f2275',
        }}
        title={HINT_TEXTS[key]}
      >
        <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
        <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
        <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
        <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
        <span className="truncate pt-[1px] w-full">{HINT_TEXTS[key]}</span>
      </div>
    );
  };

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden select-none font-rooznameh transition-colors ${
        isDarkMode ? 'bg-[#0b0e24] dark-theme text-[#e4e9ff]' : 'bg-white text-[#1f2275]'
      } zilou-canvas`}
      dir="rtl"
    >
      {/* Woven Zilou cotton overlay */}
      <div className="zilou-weave-overlay" aria-hidden="true" />

      {/* Fixed Top Bar: ONLY DoubleBlueLine + Return row ("بازگشت <") stays pinned while scrolling */}
      <div
        className={`relative z-20 w-full shrink-0 px-3 sm:px-4 overflow-visible ${
          isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
        }`}
        style={{ paddingTop: 'var(--zilou-gap, 8px)' }}
      >
        <DoubleBlueLine color={currentLineColor} />

        <div className="flex items-center justify-between pt-2 pb-1 px-1 overflow-visible">
          <div className="flex items-center gap-2">
            {activeSavedTask && (!hasUnsavedChanges || isSystemStoryTask) && (
              <button
                type="button"
                onClick={() => {
                  if (scheduleSectionRef.current && scrollContainerRef.current) {
                    const container = scrollContainerRef.current;
                    const cRect = container.getBoundingClientRect();
                    const sRect = scheduleSectionRef.current.getBoundingClientRect();
                    container.scrollTo({
                      top: Math.max(0, container.scrollTop + (sRect.top - cRect.top)),
                      behavior: 'smooth',
                    });
                  }
                }}
                className={`px-2.5 py-0.5 text-[14px] font-rooznameh font-bold border cursor-pointer transition-colors -translate-y-[2px] ${
                  isDarkMode
                    ? 'border-[#4456b8] text-[#bfcaff] hover:bg-[#181f4a]'
                    : 'border-[#1f2275]/35 text-[#1f2275] bg-[#dbe1f6]/50 hover:bg-[#dbe1f6]'
                }`}
              >
                برو به زمان‌بندی ↓
              </button>
            )}
          </div>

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

      {/* Scrollable Body: Title row ("افزودن کار و وظیفه جدید") scrolls cleanly with content */}
      <form
        onSubmit={handlePrimaryTaskSubmit}
        noValidate
        className="relative z-10 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-3 sm:px-4 pb-6 pt-1 space-y-2.5 text-right font-rooznameh"
      >
        <div ref={scrollContainerRef} className="space-y-[7px]">
          {/* Scrollable Title Row ("افزودن کار و وظیفه جدید" PNG with Zilou square emblem on the right) */}
          <div>
            <div className="flex items-center justify-between px-1 pb-1.5">
              <div className="flex items-center gap-2">
                <ZilouTitleSquareIcon className="w-8 h-8 shrink-0" isDarkMode={isDarkMode} />
                <img
                  src="/assets/ui/add_task_title.png"
                  alt="افزودن کار و وظیفه جدید"
                  draggable={false}
                  className="h-[36px] sm:h-[40px] w-auto object-contain select-none pointer-events-none"
                  style={{ filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER }}
                />
              </div>

              {activeSavedTask && onDeleteTask && !isSystemStoryTask && (
                <button
                  type="button"
                  onClick={() => setPendingConfirmAction('delete')}
                  className="p-1.5 text-rose-600 hover:bg-rose-500/10 transition-colors cursor-pointer"
                  title="حذف این کار و وظیفه"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
            <div className="w-full h-[4px]" style={{ backgroundColor: currentLineColor }} />
          </div>

          <div className="px-[15px] space-y-[7px]">
          {isSystemStoryTask && (
            <div
              className="relative overflow-hidden px-[12px] py-[8px] flex items-start gap-2 text-[13.5px] sm:text-[14px] font-rooznameh leading-snug"
              style={{
                backgroundColor: currentRectBg,
                boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                color: isDarkMode ? '#dce3ff' : '#1f2275',
              }}
            >
              <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
              <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
              <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
              <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
              <Lock className="w-4 h-4 shrink-0 mt-0.5 opacity-80" />
              <span>
                این کار ثابت و غیرقابل‌حذف سامانه است؛ عنوان، توضیحات، دسته، نوع زمان‌دار بودن و برچسب آن ثابت بوده و مدت‌زمان، تکرارپذیری، اهمیت، ضرورت و زمان‌بندی در برنامه قابل تنظیم است.
              </span>
            </div>
          )}

          {/* 1. نوع کار و وظیفه (Exact 2-part subtab rectangle from main header) */}
          <div
            className={
              isReplacementLocked || isSystemStoryTask
                ? 'opacity-70 pointer-events-none select-none'
                : ''
            }
            aria-disabled={isReplacementLocked || isSystemStoryTask}
          >
            <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
              نوع کار و وظیفه:
            </label>
            <div
              className="relative w-full h-[46px] sm:h-[48px] flex items-center justify-between px-2 sm:px-3 overflow-hidden transition-colors"
              style={{ backgroundColor: currentRectBg }}
            >
              <CarpetCornerBracket position="tr" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="tl" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="br" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="bl" color={currentDeepColor} size={11} />

              <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <CarpetDividerNotch
                  orientation="top"
                  color={currentDeepColor}
                  width={15}
                  height={9}
                />
              </div>
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1.5px] h-4 z-10 pointer-events-none opacity-40"
                style={{ backgroundColor: currentDeepColor }}
              />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <CarpetDividerNotch
                  orientation="bottom"
                  color={currentDeepColor}
                  width={15}
                  height={9}
                />
              </div>

              {/* Right: کارها و وظائف زمان دار */}
              <button
                type="button"
                disabled={isReplacementLocked}
                onClick={() => {
                  if (isReplacementLocked) return;
                  markTaskDirty();
                  setSabet(true);
                }}
                className={`relative flex-1 h-full flex flex-col items-center justify-center cursor-pointer transition-all px-2 ${
                  sabet ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                }`}
              >
                <div className="flex items-center justify-center h-7 w-full px-1">
                  <img
                    src="/assets/titles/karha_zaman_dar.png"
                    alt="کارها و وظائف زمان دار"
                    className="h-full w-auto max-h-[28px] max-w-[92%] object-contain select-none pointer-events-none"
                    style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                  />
                </div>
                {sabet && (
                  <div
                    className="w-24 h-[2.5px] mt-0.5"
                    style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                  />
                )}
              </button>

              {/* Left: کارها و وظائف بدون زمان */}
              <button
                type="button"
                disabled={isReplacementLocked}
                onClick={() => {
                  if (isReplacementLocked) return;
                  markTaskDirty();
                  setSabet(false);
                }}
                className={`relative flex-1 h-full flex flex-col items-center justify-center cursor-pointer transition-all px-2 ${
                  !sabet ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                }`}
              >
                <div className="flex items-center justify-center h-7 w-full px-1">
                  <img
                    src="/assets/titles/karha_bedone_zaman.png"
                    alt="کارها و وظائف بدون زمان"
                    className="h-full w-auto max-h-[28px] max-w-[92%] object-contain select-none pointer-events-none"
                    style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                  />
                </div>
                {!sabet && (
                  <div
                    className="w-24 h-[2.5px] mt-0.5"
                    style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                  />
                )}
              </button>
            </div>
          </div>

          {/* 2. توی کدام یک از عرصه های زندگیت میگنجه: */}
          <div
            className={isSystemStoryTask ? 'opacity-70 pointer-events-none select-none' : ''}
            aria-disabled={isSystemStoryTask}
          >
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
                      markTaskDirty();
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

          {/* Double thin horizontal line matching reference right above Title box */}
          <div className="space-y-[3px] py-0" aria-hidden="true">
            <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />
            <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />
          </div>

          {/* 3. عنوان کار و وظیفه (Right-aligned with padding, dark indigo frame) */}
          <div
            className={isSystemStoryTask ? 'opacity-75 pointer-events-none select-none' : ''}
            aria-disabled={isSystemStoryTask}
          >
            <div
              className="w-full p-1.5 flex items-center gap-1.5 rounded-none"
              style={{ backgroundColor: btnSolidBg }}
            >
              {/* Right side: White square icon selector */}
              <button
                type="button"
                disabled={isSystemStoryTask}
                onClick={() => {
                  if (isSystemStoryTask) return;
                  setShowIconPicker(!showIconPicker);
                }}
                className={`w-11 h-11 shrink-0 flex items-center justify-center cursor-pointer transition-transform active:scale-95 ${
                  isDarkMode ? 'bg-[#0b0e24] text-[#dce3ff]' : 'bg-white text-[#1f2275]'
                }`}
                title="تغییر نماد کار"
              >
                {renderSelectedNamayeIcon(namayeKar, 'w-5 h-5 stroke-[2]')}
              </button>

              {/* Left/Main: White-bordered right-aligned input with PNG placeholder when empty */}
              <div className="relative flex-1 h-11 border-2 border-white/95 flex items-center pr-3.5 pl-2.5 overflow-visible">
                {title.length === 0 && (
                  <img
                    src="/assets/ui/v2/onvan_kar.png"
                    alt="عنوان کار و وظیفه"
                    draggable={false}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 h-[27px] sm:h-[29px] w-auto object-contain select-none pointer-events-none opacity-85"
                    style={{ filter: WHITE_INK_FILTER }}
                  />
                )}
                <input
                  type="text"
                  required
                  readOnly={isSystemStoryTask}
                  value={title}
                  onChange={(e) => {
                    if (isSystemStoryTask) return;
                    markTaskDirty();
                    setTitle(e.target.value);
                  }}
                  aria-label="عنوان کار و وظیفه"
                  className="relative z-10 w-full h-auto py-0 bg-transparent text-white font-rooznameh text-[20px] sm:text-[21px] font-bold outline-hidden text-right leading-[1.7] translate-y-[3px]"
                />
              </div>
            </div>

            {/* Diverse Zilou-styled icon picker menu */}
            {showIconPicker && (
              <NamayeIconPicker
                selected={namayeKar}
                onSelect={(iconId) => {
                  markTaskDirty();
                  setNamayeKar(iconId);
                  setShowIconPicker(false);
                }}
                onClose={() => setShowIconPicker(false)}
                isDarkMode={isDarkMode}
              />
            )}
          </div>

          {/* 4. توضیحات کار و وظیفه (هم‌تراز دقیق با کادر توضیحات هدف و ارتفاع ۴۵px با گوشه‌های زیلو) */}
          <div
            className={`relative h-[45px] box-border p-[4px] overflow-hidden ${
              isSystemStoryTask ? 'opacity-75 pointer-events-none select-none' : ''
            }`}
            style={{
              backgroundColor: isDarkMode ? 'rgba(11,14,36,0.85)' : 'rgba(255,255,255,0.85)',
              boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#4456b8' : '#1f2275'}`,
            }}
            aria-disabled={isSystemStoryTask}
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
                readOnly={isSystemStoryTask}
                value={description}
                onChange={(e) => {
                  if (isSystemStoryTask) return;
                  markTaskDirty();
                  setDescription(e.target.value);
                }}
                placeholder="توضیحات کار و وظیفه"
                className={`w-full h-full py-0 bg-transparent font-rooznameh text-[17px] sm:text-[18px] outline-hidden text-right placeholder:text-right leading-normal ${
                  isDarkMode
                    ? 'text-[#eef2ff] placeholder:text-[#9cb0ff]/75'
                    : 'text-[#1f2275] placeholder:text-[#5d6494]'
                }`}
              />
            </div>
          </div>

          {/* 5. چقدر زمان می‌خواد؟ (Always visible! Grayed-out & disabled when !sabet or locked for replacement) */}
          <div
            className={`transition-opacity ${
              !sabet ? 'opacity-50 grayscale' : isReplacementLocked ? 'opacity-70 pointer-events-none select-none' : ''
            }`}
            aria-disabled={!sabet || isReplacementLocked}
          >
            <div
              className="w-full h-[3px] mb-1"
              style={{ backgroundColor: sabet ? currentLineColor : '#b8bccb' }}
            />
            <div className="flex items-center justify-between mb-1">
              <label
                className={`text-[16px] sm:text-[17px] font-bold ${
                  sabet ? labelColor : isDarkMode ? 'text-[#8690b8]' : 'text-[#8a8fa8]'
                }`}
              >
                چقدر زمان می‌خواد؟{isReplacementLocked ? ' (ثابت و هم‌زمان با کار جایگزین)' : ''}
              </label>
              {sabet && durationMinutes !== null && durationMinutes > 0 && (
                <span
                  className={`text-[14px] font-rooznameh font-bold ${
                    isDarkMode ? 'text-[#9db0ff]' : 'text-[#1f2275]'
                  }`}
                >
                  {formatDurationPersian(durationMinutes)}
                </span>
              )}
            </div>

            {/* Interactive draggable rectangle starting centered on ۰, stretching forward across ۱۵..۱.۵ into بیشتر.. */}
            <div
              ref={sliderTrackRef}
              dir="ltr"
              onPointerDown={handleSliderPointerDown}
              onPointerMove={handleSliderPointerMove}
              onPointerUp={handleSliderPointerEnd}
              onPointerCancel={handleSliderPointerEnd}
              className={`relative w-full h-[29px] overflow-hidden select-none ${
                sabet && !isReplacementLocked
                  ? 'cursor-ew-resize touch-none'
                  : 'pointer-events-none cursor-not-allowed'
              }`}
              style={{
                backgroundColor: sabet ? currentRectBg : disabledRectBg,
              }}
            >
              {/* Base labels across 7 columns (6 equal numeric slots + slightly wider بیشتر.. slot) */}
              <div
                className="relative z-10 grid w-full h-full"
                style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr)) 1.35fr' }}
              >
                {SLIDER_COLUMNS.map((col, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-center font-rooznameh font-bold text-[16px] sm:text-[17px] ${
                      sabet
                        ? isDarkMode
                          ? 'text-[#dce3ff]'
                          : 'text-[#2b326c]'
                        : isDarkMode
                        ? 'text-[#7c84a8]'
                        : 'text-[#8e93a8]'
                    }`}
                  >
                    <span>{col.label}</span>
                  </div>
                ))}
              </div>

              {/* Dynamic stretched trail + solid high-contrast head rectangle centered on current selection */}
              {sabet && fillPercent > 0 && (() => {
                const headWidth = isCustomDuration ? SLIDER_CUSTOM_PERCENT : SLIDER_HEAD_PERCENT;
                const trailEnd = Math.max(0, fillPercent - headWidth);
                const headColor = isDarkMode ? '#4b61e6' : btnSolidBg;
                return (
                <div
                  className="absolute inset-0 z-20 pointer-events-none transition-[clip-path] duration-100"
                  style={{
                    background: isDarkMode
                      ? `linear-gradient(to right, rgba(75,97,230,0.16) 0%, rgba(75,97,230,0.44) ${trailEnd}%, ${headColor} ${trailEnd}%, ${headColor} ${fillPercent}%)`
                      : `linear-gradient(to right, rgba(31,34,117,0.16) 0%, rgba(31,34,117,0.46) ${trailEnd}%, ${headColor} ${trailEnd}%, ${headColor} ${fillPercent}%)`,
                    clipPath: `inset(0 ${Math.max(0, 100 - fillPercent)}% 0 0)`,
                  }}
                >
                  <div
                    className="grid w-full h-full"
                    style={{ gridTemplateColumns: 'repeat(6, minmax(0, 1fr)) 1.35fr' }}
                  >
                    {SLIDER_COLUMNS.map((col, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-center font-rooznameh font-bold text-[16px] sm:text-[17px] text-white"
                      >
                        <span>{col.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
                );
              })()}
            </div>

            {/* Custom hours + minutes selector opens once dragged/selected onto "بیشتر.." */}
            {sabet && isCustomDuration && (
              <div
                className="relative overflow-hidden mt-1.5 px-[13px] py-[11px] flex flex-wrap items-center justify-between gap-2 text-[14px] font-rooznameh"
                style={{
                  backgroundColor: currentRectBg,
                  boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={9} />
                <span className={`font-bold ${labelColor}`}>مدت زمان دقیق:</span>
                <div className="flex items-center gap-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const next = Math.max(5, (durationMinutes || 120) - 60);
                        applyDurationSelection(next, true);
                      }}
                      className="w-7 h-7 bg-white/85 text-[#1f2275] font-bold flex items-center justify-center cursor-pointer text-base"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={12}
                      value={customHours}
                      onChange={(e) => {
                        const h = Math.max(0, Math.min(12, Number(e.target.value) || 0));
                        const total = Math.max(5, h * 60 + customMins);
                        applyDurationSelection(total, true);
                      }}
                      className={`w-12 h-7 px-1 border font-bold text-center outline-hidden text-[15px] ${
                        isDarkMode
                          ? 'bg-[#0b0e24] border-[#4456b8] text-white'
                          : 'bg-white border-[#1f2275]/40 text-[#1f2275]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const total = Math.min(720, (durationMinutes || 120) + 60);
                        applyDurationSelection(total, true);
                      }}
                      className="w-7 h-7 bg-white/85 text-[#1f2275] font-bold flex items-center justify-center cursor-pointer text-base"
                    >
                      +
                    </button>
                    <span className={`font-bold ${labelColor}`}>ساعت</span>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        const total = Math.max(5, (durationMinutes || 120) - 5);
                        applyDurationSelection(total, true);
                      }}
                      className="w-7 h-7 bg-white/85 text-[#1f2275] font-bold flex items-center justify-center cursor-pointer text-base"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={55}
                      step={5}
                      value={customMins}
                      onChange={(e) => {
                        const m = Math.max(0, Math.min(55, Number(e.target.value) || 0));
                        const total = Math.max(15, customHours * 60 + m);
                        applyDurationSelection(total, true);
                      }}
                      className={`w-12 h-7 px-1 border font-bold text-center outline-hidden text-[15px] ${
                        isDarkMode
                          ? 'bg-[#0b0e24] border-[#4456b8] text-white'
                          : 'bg-white border-[#1f2275]/40 text-[#1f2275]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const total = Math.min(720, (durationMinutes || 120) + 5);
                        applyDurationSelection(total, true);
                      }}
                      className="w-7 h-7 bg-white/85 text-[#1f2275] font-bold flex items-center justify-center cursor-pointer text-base"
                    >
                      +
                    </button>
                    <span className={`font-bold ${labelColor}`}>دقیقه</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6. تکرار پذیری: */}
          <div>
            <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
            <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
              تکرار پذیری:
            </label>
            <div
              className="grid grid-cols-3 gap-[2px] p-[2px]"
              style={{ backgroundColor: currentRectBg }}
            >
              {[
                { id: 'yekbar' as const, label: 'یکبار' },
                { id: 'bazi_ayam' as const, label: 'بعضی از ایام هفته' },
                { id: 'har_rooz' as const, label: 'هر روز' },
              ].map((opt) => {
                const isSelected = tekrar === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setTekrar(opt.id);
                    }}
                    className={`h-[34px] text-[15px] sm:text-[16px] font-rooznameh font-bold flex items-center justify-center transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-white'
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50 text-[#dce3ff] hover:bg-[#0b0e24]/80'
                        : 'bg-white/60 text-[#2b326c] hover:bg-white'
                    }`}
                    style={isSelected ? { backgroundColor: btnSolidBg } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {tekrar === 'bazi_ayam' && (
              <div
                className="relative overflow-hidden grid grid-cols-7 gap-1 mt-1.5 p-[7px]"
                style={{
                  backgroundColor: currentRectBg,
                  boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
                {WEEK_DAYS.map((day) => {
                  const active = ayamHafte.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => toggleWeekDay(day)}
                      className={`h-[33px] text-[13px] sm:text-[14px] font-rooznameh font-bold flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : isDarkMode
                          ? 'bg-[#0b0e24]/50 text-[#dce3ff]'
                          : 'bg-white/65 text-[#2b326c]'
                      }`}
                      style={active ? { backgroundColor: btnSolidBg } : undefined}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 7. اهمیت کار & ضرورت کار (Side by side; full-width hint rectangle directly below this row) */}
          <div>
            <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
            <div className="grid grid-cols-2 gap-3 items-start">
              {/* Right col: اهمیت کار */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <label className={`text-[16px] sm:text-[17px] font-bold ${labelColor}`}>
                    اهمیت کار :
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveHintKey(activeHintKey === 'ahammiat' ? null : 'ahammiat')
                    }
                    className="text-[#1f2275] dark:text-[#7c92ff] cursor-pointer"
                    title="توضیح"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
                <div
                  className="grid grid-cols-3 gap-[2px] p-[2px]"
                  style={{ backgroundColor: currentRectBg }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setAhammiat(ahammiat === Ahammiat.PorAhammiat ? null : Ahammiat.PorAhammiat);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      ahammiat === Ahammiat.PorAhammiat
                        ? 'text-white'
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50 text-[#dce3ff]'
                        : 'bg-white/65 text-[#2b326c]'
                    }`}
                    style={
                      ahammiat === Ahammiat.PorAhammiat ? { backgroundColor: btnSolidBg } : undefined
                    }
                    title="با اهمیت"
                  >
                    <AlertCircle className="w-5 h-5 stroke-[2.3]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setAhammiat(ahammiat === Ahammiat.KamAhammiat ? null : Ahammiat.KamAhammiat);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      ahammiat === Ahammiat.KamAhammiat
                        ? 'text-white'
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50 text-[#dce3ff]'
                        : 'bg-white/65 text-[#2b326c]'
                    }`}
                    style={
                      ahammiat === Ahammiat.KamAhammiat ? { backgroundColor: btnSolidBg } : undefined
                    }
                    title="کم اهمیت"
                  >
                    <AlertCircle className="w-[17px] h-[17px] stroke-[2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setAhammiat(ahammiat === Ahammiat.BiAhammiat ? null : Ahammiat.BiAhammiat);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      ahammiat === Ahammiat.BiAhammiat
                        ? 'text-white'
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50 text-[#dce3ff]'
                        : 'bg-white/65 text-[#2b326c]'
                    }`}
                    style={
                      ahammiat === Ahammiat.BiAhammiat ? { backgroundColor: btnSolidBg } : undefined
                    }
                    title="بی اهمیت"
                  >
                    <AlertCircle className="w-[14px] h-[14px] stroke-[1.7] opacity-75" />
                  </button>
                </div>
              </div>

              {/* Left col: ضرورت کار (Uploaded PNG icons) */}
              <div>
                <div className="flex items-center gap-1 mb-1">
                  <label className={`text-[16px] sm:text-[17px] font-bold ${labelColor}`}>
                    ضرورت کار :
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setActiveHintKey(activeHintKey === 'zarorat' ? null : 'zarorat')
                    }
                    className="text-[#1f2275] dark:text-[#7c92ff] cursor-pointer"
                    title="توضیح"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
                <div
                  className="grid grid-cols-3 gap-[2px] p-[2px]"
                  style={{ backgroundColor: currentRectBg }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setZarorat(zarorat === Zarorat.Zarori ? null : Zarorat.Zarori);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      zarorat === Zarorat.Zarori
                        ? ''
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50'
                        : 'bg-white/65'
                    }`}
                    style={zarorat === Zarorat.Zarori ? { backgroundColor: btnSolidBg } : undefined}
                    title="ضروری"
                  >
                    <ZaroratPngIcon
                      zarorat={Zarorat.Zarori}
                      tint={zarorat === Zarorat.Zarori || isDarkMode ? 'white' : 'navy'}
                      className="w-4 h-4 sm:w-[17px] sm:h-[17px]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setZarorat(zarorat === Zarorat.KamZarorat ? null : Zarorat.KamZarorat);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      zarorat === Zarorat.KamZarorat
                        ? ''
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50'
                        : 'bg-white/65'
                    }`}
                    style={
                      zarorat === Zarorat.KamZarorat ? { backgroundColor: btnSolidBg } : undefined
                    }
                    title="کم ضرورت"
                  >
                    <ZaroratPngIcon
                      zarorat={Zarorat.KamZarorat}
                      tint={zarorat === Zarorat.KamZarorat || isDarkMode ? 'white' : 'navy'}
                      className="w-4 h-4 sm:w-[17px] sm:h-[17px]"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      markTaskDirty();
                      setZarorat(zarorat === Zarorat.GheyrZarori ? null : Zarorat.GheyrZarori);
                    }}
                    className={`h-[28px] flex items-center justify-center cursor-pointer transition-colors ${
                      zarorat === Zarorat.GheyrZarori
                        ? ''
                        : isDarkMode
                        ? 'bg-[#0b0e24]/50'
                        : 'bg-white/65'
                    }`}
                    style={
                      zarorat === Zarorat.GheyrZarori ? { backgroundColor: btnSolidBg } : undefined
                    }
                    title="غیرضروری"
                  >
                    <ZaroratPngIcon
                      zarorat={Zarorat.GheyrZarori}
                      tint={zarorat === Zarorat.GheyrZarori || isDarkMode ? 'white' : 'navy'}
                      className="w-4 h-4 sm:w-[17px] sm:h-[17px]"
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Full-width stretched hint box directly below Row 7 for ahammiat/zarorat */}
            {(activeHintKey === 'ahammiat' || activeHintKey === 'zarorat') &&
              renderFullWidthInfoHint(activeHintKey)}
          </div>

          {/* 9. برچسب ها: (Sleek, compact, optional tag chips) */}
          <div
            className={isSystemStoryTask ? 'opacity-75 pointer-events-none select-none' : ''}
            aria-disabled={isSystemStoryTask}
          >
            <div className="w-full h-[3px] mb-1" style={{ backgroundColor: currentLineColor }} />
            <label className={`block text-[16px] sm:text-[17px] font-bold mb-1 ${labelColor}`}>
              برچسب‌ها:
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              <div
                className="w-6 h-6 flex items-center justify-center text-white shrink-0"
                style={{ backgroundColor: btnSolidBg }}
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
                  {!isSystemStoryTask && (
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      className={`inline-flex items-center justify-center w-3.5 h-3.5 cursor-pointer transition-colors ${
                        isDarkMode
                          ? 'text-rose-400 hover:text-rose-300'
                          : 'text-[#8a2e56] hover:text-[#6d2042]'
                      }`}
                      title="حذف برچسب"
                    >
                      <X className="w-3 h-3 stroke-[2.6]" />
                    </button>
                  )}
                </span>
              ))}

              {!isSystemStoryTask && (showTagInput ? (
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
              ))}
            </div>
          </div>

          {/* Inline validation prompt if required selections are missing */}
          {validationError && (
            <div
              className="relative overflow-hidden px-[13px] py-[9px] text-[14.5px] font-rooznameh font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300"
              style={{ boxShadow: 'inset 0 0 0 1px rgba(244, 63, 94, 0.45)' }}
            >
              <CarpetCornerBracket position="tr" color="#e11d48" size={7} />
              <CarpetCornerBracket position="tl" color="#e11d48" size={7} />
              <CarpetCornerBracket position="br" color="#e11d48" size={7} />
              <CarpetCornerBracket position="bl" color="#e11d48" size={7} />
              {validationError}
            </div>
          )}

          {/* 10. Create / Save Action Button(s) */}
          {(isNewUnsaved || isEditingDirty) && (
            <div className="pt-1">
              {isEditingDirty ? (
                <div className="flex items-stretch gap-2 w-full">
                  {/* Right (1st in RTL): ذخیره تغییرات کار — proportionally wider */}
                  <button
                    type="submit"
                    className="p-1 transition-all active:scale-[0.99] cursor-pointer flex items-stretch"
                    style={{
                      flex: isSystemStoryTask ? '1 1 0%' : '216 1 0%',
                      backgroundColor: btnSolidBg,
                    }}
                    aria-label="ذخیره تغییرات کار"
                  >
                    <div className="w-full h-[50px] border-2 border-white flex items-center justify-center px-2">
                      <img
                        src="/assets/ui/save_changes.png"
                        alt="ذخیره تغییرات کار"
                        draggable={false}
                        className="h-[34px] sm:h-[36px] w-auto max-w-full object-contain select-none pointer-events-none"
                        style={{ filter: WHITE_INK_FILTER }}
                      />
                    </div>
                  </button>

                  {/* Left (2nd in RTL): ایجاد کار جدید (برای کار ثابت سامانه مخفی می‌شود) */}
                  {!isSystemStoryTask && (
                    <button
                      type="button"
                      onClick={handleCreateNewFromEdit}
                      className="p-1 transition-all active:scale-[0.99] cursor-pointer flex items-stretch"
                      style={{ flex: '157 1 0%', backgroundColor: btnSolidBg }}
                      aria-label="ایجاد کار جدید"
                    >
                      <div className="w-full h-[50px] border-2 border-white flex items-center justify-center px-2">
                        <img
                          src="/assets/ui/create_new_task.png"
                          alt="ایجاد کار جدید"
                          draggable={false}
                          className="h-[31px] sm:h-[33px] w-auto max-w-full object-contain select-none pointer-events-none"
                          style={{ filter: WHITE_INK_FILTER }}
                        />
                      </div>
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="submit"
                  className="w-full p-1 transition-all active:scale-[0.99] cursor-pointer"
                  style={{ backgroundColor: btnSolidBg }}
                  aria-label="ایجاد کار"
                >
                  <div className="w-full h-[50px] border-2 border-white flex items-center justify-center">
                    <img
                      src="/assets/ui/create_task.png"
                      alt="ایجاد کار"
                      draggable={false}
                      className="h-[35px] sm:h-[38px] w-auto object-contain select-none pointer-events-none"
                      style={{ filter: WHITE_INK_FILTER }}
                    />
                  </div>
                </button>
              )}
            </div>
          )}
          </div>

          {/* 11. افزودن کار به برنامه */}
          <div
            ref={scheduleSectionRef}
            id="schedule-section"
            className={`pt-[26px] space-y-[7px] transition-opacity ${
              !isScheduleEnabled ? 'opacity-40 grayscale pointer-events-none select-none' : ''
            }`}
            aria-disabled={!isScheduleEnabled}
          >
            {/* Heading Row */}
            <div className="flex items-center gap-2">
              <ZilouTitleSquareIcon className="w-8 h-8 shrink-0" isDarkMode={isDarkMode} />
              <img
                src="/assets/ui/schedule_title.png"
                alt="افزودن کار به برنامه"
                draggable={false}
                className="h-[36px] sm:h-[40px] w-auto object-contain select-none pointer-events-none"
                style={{ filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER }}
              />
            </div>
            <div className="w-full h-[4px]" style={{ backgroundColor: currentLineColor }} />

            <div className="px-[15px] space-y-[7px]">
            {isReplacementLocked && lockedReplacementSchedule && (
              <div
                className="relative overflow-hidden px-[13px] py-[9px] text-[14px] font-rooznameh font-bold"
                style={{
                  backgroundColor: currentRectBg,
                  boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                  color: isDarkMode ? '#dce3ff' : '#1f2275',
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
                زمان و تاریخ کار جایگزین دقیقاً برابر با برنامه انجام‌نشده (
                {toPersianDigits(lockedReplacementSchedule.startTime)} تا{' '}
                {toPersianDigits(lockedReplacementSchedule.endTime)}) قفل شده و قابل تغییر نیست.
              </div>
            )}

            {/* کی باید انجام بشه؟ (Calendar/date text line removed cleanly) */}
            <div
              className={isReplacementLocked ? 'opacity-65 pointer-events-none select-none' : ''}
              aria-disabled={isReplacementLocked || !isScheduleEnabled}
            >
              <label className={`block text-[16px] sm:text-[17px] font-bold mb-1.5 ${labelColor}`}>
                کی باید انجام بشه؟
              </label>

              {/* Quick day strip for choosing target day (with range dividers) */}
              {activePlanningDates.length === 0 ? (
                <div
                  className="relative overflow-hidden px-[13px] py-[9px] text-[12.5px] font-rooznameh"
                  style={{
                    backgroundColor: currentRectBg,
                    boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                    color: isDarkMode ? '#dce3ff' : '#1f2275',
                  }}
                >
                  <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
                  <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
                  <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
                  <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
                  ابتدا در بخش برنامه‌ریزی (دکمه «بازهٔ برنامه») یک بازهٔ تاریخ انتخاب کنید.
                </div>
              ) : (
                <div
                  className="relative p-[1px] overflow-hidden"
                  style={{
                    backgroundColor: currentRectBg,
                    boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                  }}
                >
                  <CarpetCornerBracket position="tr" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="tl" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="br" color={currentDeepColor} size={8} />
                  <CarpetCornerBracket position="bl" color={currentDeepColor} size={8} />
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1">
                    {activePlanningDates.map((day, idx) => {
                      const active = targetDateKey === day.key;
                      const prev = idx > 0 ? activePlanningDates[idx - 1] : null;
                      const isNewRangeBoundary =
                        'rangeId' in day &&
                        prev &&
                        'rangeId' in prev &&
                        day.rangeId !== prev.rangeId;
                      const dayAllowed =
                        isReplacementLocked ||
                        tekrar !== 'bazi_ayam' ||
                        ayamHafte.includes(day.dayName);

                      return (
                        <React.Fragment key={day.key}>
                          {isNewRangeBoundary && (
                            <div
                              className="w-[2px] h-[22px] shrink-0 opacity-50 mx-0.5 pointer-events-none"
                              style={{ backgroundColor: currentDeepColor }}
                              aria-hidden="true"
                            />
                          )}
                          <button
                            type="button"
                            disabled={!isScheduleEnabled || isReplacementLocked}
                            onClick={() => {
                              if (isReplacementLocked) return;
                              setScheduleError(null);
                              setTargetDateKey(day.key);
                              setTargetDateTitle(day.label);
                              setSelectedParentBarnameId((prevId) => {
                                if (!prevId) return '';
                                const belongsToDay = allBarnameha.some(
                                  (b) => b.shenaseBarname === prevId && b.tarikh === day.key
                                );
                                return belongsToDay ? prevId : '';
                              });
                            }}
                            className={`shrink-0 px-3 py-1.5 text-[15px] font-rooznameh font-bold transition-colors cursor-pointer ${
                              active
                                ? 'text-white'
                                : !dayAllowed
                                ? isDarkMode
                                  ? 'bg-[#0b0e24]/30 text-[#727ba3] opacity-55'
                                  : 'bg-white/45 text-[#8a8fa8] opacity-65'
                                : isDarkMode
                                ? 'bg-[#0b0e24]/50 text-[#dce3ff]'
                                : 'bg-white/75 text-[#2b326c]'
                            }`}
                            style={active ? { backgroundColor: btnSolidBg } : undefined}
                          >
                            {day.dayName} | {toPersianDigits(day.dayNumber)}
                          </button>
                        </React.Fragment>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compatibility / Auto-repeat banner (strictly scoped to the active date range) */}
              {!isReplacementLocked &&
                isScheduleEnabled &&
                tekrar === 'bazi_ayam' &&
                !isTargetDayCompatibleWithRepeat && (
                  <div
                    className="relative overflow-hidden mt-1.5 px-[13px] py-[9px] text-[14.5px] font-rooznameh font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300"
                    style={{ boxShadow: 'inset 0 0 0 1px rgba(244, 63, 94, 0.45)' }}
                  >
                    <CarpetCornerBracket position="tr" color="#e11d48" size={7} />
                    <CarpetCornerBracket position="tl" color="#e11d48" size={7} />
                    <CarpetCornerBracket position="br" color="#e11d48" size={7} />
                    <CarpetCornerBracket position="bl" color="#e11d48" size={7} />
                    روز انتخاب‌شده ({selectedTargetDayName}) با روزهای تکرار کار ({ayamHafte.join('، ') || 'تعیین‌نشده'}) هم‌خوانی ندارد.
                  </div>
                )}

              {!isReplacementLocked &&
                isScheduleEnabled &&
                ((tekrar === 'bazi_ayam' &&
                  isTargetDayCompatibleWithRepeat &&
                  selectedRangeDates.filter((d) => ayamHafte.includes(d.dayName)).length > 1) ||
                  (tekrar === 'har_rooz' && selectedRangeDates.length > 1)) && (
                  <div
                    className="relative overflow-hidden mt-1.5 px-[13px] py-[7px] text-[14px] font-rooznameh"
                    style={{
                      backgroundColor: currentRectBg,
                      boxShadow: `inset 0 0 0 1px ${currentDeepColor}`,
                      color: isDarkMode ? '#dce3ff' : '#1f2275',
                    }}
                  >
                    <CarpetCornerBracket position="tr" color={currentDeepColor} size={7} />
                    <CarpetCornerBracket position="tl" color={currentDeepColor} size={7} />
                    <CarpetCornerBracket position="br" color={currentDeepColor} size={7} />
                    <CarpetCornerBracket position="bl" color={currentDeepColor} size={7} />
                    {tekrar === 'har_rooz'
                      ? `با زدن «ایجاد برنامه»، این کار به‌طور خودکار در تمام ${toPersianDigits(
                          selectedRangeDates.length
                        )} روزِ همین بازهٔ زمانی انتخاب‌شده ثبت می‌شود.`
                      : `با زدن «ایجاد برنامه»، این کار به‌طور خودکار در روزهای انتخاب‌شده (${ayamHafte.join(
                          '، '
                        )}) فقط در همین بازهٔ زمانی ثبت می‌شود.`}
                  </div>
                )}
            </div>

            {/* انتخاب زمان اجرای کار (Always rendered! Grayed-out & disabled when !sabet or locked for replacement) */}
            <div
              className={`space-y-1.5 transition-opacity ${
                !sabet
                  ? 'opacity-45 grayscale pointer-events-none select-none'
                  : isReplacementLocked
                  ? 'opacity-65 pointer-events-none select-none'
                  : ''
              }`}
              aria-disabled={!sabet || !isScheduleEnabled || isReplacementLocked}
            >
              <div
                className="w-full h-[3px]"
                style={{ backgroundColor: sabet ? currentLineColor : '#b8bccb' }}
              />
              <label
                className={`block text-[16px] sm:text-[17px] font-bold ${
                  sabet ? labelColor : isDarkMode ? 'text-[#8690b8]' : 'text-[#8a8fa8]'
                }`}
              >
                زمان اجرای کار (انتخاب از بازه‌های خالی یا ساعت دلخواه):
              </label>

              {/* بازه‌های خالی در کادر کشویی افقی هم‌شکل کادر تاریخ‌ها */}
              {!isReplacementLocked && availableGaps.length > 0 && (
                <div
                  className="relative p-[1px] overflow-hidden"
                  style={{
                    backgroundColor: sabet ? currentRectBg : disabledRectBg,
                    boxShadow: `inset 0 0 0 1px ${
                      sabet
                        ? currentDeepColor
                        : isDarkMode
                        ? 'rgba(134,144,184,0.35)'
                        : 'rgba(138,143,168,0.45)'
                    }`,
                  }}
                >
                  <CarpetCornerBracket
                    position="tr"
                    color={sabet ? currentDeepColor : '#8a8fa8'}
                    size={8}
                  />
                  <CarpetCornerBracket
                    position="tl"
                    color={sabet ? currentDeepColor : '#8a8fa8'}
                    size={8}
                  />
                  <CarpetCornerBracket
                    position="br"
                    color={sabet ? currentDeepColor : '#8a8fa8'}
                    size={8}
                  />
                  <CarpetCornerBracket
                    position="bl"
                    color={sabet ? currentDeepColor : '#8a8fa8'}
                    size={8}
                  />
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar p-1">
                    {availableGaps.map((gap) => {
                      const isPicked = sabet && startTime === gap.shoro;
                      return (
                        <button
                          key={`${gap.shoro}-${gap.payan}`}
                          type="button"
                          disabled={!sabet || !isScheduleEnabled}
                          onClick={() => handleSelectGap(gap.shoro, gap.payan)}
                          className={`shrink-0 whitespace-nowrap h-[30px] px-2.5 font-rooznameh font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                            isPicked
                              ? 'text-white'
                              : isDarkMode
                              ? 'bg-[#0b0e24]/50 text-[#dce3ff] hover:bg-[#0b0e24]/80'
                              : 'bg-white/75 text-[#2b326c] hover:bg-white'
                          }`}
                          style={isPicked ? { backgroundColor: btnSolidBg } : undefined}
                        >
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span className="text-[17px] sm:text-[18px] leading-none translate-y-[1.5px]">
                            {toPersianDigits(gap.shoro)} تا {toPersianDigits(gap.payan)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* کادر ساعت‌های دلخواه با حاشیه استاندارد ۴px (پایین/چپ/راست) و ۵px تا بالای فونت */}
              <div
                className="relative overflow-hidden grid grid-cols-2 gap-1.5 pt-[6px] pb-[5px] px-[5px]"
                style={{
                  backgroundColor: sabet ? currentRectBg : disabledRectBg,
                  boxShadow: `inset 0 0 0 1px ${
                    sabet
                      ? currentDeepColor
                      : isDarkMode
                      ? 'rgba(134,144,184,0.35)'
                      : 'rgba(138,143,168,0.45)'
                  }`,
                }}
              >
                <CarpetCornerBracket
                  position="tr"
                  color={sabet ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="tl"
                  color={sabet ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="br"
                  color={sabet ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="bl"
                  color={sabet ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <div>
                  <span className={`block text-[14.5px] font-bold leading-none mb-[3px] ${labelColor}`}>
                    ساعت شروع:
                  </span>
                  <PersianTimePicker
                    value={startTime}
                    onChange={handleStartTimeChange}
                    disabled={!sabet || !isScheduleEnabled || isReplacementLocked}
                    isDarkMode={isDarkMode}
                    btnSolidBg={btnSolidBg}
                    pickerTitle="انتخاب ساعت شروع"
                  />
                </div>
                <div>
                  <span className={`block text-[14.5px] font-bold leading-none mb-[3px] ${labelColor}`}>
                    ساعت پایان:
                  </span>
                  <PersianTimePicker
                    value={endTime}
                    onChange={handleEndTimeChange}
                    disabled={!sabet || !isScheduleEnabled || isReplacementLocked}
                    isDarkMode={isDarkMode}
                    btnSolidBg={btnSolidBg}
                    pickerTitle="انتخاب ساعت پایان"
                  />
                </div>
              </div>

              {sabet && !isReplacementLocked && hasTimeOverlap && (
                <div
                  className="relative overflow-hidden px-[13px] py-[7px] bg-amber-500/15 text-[14px] font-rooznameh font-bold text-amber-800 dark:text-amber-300"
                  style={{ boxShadow: 'inset 0 0 0 1px rgba(245, 158, 11, 0.4)' }}
                >
                  <CarpetCornerBracket position="tr" color="#d97706" size={7} />
                  <CarpetCornerBracket position="tl" color="#d97706" size={7} />
                  <CarpetCornerBracket position="br" color="#d97706" size={7} />
                  <CarpetCornerBracket position="bl" color="#d97706" size={7} />
                  توجه: این بازه زمانی با یکی از برنامه‌های ثبت‌شده این روز هم‌پوشانی دارد.
                </div>
              )}
            </div>

            {/* کارهای بدون زمانِ زیرمجموعه کار زمان‌دار (فقط برای کارهای بدون زمان فعال است) */}
            <div
              className={`space-y-1.5 transition-opacity ${
                sabet || isReplacementLocked
                  ? 'opacity-45 grayscale pointer-events-none select-none'
                  : ''
              }`}
              aria-disabled={sabet || isReplacementLocked || !isScheduleEnabled}
            >
              <div
                className="w-full h-[3px]"
                style={{ backgroundColor: !sabet && !isReplacementLocked ? currentLineColor : '#b8bccb' }}
              />
              <label
                className={`block text-[16px] sm:text-[17px] font-bold ${
                  !sabet && !isReplacementLocked
                    ? labelColor
                    : isDarkMode
                    ? 'text-[#8690b8]'
                    : 'text-[#8a8fa8]'
                }`}
              >
                آیا این کار زیر مجموعه برنامه زمان داری هست؟
              </label>

              {/* مستطیل انتخاب خیر / بله (پیش‌فرض: خیر) */}
              <div
                className="relative overflow-hidden grid grid-cols-2 gap-[2px] p-[3px]"
                style={{
                  backgroundColor: !sabet && !isReplacementLocked ? currentRectBg : disabledRectBg,
                  boxShadow: `inset 0 0 0 1px ${
                    !sabet && !isReplacementLocked
                      ? currentDeepColor
                      : isDarkMode
                      ? 'rgba(134,144,184,0.35)'
                      : 'rgba(138,143,168,0.45)'
                  }`,
                }}
              >
                <CarpetCornerBracket
                  position="tr"
                  color={!sabet && !isReplacementLocked ? currentDeepColor : '#8a8fa8'}
                  size={7}
                />
                <CarpetCornerBracket
                  position="tl"
                  color={!sabet && !isReplacementLocked ? currentDeepColor : '#8a8fa8'}
                  size={7}
                />
                <CarpetCornerBracket
                  position="br"
                  color={!sabet && !isReplacementLocked ? currentDeepColor : '#8a8fa8'}
                  size={7}
                />
                <CarpetCornerBracket
                  position="bl"
                  color={!sabet && !isReplacementLocked ? currentDeepColor : '#8a8fa8'}
                  size={7}
                />
                {[
                  { value: false, label: 'خیر' },
                  { value: true, label: 'بله' },
                ].map((opt) => {
                  const active = !sabet && isSubTaskOfBarname === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      disabled={sabet || isReplacementLocked || !isScheduleEnabled}
                      onClick={() => {
                        setScheduleError(null);
                        setIsSubTaskOfBarname(opt.value);
                        if (!opt.value) {
                          setSelectedParentBarnameId('');
                        }
                      }}
                      className={`h-[34px] text-[15px] sm:text-[16px] font-rooznameh font-bold flex items-center justify-center transition-colors cursor-pointer ${
                        active
                          ? 'text-white'
                          : isDarkMode
                          ? 'bg-[#0b0e24]/50 text-[#dce3ff] hover:bg-[#0b0e24]/80'
                          : 'bg-white/65 text-[#2b326c] hover:bg-white'
                      }`}
                      style={active ? { backgroundColor: btnSolidBg } : undefined}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {/* مستطیل کشویی افقی برنامه‌های زمان‌دار روز انتخابی (فقط با انتخاب «بله» فعال می‌شود) */}
              <div
                className={`relative overflow-hidden p-[7px] transition-opacity ${
                  sabet || isReplacementLocked || !isSubTaskOfBarname
                    ? 'opacity-50 pointer-events-none select-none'
                    : ''
                }`}
                style={{
                  backgroundColor:
                    !sabet && !isReplacementLocked && isSubTaskOfBarname
                      ? currentRectBg
                      : disabledRectBg,
                  boxShadow: `inset 0 0 0 1px ${
                    !sabet && !isReplacementLocked && isSubTaskOfBarname
                      ? currentDeepColor
                      : isDarkMode
                      ? 'rgba(134,144,184,0.35)'
                      : 'rgba(138,143,168,0.45)'
                  }`,
                }}
              >
                <CarpetCornerBracket
                  position="tr"
                  color={!sabet && isSubTaskOfBarname ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="tl"
                  color={!sabet && isSubTaskOfBarname ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="br"
                  color={!sabet && isSubTaskOfBarname ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />
                <CarpetCornerBracket
                  position="bl"
                  color={!sabet && isSubTaskOfBarname ? currentDeepColor : '#8a8fa8'}
                  size={8}
                />

                {targetDayBarnameha.length === 0 ? (
                  <div
                    className={`h-[34px] flex items-center justify-center text-[13.5px] font-rooznameh font-bold ${
                      isDarkMode ? 'text-[#9aa6d8]' : 'text-[#5b6296]'
                    }`}
                  >
                    در این روز برنامه زمان‌داری ثبت نشده است.
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-1">
                    {targetDayBarnameha.map((b) => {
                      const v = vazifeByIdMap.get(b.shenaseVazife);
                      if (!v) return null;
                      const isPicked = selectedParentBarnameId === b.shenaseBarname;
                      return (
                        <button
                          key={b.shenaseBarname}
                          type="button"
                          disabled={sabet || isReplacementLocked || !isSubTaskOfBarname || !isScheduleEnabled}
                          onClick={() => {
                            setScheduleError(null);
                            setSelectedParentBarnameId(b.shenaseBarname);
                          }}
                          className={`shrink-0 h-[34px] px-2.5 flex items-center gap-1.5 font-rooznameh font-bold border transition-colors cursor-pointer ${
                            isPicked
                              ? 'text-white border-transparent'
                              : isDarkMode
                              ? 'bg-[#0b0e24]/60 text-[#dce3ff] border-[#4456b8]/45 hover:bg-[#181f4a]'
                              : 'bg-white/80 text-[#1f2275] border-[#1f2275]/20 hover:bg-white'
                          }`}
                          style={isPicked ? { backgroundColor: btnSolidBg } : undefined}
                        >
                          <span className="shrink-0">
                            {renderNamayeKarIcon(
                              v.namayeKar,
                              v.arsehKar,
                              `w-3.5 h-3.5 ${isPicked ? 'text-white' : ''}`
                            )}
                          </span>
                          <span className="text-[14.5px] whitespace-nowrap translate-y-[1px]">
                            {toPersianDigits(v.onvan)}
                          </span>
                          <span
                            className={`text-[12.5px] whitespace-nowrap translate-y-[1px] ${
                              isPicked ? 'text-white/85' : 'opacity-70'
                            }`}
                          >
                            ({toPersianDigits(b.saatAnjam)} تا {toPersianDigits(b.saatPayan)})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {scheduleError && (
              <div
                className="relative overflow-hidden px-[13px] py-[9px] text-[14.5px] font-rooznameh font-bold bg-rose-500/12 text-rose-700 dark:text-rose-300"
                style={{ boxShadow: 'inset 0 0 0 1px rgba(244, 63, 94, 0.45)' }}
              >
                <CarpetCornerBracket position="tr" color="#e11d48" size={7} />
                <CarpetCornerBracket position="tl" color="#e11d48" size={7} />
                <CarpetCornerBracket position="br" color="#e11d48" size={7} />
                <CarpetCornerBracket position="bl" color="#e11d48" size={7} />
                {scheduleError}
              </div>
            )}

            {/* Button to add directly to schedule ("ایجاد برنامه" PNG) */}
            <div className="pt-1 pb-2">
              <button
                type="button"
                disabled={!isScheduleEnabled}
                onClick={handleAddToScheduleClick}
                className="w-full p-1 transition-all active:scale-[0.99] cursor-pointer"
                style={{ backgroundColor: btnSolidBg }}
                aria-label="ایجاد برنامه"
              >
                <div className="w-full h-[50px] border-2 border-white flex items-center justify-center">
                  <img
                    src="/assets/ui/create_schedule.png"
                    alt="ایجاد برنامه"
                    draggable={false}
                    className="h-[34px] sm:h-[36px] w-auto object-contain select-none pointer-events-none"
                    style={{ filter: WHITE_INK_FILTER }}
                  />
                </div>
              </button>
            </div>
            </div>
          </div>
        </div>
      </form>

      {/* پنجره اخطار و تأیید فرایندی (حذف کار / تغییر نوع کار / تغییر مشخصات کار) */}
      {pendingConfirmAction && activeSavedTask && (
        <div
          className="fixed inset-0 z-50 bg-[#0b0e24]/60 flex items-center justify-center p-4"
          onClick={() => setPendingConfirmAction(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            dir="rtl"
            className={`relative w-full max-w-[350px] p-[2px] font-rooznameh overflow-hidden ${
              isDarkMode
                ? 'bg-[#111738] text-white'
                : 'bg-white text-[#1f2275]'
            }`}
            style={{
              boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
            }}
          >
            <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.9)" size={10} />
            <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.9)" size={10} />
            <CarpetCornerBracket
              position="br"
              color={pendingConfirmAction === 'save-props-change' ? currentDeepColor : '#9f1239'}
              size={10}
            />
            <CarpetCornerBracket
              position="bl"
              color={pendingConfirmAction === 'save-props-change' ? currentDeepColor : '#9f1239'}
              size={10}
            />

            <div
              className="px-4 py-2.5 text-white flex items-center justify-between gap-2"
              style={{
                backgroundColor:
                  pendingConfirmAction === 'save-props-change' ? btnSolidBg : '#9f1239',
              }}
            >
              <span className="text-[17px] font-bold leading-none translate-y-[1px]">
                {pendingConfirmAction === 'delete'
                  ? 'هشدار حذف کار و وظیفه'
                  : pendingConfirmAction === 'save-type-change'
                  ? 'هشدار تغییر نوع کار و وظیفه'
                  : 'اعمال تغییرات در برنامه‌ها'}
              </span>
              <button
                type="button"
                onClick={() => setPendingConfirmAction(null)}
                className="w-7 h-7 flex items-center justify-center bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                aria-label="بستن"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-[15px] leading-[1.7] text-right">
              {pendingConfirmAction === 'delete' && (
                <>
                  <p className="font-bold">
                    آیا از حذف کار «{toPersianDigits(activeSavedTask.onvan)}» اطمینان دارید؟
                  </p>
                  <p className="text-[14px] opacity-90">
                    با حذف این کار،{' '}
                    <span className="font-bold text-rose-600 dark:text-rose-300">
                      تمام برنامه‌های مرتبط با آن در تمامی روزها
                      {linkedImpacts.hasAnyLinkedData &&
                        ` (${toPersianDigits(
                          linkedImpacts.barnameCount + linkedImpacts.directAmalCount
                        )} برنامه/عمل)`}
                      ، حتی کارهای بدون زمانِ زیرمجموعه برنامه‌های زمان‌دار آن
                      {linkedImpacts.subAmalCount > 0 &&
                        ` (${toPersianDigits(linkedImpacts.subAmalCount)} زیرمجموعه)`}
                      ، جایگزینی‌ها و تمامی داده‌ها و محاسبه‌های مرتبط
                    </span>{' '}
                    به‌طور کامل حذف خواهند شد.
                  </p>
                </>
              )}

              {pendingConfirmAction === 'save-type-change' && (
                <>
                  <p className="font-bold">
                    نوع کار از «{activeSavedTask.sabet ? 'زمان‌دار' : 'بدون زمان'}» به «
                    {sabet ? 'زمان‌دار' : 'بدون زمان'}» تغییر کرده است.
                  </p>
                  <p className="text-[14px] opacity-90">
                    در صورت ذخیره این تغییر، به‌دلیل تغییر ماهیت کار،{' '}
                    <span className="font-bold text-rose-600 dark:text-rose-300">
                      تمامی برنامه‌های قبلی این کار (
                      {toPersianDigits(
                        linkedImpacts.barnameCount + linkedImpacts.directAmalCount
                      )}{' '}
                      مورد)
                      {linkedImpacts.subAmalCount > 0 &&
                        `، کارهای بدون زمانِ زیرمجموعه آن‌ها (${toPersianDigits(
                          linkedImpacts.subAmalCount
                        )} مورد)`}
                      {' '}و تمام محاسبه‌ها و یادداشت‌های وضعیتشان
                    </span>{' '}
                    به‌طور کامل حذف می‌شوند.
                  </p>
                </>
              )}

              {pendingConfirmAction === 'save-props-change' && (
                <>
                  <p className="font-bold">
                    تغییرات مشخصات در برنامه‌های ثبت‌شده نیز اعمال می‌شود:
                  </p>
                  <p className="text-[14px] opacity-90">
                    این کار دارای{' '}
                    <span className="font-bold">
                      {toPersianDigits(
                        linkedImpacts.barnameCount + linkedImpacts.directAmalCount
                      )}
                    </span>{' '}
                    برنامهٔ ثبت‌شده در روزهای مختلف است. با ذخیره تغییرات، عنوان، توضیحات، عرصه، نماد و سایر مشخصات جدید در تمامی برنامه‌های زیرمجموعه این کار نیز به‌روزرسانی می‌شوند.
                  </p>
                </>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPendingConfirmAction(null)}
                  className={`px-3.5 py-1.5 text-[15px] font-bold border cursor-pointer ${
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
                    if (pendingConfirmAction === 'delete') {
                      onDeleteTask?.(activeSavedTask.shenasehVazife);
                      setPendingConfirmAction(null);
                      onClose();
                      return;
                    }
                    const payload = buildVazifePayload();
                    executeUpdateTask(payload);
                  }}
                  className="px-4 py-1.5 text-[15px] font-bold text-white cursor-pointer"
                  style={{
                    backgroundColor:
                      pendingConfirmAction === 'save-props-change' ? btnSolidBg : '#9f1239',
                  }}
                >
                  {pendingConfirmAction === 'delete'
                    ? 'تأیید و حذف کامل'
                    : pendingConfirmAction === 'save-type-change'
                    ? 'تأیید، حذف برنامه‌های قبلی و ذخیره'
                    : 'تأیید و ذخیره تغییرات'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateTaskModal;
