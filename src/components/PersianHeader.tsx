import React, { useEffect, useRef } from 'react';
import { Search, Moon, Sun, ChevronDown, User } from 'lucide-react';
import { Arseh, GoalHorizon, JenseRevayatType, StoryCategory, StorySourceFilterOption } from '../types';
import { ARSEH_CONFIG } from '../data/initialData';
import { WeekDayItem, PlanningStripItem, toPersianDigits } from '../utils/persianDate';
import { renderArsehIcon, StoryFilterIcon } from './PersianIcons';
import { BeytShape } from './BeytShape';
import { PersianKatibehNotch } from './PersianKatibehNotch';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';
import {
  getArsehChipLength,
  getArsehColor,
  getChipTintPair,
  getMasajedSpectrumColor,
  getStorySourceRandomColor,
  STORY_CATEGORY_BADGE_COLORS,
  STORY_CATEGORY_BADGE_GLOWS,
  STORY_GENRE_CONFIG,
  STORY_GENRE_MAP,
} from '../utils/arsehTheme';
import type { MainTabType } from './BottomNav';

export type StoryFilterDropdownMode = 'none' | 'source' | 'arseh' | 'genre' | 'all';

// پالت دقیق حالت روز منطبق با طرح زیلوی میبد
export const COLOR_RECT_BG = '#dbe1f6'; // آبی بنفش کم‌رنگ برای مستطیل‌ها
export const COLOR_LINE = '#dbe1f6'; // خطوط دقیقاً همرنگ مستطیل‌ها
export const COLOR_DEEP = '#1f2275'; // آبی بنفش پررنگ برای المان‌های فعال، حاشیه‌ها و نمادها

// پالت تم شب کویر میبد با تفکیک رنگی شفاف
export const COLOR_RECT_BG_DARK = '#181f4a';
export const COLOR_LINE_DARK = '#181f4a';
export const COLOR_DEEP_DARK = '#4456b8';

// ابعاد ثابت کتیبه‌های کوچک در نوار بالا و نوار پایین
export const KATIBEH_WIDTH = 37.5;
export const KATIBEH_HEIGHT = 52.5;

// لیست افق‌های زمانی بخش نظام اهداف
const GOAL_HORIZONS: { id: GoalHorizon; label: string; pngSrc: string }[] = [
  { id: 'long', label: 'بلند مدت', pngSrc: '/assets/ui/v2/horizon_long.png' },
  { id: 'mid', label: 'میان مدت', pngSrc: '/assets/ui/v2/horizon_mid.png' },
  { id: 'short', label: 'کوتاه مدت', pngSrc: '/assets/ui/v2/horizon_short.png' },
];

// دسته‌بندی‌های بخش روایت‌ها همراه با رنگ نشان نوتیف تعداد روایت جدید
const STORY_TABS: {
  id: StoryCategory;
  label: string;
  pngSrc: string;
  badgeColor: string;
  badgeGlow: string;
}[] = [
  {
    id: 'emam',
    label: 'روایت امام',
    pngSrc: '/assets/ui/v2/story_emam.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.emam,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.emam,
  },
  {
    id: 'masajed',
    label: 'روایت شبکه مساجد',
    pngSrc: '/assets/ui/v2/story_masajed.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.masajed,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.masajed,
  },
  {
    id: 'asatid',
    label: 'روایت اساتید',
    pngSrc: '/assets/ui/v2/story_asatid.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.asatid,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.asatid,
  },
  {
    id: 'khanevadeh',
    label: 'روایت خانواده',
    pngSrc: '/assets/ui/v2/story_khanevadeh.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.khanevadeh,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.khanevadeh,
  },
  {
    id: 'baradaran',
    label: 'روایت برادران',
    pngSrc: '/assets/ui/v2/story_baradaran.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.baradaran,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.baradaran,
  },
  {
    id: 'followers',
    label: 'روایت دنبال کنندگان',
    pngSrc: '/assets/ui/v2/story_followers.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.followers,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.followers,
  },
  {
    id: 'harekat',
    label: 'روایت حرکت',
    pngSrc: '/assets/ui/v2/story_harekat.png',
    badgeColor: STORY_CATEGORY_BADGE_COLORS.harekat,
    badgeGlow: STORY_CATEGORY_BADGE_GLOWS.harekat,
  },
];

// مشخصات ورودی هدر اصلی برنامه
interface PersianHeaderProps {
  currentMainTab: MainTabType;
  activeSubTabSabet: boolean; // true = زمان‌دار, false = بدون زمان
  onSubTabChange: (sabet: boolean) => void;
  activeGoalHorizon?: GoalHorizon | 'all';
  onGoalHorizonChange?: (horizon: GoalHorizon | 'all') => void;
  activeStoryCategory?: StoryCategory;
  onStoryCategoryChange?: (category: StoryCategory) => void;
  storyUnreadCounts?: Partial<Record<StoryCategory, number>>;
  onOpenSearch: () => void;
  selectedArseh?: Arseh | 'all';
  onSelectArseh?: (arseh: Arseh | 'all') => void;
  selectedStoryArsehs?: Arseh[];
  onToggleStoryArseh?: (arseh: Arseh | 'all') => void;
  selectedStoryGenres?: JenseRevayatType[];
  onToggleStoryGenre?: (genre: JenseRevayatType | 'all') => void;
  selectedStorySources?: string[];
  onToggleStorySource?: (sourceId: string | 'all') => void;
  storySourceFilterTitle?: string;
  storySourceFilterDescription?: string;
  storySourceOptions?: StorySourceFilterOption[];
  storySourceChipDefaultLabel?: string;
  storyFilterDropdownMode?: StoryFilterDropdownMode;
  onStoryFilterDropdownModeChange?: (mode: StoryFilterDropdownMode) => void;
  onStoryDropdownHeightChange?: (height: number) => void;
  onOpenMyMasajed?: () => void;
  onOpenMyAsatid?: () => void;
  onOpenMyKhanevadeh?: () => void;
  onOpenMyBaradaran?: () => void;
  planningDates?: (WeekDayItem | PlanningStripItem)[];
  hasSavedPlanningRanges?: boolean;
  onOpenPlanningRange?: () => void;
  selectedDateKey?: string;
  onSelectDate?: (item: WeekDayItem) => void;
  isHesabActive?: boolean;
  onToggleHesab?: () => void;
  isDarkMode?: boolean;
  onToggleDarkMode?: () => void;
}

// ۱. دو خط موازی تزئینی بالا و پایین قاب زیلو
export const DoubleBlueLine: React.FC<{ className?: string; color?: string }> = React.memo(({
  className = '',
  color = COLOR_LINE,
}) => (
  <div className={`w-full flex flex-col justify-center select-none pointer-events-none shrink-0 ${className}`} aria-hidden="true">
    <div className="w-full" style={{ height: 'var(--zilou-line, 8px)', backgroundColor: color }} />
    <div className="w-full bg-transparent" style={{ height: 'var(--zilou-gap, 8px)' }} />
    <div className="w-full" style={{ height: 'var(--zilou-line, 8px)', backgroundColor: color }} />
  </div>
));

// ۲. خط جداکننده تکی زیلو
export const SingleBlueLine: React.FC<{ className?: string; color?: string }> = React.memo(({
  className = '',
  color = COLOR_LINE,
}) => (
  <div
    className={`w-full select-none pointer-events-none shrink-0 ${className}`}
    style={{ height: 'var(--zilou-line, 8px)', backgroundColor: color }}
    aria-hidden="true"
  />
));

// ۳. نقش پله‌ای گوشه‌های مستطیل (کنج زیلو) با رسم یکپارچه و چسبیده به گوشه بدون درز ساب‌پیکسلی
export const CarpetCornerBracket: React.FC<{
  position: 'tr' | 'tl' | 'br' | 'bl';
  color?: string;
  size?: number;
  className?: string;
}> = React.memo(({ position, color = COLOR_DEEP, size = 11, className = '' }) => {
  const posClass =
    position === 'tr'
      ? 'top-0 right-0'
      : position === 'tl'
      ? 'top-0 left-0'
      : position === 'br'
      ? 'bottom-0 right-0'
      : 'bottom-0 left-0';

  const clipPath =
    position === 'tr'
      ? 'polygon(0% 0%, 100% 0%, 100% 100%, 50% 100%, 50% 50%, 0% 50%)'
      : position === 'tl'
      ? 'polygon(0% 0%, 100% 0%, 100% 50%, 50% 50%, 50% 100%, 0% 100%)'
      : position === 'br'
      ? 'polygon(50% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 50%, 50% 50%)'
      : 'polygon(0% 0%, 50% 0%, 50% 50%, 100% 50%, 100% 100%, 0% 100%)';

  return (
    <span
      className={`block absolute pointer-events-none z-20 ${posClass} ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        backgroundColor: color,
        clipPath,
        WebkitClipPath: clipPath,
      }}
      aria-hidden="true"
    />
  );
});

// ۴. نقش دندانه جداکننده میانی کادر زیرتب‌ها
export const CarpetDividerNotch: React.FC<{
  orientation: 'top' | 'bottom';
  color?: string;
  width?: number;
  height?: number;
}> = React.memo(({ orientation, color = COLOR_DEEP, width = 15, height = 10 }) => {
  return (
    <svg
      viewBox="0 0 3 2"
      className="block pointer-events-none shrink-0"
      style={{ width: `${width}px`, height: `${height}px` }}
      fill={color}
      aria-hidden="true"
    >
      {orientation === 'bottom' ? (
        <>
          <rect x="1" y="0" width="1" height="1" />
          <rect x="0" y="1" width="1" height="1" />
          <rect x="1" y="1" width="1" height="1" />
          <rect x="2" y="1" width="1" height="1" />
        </>
      ) : (
        <>
          <rect x="0" y="0" width="1" height="1" />
          <rect x="1" y="0" width="1" height="1" />
          <rect x="2" y="0" width="1" height="1" />
          <rect x="1" y="1" width="1" height="1" />
        </>
      )}
    </svg>
  );
});

const PersianHeaderComponent: React.FC<PersianHeaderProps> = ({
  currentMainTab,
  activeSubTabSabet,
  onSubTabChange,
  activeGoalHorizon = 'all',
  onGoalHorizonChange,
  activeStoryCategory = 'masajed',
  onStoryCategoryChange,
  storyUnreadCounts = {},
  onOpenSearch,
  selectedArseh = 'all',
  onSelectArseh,
  selectedStoryArsehs = [],
  onToggleStoryArseh,
  selectedStoryGenres = [],
  onToggleStoryGenre,
  selectedStorySources = [],
  onToggleStorySource,
  storySourceFilterTitle = '',
  storySourceFilterDescription = '',
  storySourceOptions = [],
  storySourceChipDefaultLabel = 'راوی و منبع',
  storyFilterDropdownMode = 'none',
  onStoryFilterDropdownModeChange,
  onStoryDropdownHeightChange,
  onOpenMyMasajed,
  onOpenMyAsatid,
  onOpenMyKhanevadeh,
  onOpenMyBaradaran,
  planningDates = [],
  hasSavedPlanningRanges = false,
  onOpenPlanningRange,
  selectedDateKey,
  onSelectDate,
  isHesabActive = false,
  onToggleHesab,
  isDarkMode = false,
  onToggleDarkMode,
}) => {
  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const currentKatibehBg = isDarkMode ? '#0b0e24' : '#ffffff';
  const currentTextColor = isDarkMode ? '#ffffff' : '#1f2275';
  const currentTextClass = isDarkMode ? 'text-white' : 'text-[#1f2275]';
  const unselectedCategoryTextColor = isDarkMode ? '#ffffff' : '#3d4ba8';
  const pngTintFilter = isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER;

  // وضعیت نمایش نوارهای میانی هدر بر اساس تب فعال
  const isTasksOrPlanning =
    currentMainTab === 'tasks' || (currentMainTab === 'planning' && !isHesabActive);
  const showDomainBar = currentMainTab === 'goals' || currentMainTab === 'tasks';
  const showStoriesFilterBar = currentMainTab === 'stories';
  const showDateBar = currentMainTab === 'planning' && !isHesabActive;
  const isMyHarekatOnly = currentMainTab === 'myHarekat';

  const storyDropdownRef = useRef<HTMLDivElement | null>(null);
  const isStoryDropdownOpen = showStoriesFilterBar && storyFilterDropdownMode !== 'none';

  useEffect(() => {
    if (!onStoryDropdownHeightChange) return;
    if (!isStoryDropdownOpen) {
      onStoryDropdownHeightChange(0);
      return;
    }
    const el = storyDropdownRef.current;
    if (!el) {
      onStoryDropdownHeightChange(0);
      return;
    }
    const reportHeight = () => {
      onStoryDropdownHeightChange(el.offsetHeight);
    };
    reportHeight();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(reportHeight);
      observer.observe(el);
      return () => observer.disconnect();
    }
    return undefined;
  }, [
    isStoryDropdownOpen,
    storyFilterDropdownMode,
    activeStoryCategory,
    storySourceOptions.length,
    onStoryDropdownHeightChange,
  ]);

  const getSourceOptionSelectedColor = (opt: StorySourceFilterOption, index: number) =>
    activeStoryCategory === 'masajed'
      ? getMasajedSpectrumColor(opt.hierarchyLevel ?? 0, isDarkMode)
      : getStorySourceRandomColor(opt.id, index, isDarkMode);

  const renderDomainChips = () => {
    if (!onSelectArseh) return null;
    return (
      <>
        <div
          onClick={() => onSelectArseh('all')}
          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
          style={{ width: '98px', height: '30px' }}
          title="همه عرصه‌ها"
          role="button"
          tabIndex={0}
        >
          <BeytShape
            length={98}
            step={5.5}
            color={selectedArseh === 'all' ? (isDarkMode ? '#4456b8' : currentDeepColor) : currentKatibehBg}
            borderWidth={0}
            className="absolute inset-0 m-auto"
          />
          <div className="relative z-10 flex items-center justify-center px-2 h-full leading-none">
            <span
              className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px] whitespace-nowrap translate-y-[1px]"
              style={{ color: selectedArseh === 'all' ? '#ffffff' : unselectedCategoryTextColor }}
            >
              همه عرصه‌ها
            </span>
          </div>
        </div>

        {ARSEH_CONFIG.map((arseh) => {
          const isSelected = selectedArseh === arseh.id;
          const chipLength = getArsehChipLength(arseh.id, arseh.titleFa, 'header');

          return (
            <div
              key={arseh.id}
              onClick={() => onSelectArseh(isSelected ? 'all' : arseh.id)}
              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
              style={{ width: `${chipLength}px`, height: '30px' }}
              title={arseh.titleFa}
              role="button"
              tabIndex={0}
            >
              <BeytShape
                length={chipLength}
                step={5.5}
                color={isSelected ? (isDarkMode ? '#4456b8' : currentDeepColor) : currentKatibehBg}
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
                  className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px] whitespace-nowrap translate-y-[1px]"
                  style={{ color: isSelected ? '#ffffff' : unselectedCategoryTextColor }}
                >
                  {arseh.titleFa}
                </span>
              </div>
            </div>
          );
        })}
      </>
    );
  };

  // رندر نوار دسته‌بندی ویژه بخش روایت‌ها: [کتیبه فیلتر] | [فیلتر اختصاصی دسته ▼] | [همه عرصه‌ها ▼] | [جنس روایت ▼]
  const renderStoriesFilterChips = () => {
    const hasAnyStoryFilter =
      selectedStorySources.length > 0 ||
      selectedStoryArsehs.length > 0 ||
      selectedStoryGenres.length > 0;

    const isSourceDropdownOpen =
      storyFilterDropdownMode === 'source' || storyFilterDropdownMode === 'all';
    const isArsehDropdownOpen =
      storyFilterDropdownMode === 'arseh' || storyFilterDropdownMode === 'all';
    const isGenreDropdownOpen =
      storyFilterDropdownMode === 'genre' || storyFilterDropdownMode === 'all';

    const singleSourceIndex =
      selectedStorySources.length === 1
        ? storySourceOptions.findIndex((opt) => opt.id === selectedStorySources[0])
        : -1;
    const singleSourceOption =
      singleSourceIndex >= 0 ? storySourceOptions[singleSourceIndex] : undefined;
    const sourceTriggerLabel =
      selectedStorySources.length === 0
        ? storySourceChipDefaultLabel
        : singleSourceOption
        ? singleSourceOption.label
        : `${toPersianDigits(selectedStorySources.length)} مورد`;
    const isSourceChipActive =
      selectedStorySources.length > 0 || storyFilterDropdownMode === 'source';
    const sourceTriggerColor = singleSourceOption
      ? getSourceOptionSelectedColor(singleSourceOption, singleSourceIndex)
      : isSourceChipActive
      ? isDarkMode
        ? '#4456b8'
        : currentDeepColor
      : currentKatibehBg;
    const sourceTriggerTextColor = isSourceChipActive
      ? '#ffffff'
      : unselectedCategoryTextColor;

    const singleArsehInfo =
      selectedStoryArsehs.length === 1
        ? ARSEH_CONFIG.find((a) => a.id === selectedStoryArsehs[0])
        : undefined;
    const arsehTriggerLabel =
      selectedStoryArsehs.length === 0
        ? 'همه عرصه‌ها'
        : singleArsehInfo
        ? singleArsehInfo.titleFa
        : `${toPersianDigits(selectedStoryArsehs.length)} عرصه`;
    const arsehTriggerLength =
      selectedStoryArsehs.length === 0
        ? 112
        : singleArsehInfo
        ? Math.max(108, getArsehChipLength(singleArsehInfo.id, singleArsehInfo.titleFa, 'header') + 12)
        : 106;
    const arsehTriggerColor =
      selectedStoryArsehs.length === 1 && singleArsehInfo
        ? getArsehColor(singleArsehInfo.id, isDarkMode)
        : selectedStoryArsehs.length > 0 || storyFilterDropdownMode === 'arseh'
        ? isDarkMode
          ? '#4456b8'
          : currentDeepColor
        : currentKatibehBg;
    const arsehTriggerTextColor =
      selectedStoryArsehs.length > 0 || storyFilterDropdownMode === 'arseh'
        ? '#ffffff'
        : unselectedCategoryTextColor;

    const singleGenreInfo =
      selectedStoryGenres.length === 1 ? STORY_GENRE_MAP[selectedStoryGenres[0]] : undefined;
    const genreTriggerLabel =
      selectedStoryGenres.length === 0
        ? 'جنس روایت'
        : singleGenreInfo
        ? singleGenreInfo.label
        : `${toPersianDigits(selectedStoryGenres.length)} جنس`;
    const genreTriggerLength =
      selectedStoryGenres.length === 0
        ? 100
        : singleGenreInfo
        ? singleGenreInfo.chipLength + 18
        : 94;
    const genreTriggerColor = singleGenreInfo
      ? isDarkMode
        ? singleGenreInfo.activeBgDark
        : singleGenreInfo.activeBg
      : selectedStoryGenres.length > 0 || storyFilterDropdownMode === 'genre'
      ? isDarkMode
        ? '#4456b8'
        : currentDeepColor
      : currentKatibehBg;
    const genreTriggerTextColor =
      selectedStoryGenres.length > 0 || storyFilterDropdownMode === 'genre'
        ? '#ffffff'
        : unselectedCategoryTextColor;

    return (
      <>
        {/* ۱. کتیبه کوچک فیلتر در ابتدای نوار */}
        <button
          type="button"
          onClick={() =>
            onStoryFilterDropdownModeChange?.(
              storyFilterDropdownMode !== 'none' ? 'none' : 'all'
            )
          }
          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
          style={{ width: '27.5px', height: '30px' }}
          title="فیلترهای روایت"
          aria-label="فیلتر روایت‌ها"
          aria-expanded={storyFilterDropdownMode !== 'none'}
        >
          <BeytShape
            length={27.5}
            step={5.5}
            color={isDarkMode ? '#3344a6' : currentDeepColor}
            borderWidth={0}
            className="absolute inset-0 m-auto"
          />
          <span
            className="relative z-10 flex items-center justify-center leading-none"
            style={{
              color: isDarkMode
                ? 'rgba(255, 255, 255, 0.88)'
                : 'rgba(255, 255, 255, 0.74)',
            }}
          >
            <StoryFilterIcon className="w-[13.5px] h-[13.5px]" />
          </span>
          {hasAnyStoryFilter && (
            <span
              className="absolute top-[2px] right-[5px] z-20 w-[4.5px] h-[4.5px] rounded-full bg-amber-300"
              aria-hidden="true"
            />
          )}
        </button>

        {/* خط جداکننده | */}
        <div
          className="w-[1.5px] h-[20px] sm:h-[22px] shrink-0 opacity-45 pointer-events-none"
          style={{ backgroundColor: currentDeepColor }}
          aria-hidden="true"
        />

        {/* ۲. کتیبه اختصاصی منبع/راوی دسته فعال با عرض خودکار تا متن کامل نمایش داده شود */}
        <button
          type="button"
          onClick={() =>
            onStoryFilterDropdownModeChange?.(
              storyFilterDropdownMode === 'source' ? 'none' : 'source'
            )
          }
          className="relative h-[30px] min-w-[116px] shrink-0 px-[16px] inline-flex items-center justify-center gap-1 cursor-pointer select-none transition-transform active:scale-95"
          style={{
            backgroundColor: sourceTriggerColor,
            clipPath:
              'polygon(11px 0%, calc(100% - 11px) 0%, calc(100% - 11px) 20%, calc(100% - 5.5px) 20%, calc(100% - 5.5px) 40%, 100% 40%, 100% 60%, calc(100% - 5.5px) 60%, calc(100% - 5.5px) 80%, calc(100% - 11px) 80%, calc(100% - 11px) 100%, 11px 100%, 11px 80%, 5.5px 80%, 5.5px 60%, 0% 60%, 0% 40%, 5.5px 40%, 5.5px 20%, 11px 20%)',
          }}
          title={storySourceFilterTitle || storySourceChipDefaultLabel}
          aria-expanded={isSourceDropdownOpen}
        >
          <span
            className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px] whitespace-nowrap translate-y-[1px]"
            style={{ color: sourceTriggerTextColor }}
          >
            {sourceTriggerLabel}
          </span>
          <ChevronDown
            className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
              storyFilterDropdownMode === 'source' ? 'rotate-180' : ''
            }`}
            style={{ color: sourceTriggerTextColor }}
          />
        </button>

        {/* خط جداکننده | */}
        <div
          className="w-[1.5px] h-[20px] sm:h-[22px] shrink-0 opacity-45 pointer-events-none"
          style={{ backgroundColor: currentDeepColor }}
          aria-hidden="true"
        />

        {/* ۳. کتیبه کشویی «همه عرصه‌ها» */}
        <button
          type="button"
          onClick={() =>
            onStoryFilterDropdownModeChange?.(
              storyFilterDropdownMode === 'arseh' ? 'none' : 'arseh'
            )
          }
          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
          style={{ width: `${arsehTriggerLength}px`, height: '30px' }}
          title="انتخاب یک یا چند عرصه"
          aria-expanded={isArsehDropdownOpen}
        >
          <BeytShape
            length={arsehTriggerLength}
            step={5.5}
            color={arsehTriggerColor}
            borderWidth={0}
            className="absolute inset-0 m-auto"
          />
          <div className="relative z-10 flex items-center justify-center gap-1 px-2.5 h-full leading-none">
            <span
              className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px] whitespace-nowrap translate-y-[1px]"
              style={{ color: arsehTriggerTextColor }}
            >
              {arsehTriggerLabel}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                storyFilterDropdownMode === 'arseh' ? 'rotate-180' : ''
              }`}
              style={{ color: arsehTriggerTextColor }}
            />
          </div>
        </button>

        {/* خط جداکننده | */}
        <div
          className="w-[1.5px] h-[20px] sm:h-[22px] shrink-0 opacity-45 pointer-events-none"
          style={{ backgroundColor: currentDeepColor }}
          aria-hidden="true"
        />

        {/* ۴. کتیبه کشویی «جنس روایت» (مشابه نحوه انتخاب عرصه‌ها) */}
        <button
          type="button"
          onClick={() =>
            onStoryFilterDropdownModeChange?.(
              storyFilterDropdownMode === 'genre' ? 'none' : 'genre'
            )
          }
          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
          style={{ width: `${genreTriggerLength}px`, height: '30px' }}
          title="انتخاب یک یا چند جنس روایت"
          aria-expanded={isGenreDropdownOpen}
        >
          <BeytShape
            length={genreTriggerLength}
            step={5.5}
            color={genreTriggerColor}
            borderWidth={0}
            className="absolute inset-0 m-auto"
          />
          <div className="relative z-10 flex items-center justify-center gap-1 px-2.5 h-full leading-none">
            <span
              className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px] whitespace-nowrap translate-y-[1px]"
              style={{ color: genreTriggerTextColor }}
            >
              {genreTriggerLabel}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
                storyFilterDropdownMode === 'genre' ? 'rotate-180' : ''
              }`}
              style={{ color: genreTriggerTextColor }}
            />
          </div>
        </button>
      </>
    );
  };

  return (
    <header
      className={`relative w-full select-none shrink-0 px-3 sm:px-4 flex flex-col z-30 transition-colors ${
        isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
      }`}
      style={{ paddingTop: 'var(--zilou-gap, 8px)' }}
      dir="rtl"
    >
      {/* 1. VERY TOP: TWO BOLD BLUE-PURPLE LINES */}
      <div className="w-full">
        <DoubleBlueLine color={currentLineColor} />
      </div>

      <div style={{ height: 'var(--zilou-gap, 8px)' }} />

      {/* 2. MAIN TOP RECTANGULAR BAR OF 'حرکت' */}
      <div
        className="relative w-full h-[64px] sm:h-[66px] flex items-center justify-between px-2 sm:px-3 overflow-hidden transition-colors"
        style={{ backgroundColor: currentRectBg }}
      >
        {/* Right Side: Small Stepped Katibehs (Theme Switcher in rightmost + empty notch for symmetry) */}
        <div className="relative z-10 flex items-start gap-1.5 sm:gap-2 h-full pt-0">
          {/* Katibeh 1 (Rightmost): Theme Switcher */}
          <PersianKatibehNotch
            orientation="top"
            width={KATIBEH_WIDTH}
            height={KATIBEH_HEIGHT}
            color={currentKatibehBg}
            borderWidth={0}
            onClick={onToggleDarkMode}
            title={isDarkMode ? 'تغییر به حالت روز (روشن)' : 'تغییر به حالت شب (کویر میبد)'}
          >
            {isDarkMode ? (
              <Sun className="w-[18.5px] h-[18.5px] sm:w-[19.5px] sm:h-[19.5px] text-amber-300 stroke-[2.2]" />
            ) : (
              <Moon className="w-[18.5px] h-[18.5px] sm:w-[19.5px] sm:h-[19.5px] text-[#1f2275] stroke-[2.2]" />
            )}
          </PersianKatibehNotch>

          {/* Katibeh 2: Empty Katibeh symmetrical with left side */}
          <PersianKatibehNotch
            orientation="top"
            width={KATIBEH_WIDTH}
            height={KATIBEH_HEIGHT}
            color={currentKatibehBg}
            borderWidth={0}
          />
        </div>

        {/* Center: Elongated BeytShape Behind 'حرکت' */}
        <div className="relative z-10 flex items-start justify-center flex-1 h-full mx-1 pt-[15px]">
          <div className="relative flex items-center justify-center">
            <BeytShape
              length={158}
              step={7.5}
              color={currentKatibehBg}
              borderWidth={0}
              className="pointer-events-none"
            />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-visible">
              <img
                src="/harekat.png"
                alt="حرکت"
                className="h-10 sm:h-11 w-auto max-h-[44px] object-contain select-none scale-105 translate-x-[6px] -translate-y-2"
                style={{
                  filter: isDarkMode
                    ? 'brightness(0) invert(1) drop-shadow(0 0 6px rgba(226, 232, 255, 0.45))'
                    : 'brightness(0) saturate(100%) invert(14%) sepia(65%) saturate(3500%) hue-rotate(238deg) brightness(85%) contrast(110%)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Left Side: Empty Katibeh + Search Button */}
        <div className="relative z-10 flex items-start gap-1.5 sm:gap-2 h-full pt-0">
          <PersianKatibehNotch
            orientation="top"
            width={KATIBEH_WIDTH}
            height={KATIBEH_HEIGHT}
            color={currentKatibehBg}
            borderWidth={0}
          />

          <PersianKatibehNotch
            orientation="top"
            width={KATIBEH_WIDTH}
            height={KATIBEH_HEIGHT}
            color={currentKatibehBg}
            borderWidth={0}
            onClick={onOpenSearch}
            title="جستجو در کارها، اهداف و برنامه‌ها"
          >
            <Search className={`w-[18.5px] h-[18.5px] sm:w-[19.5px] sm:h-[19.5px] stroke-[2.3] ${currentTextClass}`} />
          </PersianKatibehNotch>
        </div>
      </div>

      <div style={{ height: 'var(--zilou-gap, 8px)' }} />

      {/* 3. BOLD BLUE-PURPLE DIVIDER LINE */}
      <SingleBlueLine color={currentLineColor} />

      {/* For 'حرکت من': ONLY top main bar & bottom main bar; nothing below this line */}
      {!isMyHarekatOnly && (
        <>
          <div style={{ height: 'var(--zilou-gap, 8px)' }} />

          {/* A. نظام اهداف: اهداف (36% width = +10px) | [Notch Motif at 36%] | بلند مدت | میان مدت | کوتاه مدت (64% width) */}
          {currentMainTab === 'goals' && (
            <div
              className="relative w-full h-[46px] sm:h-[48px] flex items-center px-1.5 sm:px-2 overflow-visible transition-colors"
              style={{ backgroundColor: currentRectBg }}
            >
              <CarpetCornerBracket position="tr" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="tl" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="br" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="bl" color={currentDeepColor} size={11} />

              {/* Central Carpet Notch Motif Divider at exact 36% from right */}
              <div
                className="absolute inset-y-0 translate-x-1/2 z-20 pointer-events-none flex items-center justify-center"
                style={{ right: '36%' }}
              >
                <div className="absolute top-0 left-1/2 -translate-x-1/2">
                  <CarpetDividerNotch orientation="top" color={currentDeepColor} width={15} height={9} />
                </div>
                <div
                  className="w-[1.5px] h-4 opacity-40"
                  style={{ backgroundColor: currentDeepColor }}
                />
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
                  <CarpetDividerNotch orientation="bottom" color={currentDeepColor} width={15} height={9} />
                </div>
              </div>

              {/* Right 36%: اهداف */}
              <button
                type="button"
                onClick={() => onGoalHorizonChange?.('all')}
                className={`relative w-[36%] shrink-0 h-full flex items-end justify-center px-1 cursor-pointer transition-opacity overflow-visible ${
                  activeGoalHorizon === 'all' ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                }`}
                aria-label="اهداف"
              >
                <img
                  src="/assets/ui/v2/goals_all.png"
                  alt="اهداف"
                  draggable={false}
                  className="h-[47px] sm:h-[50px] w-auto max-w-none object-contain select-none pointer-events-none mb-[6px] sm:mb-[6.5px]"
                  style={{ filter: pngTintFilter }}
                />
                {activeGoalHorizon === 'all' && (
                  <div
                    className="absolute bottom-[4px] sm:bottom-[4.5px] left-1/2 -translate-x-1/2 w-16 sm:w-20 h-[2.5px] rounded-full"
                    style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                  />
                )}
              </button>

              {/* Left 64%: بلند مدت | میان مدت | کوتاه مدت (tighter gap between 2nd | and کوتاه مدت) */}
              <div className="w-[64%] flex-1 min-w-0 h-full flex items-center pr-1.5 pl-0.5">
                {GOAL_HORIZONS.map((h, idx) => {
                  const isActive = activeGoalHorizon === h.id;
                  const flexWeight = h.id === 'long' ? 42 : h.id === 'mid' ? 52 : 58;
                  return (
                    <React.Fragment key={h.id}>
                      <button
                        type="button"
                        onClick={() => onGoalHorizonChange?.(h.id)}
                        className={`relative min-w-0 h-full flex items-end justify-center cursor-pointer transition-opacity overflow-visible ${
                          h.id === 'short' ? 'pr-0 pl-1 -mr-[3px]' : 'px-0.5'
                        } ${
                          isActive ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                        }`}
                        style={{ flex: `${flexWeight} 1 0%` }}
                        aria-label={h.label}
                      >
                        <img
                          src={h.pngSrc}
                          alt={h.label}
                          draggable={false}
                          className={`h-[34px] sm:h-[36px] w-auto max-w-none object-contain select-none pointer-events-none mb-[8.5px] sm:mb-[9px] ${
                            h.id === 'short' ? 'translate-x-[2px]' : ''
                          }`}
                          style={{ filter: pngTintFilter }}
                        />
                        {isActive && (
                          <div
                            className="absolute bottom-[4px] sm:bottom-[4.5px] left-1/2 -translate-x-1/2 w-11 sm:w-12 h-[2.5px] rounded-full"
                            style={{
                              backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor,
                              ...(h.id === 'short' ? { left: 'calc(50% - 2px)' } : {}),
                            }}
                          />
                        )}
                      </button>

                      {idx < GOAL_HORIZONS.length - 1 && (
                        <div
                          className="w-[1.5px] h-[20px] sm:h-[22px] shrink-0 opacity-45 pointer-events-none"
                          style={{ backgroundColor: currentDeepColor }}
                          aria-hidden="true"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* B. نظام وظائف & برنامه ریزی: 2-part Subtab Rectangle */}
          {isTasksOrPlanning && (
            <div
              className="relative w-full h-[46px] sm:h-[48px] flex items-center justify-between px-2 sm:px-3 overflow-visible transition-colors"
              style={{ backgroundColor: currentRectBg }}
            >
              <CarpetCornerBracket position="tr" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="tl" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="br" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="bl" color={currentDeepColor} size={11} />

              <div className="absolute top-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <CarpetDividerNotch orientation="top" color={currentDeepColor} width={15} height={9} />
              </div>
              <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1.5px] h-4 z-10 pointer-events-none opacity-40"
                style={{ backgroundColor: currentDeepColor }}
              />
              <div className="absolute bottom-0 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
                <CarpetDividerNotch orientation="bottom" color={currentDeepColor} width={15} height={9} />
              </div>

              {/* Right Part in RTL: زمان دار */}
              <div
                onClick={() => onSubTabChange(true)}
                className={`relative flex-1 h-full flex items-center justify-center pb-[5px] cursor-pointer transition-all px-2 ${
                  activeSubTabSabet ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                }`}
              >
                <div className="flex items-center justify-center h-7 sm:h-8 w-full px-1">
                  {currentMainTab === 'tasks' ? (
                    <img
                      src="/assets/titles/karha_zaman_dar.png"
                      alt="کارها و وظائف زمان دار"
                      className="h-full w-auto max-h-[28px] sm:max-h-[32px] max-w-[92%] object-contain select-none pointer-events-none"
                      style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                    />
                  ) : (
                    <img
                      src="/assets/titles/barname_zaman_dar.png"
                      alt="برنامه کارهای زمان دار"
                      className="h-full w-auto max-h-[28px] sm:max-h-[32px] max-w-[92%] object-contain select-none pointer-events-none"
                      style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                    />
                  )}
                </div>

                {activeSubTabSabet && (
                  <div
                    className="absolute bottom-[4px] sm:bottom-[4.5px] left-1/2 -translate-x-1/2 w-24 sm:w-28 h-[2.5px] rounded-full"
                    style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                  />
                )}
              </div>

              {/* Left Part in RTL: بدون زمان */}
              <div
                onClick={() => onSubTabChange(false)}
                className={`relative flex-1 h-full flex items-center justify-center pb-[5px] cursor-pointer transition-all px-2 ${
                  !activeSubTabSabet ? 'z-10 opacity-100' : 'opacity-40 hover:opacity-75'
                }`}
              >
                <div className="flex items-center justify-center h-7 sm:h-8 w-full px-1">
                  {currentMainTab === 'tasks' ? (
                    <img
                      src="/assets/titles/karha_bedone_zaman.png"
                      alt="کارها و وظائف بدون زمان"
                      className="h-full w-auto max-h-[28px] sm:max-h-[32px] max-w-[92%] object-contain select-none pointer-events-none"
                      style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                    />
                  ) : (
                    <img
                      src="/assets/titles/barname_bedone_zaman.png"
                      alt="برنامه کارهای بدون زمان"
                      className="h-full w-auto max-h-[28px] sm:max-h-[32px] max-w-[92%] object-contain select-none pointer-events-none"
                      style={{ filter: isDarkMode ? 'brightness(0) invert(1)' : undefined }}
                    />
                  )}
                </div>

                {!activeSubTabSabet && (
                  <div
                    className="absolute bottom-[4px] sm:bottom-[4.5px] left-1/2 -translate-x-1/2 w-24 sm:w-28 h-[2.5px] rounded-full"
                    style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                  />
                )}
              </div>
            </div>
          )}

          {/* C. روایت ها: Matched height h-[46px] sm:h-[48px], scale & baseline aligned with نظام وظائف */}
          {currentMainTab === 'stories' && (
            <div
              className="relative w-full h-[46px] sm:h-[48px] overflow-visible transition-colors"
              style={{ backgroundColor: currentRectBg }}
            >
              {/* ONLY 4 outer corner brackets — NO middle notches */}
              <CarpetCornerBracket position="tr" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="tl" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="br" color={currentDeepColor} size={11} />
              <CarpetCornerBracket position="bl" color={currentDeepColor} size={11} />

              <div className="w-full h-[calc(100%+14px)] -mt-[14px] pt-[14px] overflow-x-auto no-scrollbar flex items-end px-3.5">
                {STORY_TABS.map((story, idx) => {
                  const isActive = activeStoryCategory === story.id;
                  const unreadCount = storyUnreadCounts[story.id] ?? 0;
                  return (
                    <React.Fragment key={story.id}>
                      <button
                        type="button"
                        onClick={() => onStoryCategoryChange?.(story.id)}
                        className={`relative shrink-0 h-[46px] sm:h-[48px] flex items-end justify-center px-3 sm:px-3.5 cursor-pointer transition-opacity overflow-visible ${
                          isActive ? 'opacity-100' : 'opacity-75 hover:opacity-100'
                        }`}
                        aria-label={
                          unreadCount > 0
                            ? `${story.label} (${toPersianDigits(unreadCount)} روایت جدید)`
                            : story.label
                        }
                      >
                        <div className="relative flex items-end">
                          <img
                            src={story.pngSrc}
                            alt={story.label}
                            draggable={false}
                            className="h-[39px] sm:h-[42px] w-auto max-w-none object-contain select-none pointer-events-none mb-[7.5px] sm:mb-[8px]"
                            style={{ filter: pngTintFilter }}
                          />
                          {unreadCount > 0 && (
                            <span
                              className="inline-flex items-center justify-center min-w-[13px] h-[13px] px-[3px] rounded-full text-[8.5px] font-bold text-white leading-none mb-[12.5px] sm:mb-[13.5px] -mr-[2px] shrink-0"
                              style={{
                                backgroundColor: story.badgeColor,
                                boxShadow: `0 0 3px 0.5px ${story.badgeGlow}`,
                              }}
                            >
                              {toPersianDigits(unreadCount)}
                            </span>
                          )}
                        </div>
                        {isActive && (
                          <div
                            className="absolute bottom-[4px] sm:bottom-[4.5px] left-1/2 -translate-x-1/2 w-[72%] h-[2.5px] rounded-full"
                            style={{ backgroundColor: isDarkMode ? '#6782ff' : currentDeepColor }}
                          />
                        )}
                      </button>

                      {idx < STORY_TABS.length - 1 && (
                        <div
                          className="w-[1.5px] h-[22px] sm:h-[24px] mb-[12px] shrink-0 opacity-45 pointer-events-none"
                          style={{ backgroundColor: currentDeepColor }}
                          aria-hidden="true"
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          )}

          {/* D. Hesab view banner */}
          {currentMainTab === 'planning' && isHesabActive && (
            <div
              className="py-2 text-center w-full rounded-md mt-1 transition-colors"
              style={{ backgroundColor: currentRectBg }}
            >
              <span className={`font-calligraphy text-base sm:text-lg font-black ${currentTextClass}`}>
                محاسبه و ارزیابی عملکرد روزانه (حساب‌کتاب)
              </span>
            </div>
          )}

          {/* Category Bar (Arseh domains for Goals / Tasks, Filter + Genre for Stories, OR Date strip for Planning) */}
          {(showDomainBar || showStoriesFilterBar || showDateBar) && (
            <>
              <div style={{ height: 'var(--zilou-gap, 8px)' }} />
              <div
                className="relative w-full h-[38px] sm:h-[40px] flex items-center overflow-x-auto no-scrollbar px-2 sm:px-2.5 gap-1.5 select-none transition-colors"
                style={{ backgroundColor: currentRectBg }}
              >
                {showDomainBar && renderDomainChips()}
                {showStoriesFilterBar && renderStoriesFilterChips()}

                {showDateBar && onSelectDate && (
                  <>
                    {/* Always show small empty stepped Katibeh aligned to the right of بازه زمانی */}
                    {onOpenPlanningRange && (
                      <>
                        <button
                          type="button"
                          onClick={onOpenPlanningRange}
                          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                          style={{ width: '27.5px', height: '30px' }}
                          title="انتخاب بازه زمانی برنامه‌ریزی"
                          aria-label="بازه زمانی"
                        >
                          <BeytShape
                            length={27.5}
                            step={5.5}
                            color={isDarkMode ? '#3344a6' : currentDeepColor}
                            borderWidth={0}
                            className="absolute inset-0 m-auto"
                          />
                          <span
                            className="relative z-10 w-[5.5px] h-[5.5px] block"
                            style={{
                              backgroundColor: isDarkMode
                                ? 'rgba(255, 255, 255, 0.52)'
                                : 'rgba(255, 255, 255, 0.78)',
                            }}
                          />
                        </button>

                        <div
                          onClick={onOpenPlanningRange}
                          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                          style={{ width: '98px', height: '30px' }}
                          title="انتخاب بازه زمانی برنامه‌ریزی"
                          role="button"
                          tabIndex={0}
                        >
                          <BeytShape
                            length={98}
                            step={5.5}
                            color={isDarkMode ? '#3344a6' : currentDeepColor}
                            borderWidth={0}
                            className="absolute inset-0 m-auto"
                          />
                          <div className="relative z-10 flex items-center justify-center px-2 h-full overflow-hidden">
                            <img
                              src="/assets/ui/v2/baze_zamani.png"
                              alt="بازه زمانی"
                              draggable={false}
                              className="h-[22px] sm:h-[23px] w-auto max-w-[70px] object-contain select-none pointer-events-none -translate-y-[1.5px]"
                              style={{ filter: WHITE_INK_FILTER }}
                            />
                          </div>
                        </div>

                        {planningDates.length > 0 && (
                          <div
                            className="w-[1.5px] h-[20px] sm:h-[22px] shrink-0 opacity-45 pointer-events-none"
                            style={{ backgroundColor: currentDeepColor }}
                            aria-hidden="true"
                          />
                        )}
                      </>
                    )}

                    {(() => {
                      if (planningDates.length === 0) {
                        return null;
                      }
                      const items = planningDates as (WeekDayItem | PlanningStripItem)[];
                      return items.map((day, idx) => {
                        const isSelected = selectedDateKey === day.key;
                        const stripItem = 'rangeKind' in day ? (day as PlanningStripItem) : null;
                        const isNonCurrentRange =
                          stripItem !== null && stripItem.rangeKind !== 'current';
                        const prevStripItem =
                          idx > 0 && 'rangeId' in items[idx - 1]
                            ? (items[idx - 1] as PlanningStripItem)
                            : null;
                        const isNewRangeBoundary =
                          stripItem !== null &&
                          prevStripItem !== null &&
                          stripItem.rangeId !== prevStripItem.rangeId;

                        const chipLength =
                          day.dayName.length <= 4 ? 80 : day.dayName.length <= 6 ? 90 : 102;

                        // Adjacent past/future ranges placed alongside today's range get a distinct blue shade
                        const chipBg = isSelected
                          ? isNonCurrentRange
                            ? isDarkMode
                              ? '#5064d4'
                              : '#2d3b9e'
                            : isDarkMode
                            ? '#4456b8'
                            : currentDeepColor
                          : isNonCurrentRange
                          ? isDarkMode
                            ? '#243170'
                            : '#b9c8f5'
                          : currentKatibehBg;

                        const chipPrimaryText = isSelected
                          ? '#ffffff'
                          : isNonCurrentRange
                          ? isDarkMode
                            ? '#e4ebff'
                            : '#1a227a'
                          : unselectedCategoryTextColor;

                        const chipSecondaryText = isSelected
                          ? 'text-white/90'
                          : isNonCurrentRange
                          ? isDarkMode
                            ? 'text-[#cfd9ff]/85'
                            : 'text-[#1a227a]/80'
                          : isDarkMode
                          ? 'text-white/80'
                          : 'text-[#3d4ba8]/80';

                        return (
                          <React.Fragment key={day.key}>
                            {isNewRangeBoundary && (
                              <div
                                className="w-[2px] h-[20px] shrink-0 opacity-50 mx-0.5 pointer-events-none"
                                style={{ backgroundColor: currentDeepColor }}
                                aria-hidden="true"
                              />
                            )}
                            <div
                              onClick={() => onSelectDate(day)}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: `${chipLength}px`, height: '30px' }}
                              title={
                                stripItem
                                  ? `${day.fullLabel} (${
                                      stripItem.rangeKind === 'current'
                                        ? 'بازه امروز'
                                        : stripItem.rangeKind === 'past'
                                        ? 'بازه قبلی'
                                        : 'بازه آینده'
                                    })`
                                  : day.fullLabel
                              }
                              role="button"
                              tabIndex={0}
                            >
                              <BeytShape
                                length={chipLength}
                                step={5.5}
                                color={chipBg}
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <div className="relative z-10 flex items-center justify-center gap-1 px-1.5 pt-0.5">
                                <span
                                  className="font-rooznameh font-bold leading-none text-[15px] sm:text-[16px]"
                                  style={{ color: chipPrimaryText }}
                                >
                                  {day.dayName}
                                </span>
                                <span
                                  className={`text-[14px] sm:text-[15px] font-rooznameh font-bold leading-none ${chipSecondaryText}`}
                                >
                                  | {toPersianDigits(day.dayNumber)}
                                </span>
                              </div>
                            </div>
                          </React.Fragment>
                        );
                      });
                    })()}
                  </>
                )}
              </div>
            </>
          )}

          <div style={{ height: 'var(--zilou-gap, 6px)' }} />
          <SingleBlueLine color={currentLineColor} />

          {/* منوی کشویی انتخاب منبع/راوی، عرصه‌ها و جنس روایت در بخش روایت‌ها (شناور بدون تغییر اندازه پس‌زمینه؛ روایت‌ها به اندازه کادر پایین می‌آیند) */}
          {showStoriesFilterBar && storyFilterDropdownMode !== 'none' && (
            <>
              <div
                className="fixed inset-0 z-30 bg-transparent"
                onClick={() => onStoryFilterDropdownModeChange?.('none')}
                aria-hidden="true"
              />
              <div
                ref={storyDropdownRef}
                className={`absolute top-full left-3 right-3 sm:left-4 sm:right-4 z-40 mt-[4px] p-2.5 transition-all animate-fade-in overflow-hidden ${
                  isDarkMode ? 'bg-[#12183f]' : 'bg-[#f4f6fd]'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 2px ${currentDeepColor}, 0 14px 28px -8px rgba(11, 14, 36, ${
                    isDarkMode ? '0.68' : '0.28'
                  })`,
                }}
              >
                <CarpetCornerBracket position="tr" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="tl" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="br" color={currentDeepColor} size={9} />
                <CarpetCornerBracket position="bl" color={currentDeepColor} size={9} />

                <div className="space-y-1.5 max-h-[56vh] overflow-y-auto no-scrollbar">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    {(() => {
                      const activeStoryTabInfo = STORY_TABS.find(
                        (t) => t.id === activeStoryCategory
                      );
                      if (storyFilterDropdownMode === 'source' && activeStoryTabInfo) {
                        return (
                          <img
                            src={activeStoryTabInfo.pngSrc}
                            alt={storySourceFilterTitle || activeStoryTabInfo.label}
                            draggable={false}
                            className="h-[39px] sm:h-[42px] w-auto object-contain select-none pointer-events-none -my-[4px]"
                            style={{ filter: pngTintFilter }}
                          />
                        );
                      }
                      return (
                        <span
                          className={`font-rooznameh font-bold text-[15.5px] leading-tight ${currentTextClass}`}
                        >
                          {storyFilterDropdownMode === 'source'
                            ? storySourceFilterTitle || storySourceChipDefaultLabel
                            : storyFilterDropdownMode === 'arseh'
                            ? 'انتخاب عرصه‌های روایت (امکان انتخاب چند عرصه):'
                            : storyFilterDropdownMode === 'genre'
                            ? 'انتخاب جنس روایت (امکان انتخاب چند جنس):'
                            : 'فیلترهای بخش روایت‌ها:'}
                        </span>
                      );
                    })()}
                    {(selectedStorySources.length > 0 ||
                      selectedStoryArsehs.length > 0 ||
                      selectedStoryGenres.length > 0) && (
                      <button
                        type="button"
                        onClick={() => {
                          onToggleStorySource?.('all');
                          onToggleStoryArseh?.('all');
                          onToggleStoryGenre?.('all');
                        }}
                        className={`text-[12.5px] font-rooznameh font-bold px-2 py-0.5 cursor-pointer shrink-0 ${
                          isDarkMode
                            ? 'text-amber-300 hover:text-amber-200'
                            : 'text-[#8a2e56] hover:text-[#661d3d]'
                        }`}
                      >
                        پاک کردن همه فیلترها
                      </button>
                    )}
                  </div>

                  {/* ۱. فیلتر اختصاصی راویان/توصیه‌کنندگان دسته فعال */}
                  {(storyFilterDropdownMode === 'source' || storyFilterDropdownMode === 'all') && (
                    <div className="space-y-1.5">
                      {storyFilterDropdownMode === 'all' &&
                        (() => {
                          const activeStoryTabInfo = STORY_TABS.find(
                            (t) => t.id === activeStoryCategory
                          );
                          if (activeStoryTabInfo) {
                            return (
                              <div className="px-0.5">
                                <img
                                  src={activeStoryTabInfo.pngSrc}
                                  alt={storySourceFilterTitle || activeStoryTabInfo.label}
                                  draggable={false}
                                  className="h-[39px] sm:h-[42px] w-auto object-contain select-none pointer-events-none -my-[4px]"
                                  style={{ filter: pngTintFilter }}
                                />
                              </div>
                            );
                          }
                          return storySourceFilterTitle ? (
                            <div
                              className={`text-[13.5px] font-rooznameh font-bold px-0.5 leading-tight ${currentTextClass}`}
                            >
                              {storySourceFilterTitle}
                            </div>
                          ) : null;
                        })()}

                      {storySourceFilterDescription && (
                        <p
                          className={`px-0.5 text-[13.5px] sm:text-[14px] leading-[1.52] font-rooznameh ${
                            isDarkMode ? 'text-[#dce3ff]' : 'text-[#283174]'
                          }`}
                        >
                          {storySourceFilterDescription}
                        </p>
                      )}

                      {storySourceOptions.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {storySourceOptions.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onToggleStorySource?.('all')}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: '92px', height: '30px' }}
                            >
                              <BeytShape
                                length={92}
                                step={5.5}
                                color={
                                  selectedStorySources.length === 0
                                    ? isDarkMode
                                      ? '#4456b8'
                                      : currentDeepColor
                                    : currentKatibehBg
                                }
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <div className="relative z-10 flex items-center justify-center px-2 h-full leading-none">
                                <span
                                  className="font-rooznameh font-bold leading-none text-[15px] whitespace-nowrap translate-y-[1px]"
                                  style={{
                                    color:
                                      selectedStorySources.length === 0
                                        ? '#ffffff'
                                        : unselectedCategoryTextColor,
                                  }}
                                >
                                  همه موارد
                                </span>
                              </div>
                            </button>
                          )}

                          {storySourceOptions.map((opt, idx) => {
                            const isSelected = selectedStorySources.includes(opt.id);
                            const activeColor = getSourceOptionSelectedColor(opt, idx);
                            const inactiveTint = getChipTintPair(activeColor, isDarkMode);
                            const chipBgColor = isSelected ? activeColor : inactiveTint.bg;
                            const chipTextColor = isSelected ? '#ffffff' : inactiveTint.text;

                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => onToggleStorySource?.(opt.id)}
                                className="h-[30px] max-w-full px-[14px] inline-flex items-center gap-1.5 cursor-pointer select-none transition-transform active:scale-95"
                                style={{
                                  backgroundColor: chipBgColor,
                                  clipPath:
                                    'polygon(11px 0%, calc(100% - 11px) 0%, calc(100% - 11px) 20%, calc(100% - 5.5px) 20%, calc(100% - 5.5px) 40%, 100% 40%, 100% 60%, calc(100% - 5.5px) 60%, calc(100% - 5.5px) 80%, calc(100% - 11px) 80%, calc(100% - 11px) 100%, 11px 100%, 11px 80%, 5.5px 80%, 5.5px 60%, 0% 60%, 0% 40%, 5.5px 40%, 5.5px 20%, 11px 20%)',
                                }}
                                title={opt.label}
                              >
                                <span
                                  className={`w-[16px] h-[16px] shrink-0 overflow-hidden flex items-center justify-center border ${
                                    isSelected
                                      ? 'bg-white/95 border-white/80 text-[#1f2275]'
                                      : isDarkMode
                                      ? 'bg-[#0f1433]/80'
                                      : 'bg-white/85'
                                  }`}
                                  style={
                                    isSelected
                                      ? undefined
                                      : {
                                          borderColor: `${inactiveTint.text}40`,
                                          color: inactiveTint.text,
                                        }
                                  }
                                >
                                  {opt.avatarSrc ? (
                                    <img
                                      src={opt.avatarSrc}
                                      alt={opt.label}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    <User className="w-2.5 h-2.5" />
                                  )}
                                </span>
                                <span
                                  className="font-rooznameh font-bold leading-none text-[14.5px] sm:text-[15px] whitespace-nowrap truncate translate-y-[1px]"
                                  style={{ color: chipTextColor }}
                                >
                                  {opt.label}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {/* دکمه‌های افزودن/مدیریت متناسب برای بخش‌های شبکه مساجد، اساتید، خانواده و برادران */}
                      {(() => {
                        const addRowConfig =
                          activeStoryCategory === 'masajed' && onOpenMyMasajed
                            ? { label: 'مسجدهای من', width: 108, handler: onOpenMyMasajed }
                            : activeStoryCategory === 'asatid' && onOpenMyAsatid
                            ? { label: 'اساتید من', width: 98, handler: onOpenMyAsatid }
                            : activeStoryCategory === 'khanevadeh' && onOpenMyKhanevadeh
                            ? { label: 'اعضای خانواده من', width: 146, handler: onOpenMyKhanevadeh }
                            : activeStoryCategory === 'baradaran' && onOpenMyBaradaran
                            ? { label: 'برادران من', width: 102, handler: onOpenMyBaradaran }
                            : null;

                        if (!addRowConfig) return null;

                        return (
                          <div className="flex items-center gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                onStoryFilterDropdownModeChange?.('none');
                                addRowConfig.handler();
                              }}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: '27.5px', height: '30px' }}
                              title={addRowConfig.label}
                              aria-label={addRowConfig.label}
                            >
                              <BeytShape
                                length={27.5}
                                step={5.5}
                                color={isDarkMode ? '#3344a6' : currentDeepColor}
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <span
                                className="relative z-10 w-[5.5px] h-[5.5px] block"
                                style={{
                                  backgroundColor: isDarkMode
                                    ? 'rgba(255, 255, 255, 0.52)'
                                    : 'rgba(255, 255, 255, 0.78)',
                                }}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onStoryFilterDropdownModeChange?.('none');
                                addRowConfig.handler();
                              }}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: `${addRowConfig.width}px`, height: '30px' }}
                              title={addRowConfig.label}
                            >
                              <BeytShape
                                length={addRowConfig.width}
                                step={5.5}
                                color={isDarkMode ? '#3344a6' : currentDeepColor}
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <span className="relative z-10 font-rooznameh font-bold text-[15px] text-white leading-none whitespace-nowrap translate-y-[1px]">
                                {addRowConfig.label}
                              </span>
                            </button>
                          </div>
                        );
                      })()}
                    </div>
                  )}

                  {storyFilterDropdownMode === 'all' && (
                    <div
                      className="w-full h-[1.5px] opacity-25"
                      style={{ backgroundColor: currentDeepColor }}
                    />
                  )}

                  {/* ۲. فیلتر عرصه‌های روایت */}
                  {(storyFilterDropdownMode === 'arseh' || storyFilterDropdownMode === 'all') && (
                    <div className="space-y-1.5">
                      {storyFilterDropdownMode === 'all' && (
                        <div className={`text-[12.5px] font-rooznameh font-bold px-0.5 opacity-80 ${currentTextClass}`}>
                          عرصه‌های روایت:
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleStoryArseh?.('all')}
                          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                          style={{ width: '98px', height: '30px' }}
                        >
                          <BeytShape
                            length={98}
                            step={5.5}
                            color={
                              selectedStoryArsehs.length === 0
                                ? isDarkMode
                                  ? '#4456b8'
                                  : currentDeepColor
                                : currentKatibehBg
                            }
                            borderWidth={0}
                            className="absolute inset-0 m-auto"
                          />
                          <div className="relative z-10 flex items-center justify-center px-2 h-full leading-none">
                            <span
                              className="font-rooznameh font-bold leading-none text-[15px] whitespace-nowrap translate-y-[1px]"
                              style={{
                                color:
                                  selectedStoryArsehs.length === 0
                                    ? '#ffffff'
                                    : unselectedCategoryTextColor,
                              }}
                            >
                              همه عرصه‌ها
                            </span>
                          </div>
                        </button>

                        {ARSEH_CONFIG.map((arseh) => {
                          const isSelected = selectedStoryArsehs.includes(arseh.id);
                          const chipLength = getArsehChipLength(arseh.id, arseh.titleFa, 'header');
                          const activeArsehColor = getArsehColor(arseh.id, isDarkMode);
                          const inactiveTint = getChipTintPair(activeArsehColor, isDarkMode);
                          const arsehBg = isSelected ? activeArsehColor : inactiveTint.bg;
                          const arsehLabelColor = isSelected ? '#ffffff' : inactiveTint.text;

                          return (
                            <button
                              key={arseh.id}
                              type="button"
                              onClick={() => onToggleStoryArseh?.(arseh.id)}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: `${chipLength}px`, height: '30px' }}
                              title={arseh.titleFa}
                            >
                              <BeytShape
                                length={chipLength}
                                step={5.5}
                                color={arsehBg}
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <div className="relative z-10 flex items-center justify-center gap-1 px-2 h-full leading-none">
                                <span
                                  className="shrink-0 flex items-center justify-center leading-none"
                                  style={{ color: arsehLabelColor }}
                                >
                                  {renderArsehIcon(arseh.id, 'w-4 h-4')}
                                </span>
                                <span
                                  className="font-rooznameh font-bold leading-none text-[15px] whitespace-nowrap translate-y-[1px]"
                                  style={{ color: arsehLabelColor }}
                                >
                                  {arseh.titleFa}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {storyFilterDropdownMode === 'all' && (
                    <div
                      className="w-full h-[1.5px] opacity-25"
                      style={{ backgroundColor: currentDeepColor }}
                    />
                  )}

                  {/* ۳. فیلتر جنس روایت */}
                  {(storyFilterDropdownMode === 'genre' || storyFilterDropdownMode === 'all') && (
                    <div className="space-y-1.5">
                      {storyFilterDropdownMode === 'all' && (
                        <div className={`text-[12.5px] font-rooznameh font-bold px-0.5 opacity-80 ${currentTextClass}`}>
                          جنس روایت:
                        </div>
                      )}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleStoryGenre?.('all')}
                          className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                          style={{ width: '96px', height: '30px' }}
                        >
                          <BeytShape
                            length={96}
                            step={5.5}
                            color={
                              selectedStoryGenres.length === 0
                                ? isDarkMode
                                  ? '#4456b8'
                                  : currentDeepColor
                                : currentKatibehBg
                            }
                            borderWidth={0}
                            className="absolute inset-0 m-auto"
                          />
                          <div className="relative z-10 flex items-center justify-center px-2 h-full leading-none">
                            <span
                              className="font-rooznameh font-bold leading-none text-[15px] whitespace-nowrap translate-y-[1px]"
                              style={{
                                color:
                                  selectedStoryGenres.length === 0
                                    ? '#ffffff'
                                    : unselectedCategoryTextColor,
                              }}
                            >
                              همه جنس‌ها
                            </span>
                          </div>
                        </button>

                        {STORY_GENRE_CONFIG.map((genre) => {
                          const isSelected = selectedStoryGenres.includes(genre.id);
                          const chipColor = isSelected
                            ? isDarkMode
                              ? genre.activeBgDark
                              : genre.activeBg
                            : isDarkMode
                            ? genre.inactiveBgDark
                            : genre.inactiveBg;
                          const labelColor = isSelected
                            ? '#ffffff'
                            : isDarkMode
                            ? genre.inactiveTextDark
                            : genre.inactiveText;

                          return (
                            <button
                              key={genre.id}
                              type="button"
                              onClick={() => onToggleStoryGenre?.(genre.id)}
                              className="relative shrink-0 flex items-center justify-center cursor-pointer select-none transition-transform active:scale-95"
                              style={{ width: `${genre.chipLength}px`, height: '30px' }}
                              title={genre.label}
                            >
                              <BeytShape
                                length={genre.chipLength}
                                step={5.5}
                                color={chipColor}
                                borderWidth={0}
                                className="absolute inset-0 m-auto"
                              />
                              <div className="relative z-10 flex items-center justify-center px-2 h-full leading-none">
                                <span
                                  className="font-rooznameh font-bold leading-none text-[14.5px] sm:text-[15px] whitespace-nowrap translate-y-[1px]"
                                  style={{ color: labelColor }}
                                >
                                  {genre.label}
                                </span>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </header>
  );
};

// بهینه‌سازی هدر با React.memo برای جلوگیری از بازرندرهای غیرضروری
export const PersianHeader = React.memo(PersianHeaderComponent);
export default PersianHeader;

