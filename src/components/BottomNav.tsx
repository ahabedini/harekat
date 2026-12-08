import React from 'react';
import { BeytShape } from './BeytShape';
import {
  DoubleBlueLine,
  SingleBlueLine,
  COLOR_RECT_BG,
  COLOR_DEEP,
  COLOR_LINE,
  COLOR_RECT_BG_DARK,
  COLOR_LINE_DARK,
  COLOR_DEEP_DARK,
  KATIBEH_WIDTH,
  KATIBEH_HEIGHT,
} from './PersianHeader';
import { PersianKatibehNotch } from './PersianKatibehNotch';
import { WHITE_INK_FILTER } from './ZaroratPngIcon';
import {
  NavGoalsIcon,
  NavTasksIcon,
  NavPlanningIcon,
  NavStoriesIcon,
  NavMyHarekatIcon,
} from './PersianIcons';

// نوع تب‌های اصلی نوار ناوبری پایین
export type MainTabType = 'goals' | 'tasks' | 'planning' | 'stories' | 'myHarekat';

// مشخصات ورودی نوار ناوبری پایین
interface BottomNavProps {
  currentTab: MainTabType;
  onTabChange: (tab: MainTabType) => void;
  isDarkMode?: boolean;
}

// پیکربندی ثابت پنج تب اصلی به ترتیب راست‌به‌چپ فارسی
const BOTTOM_NAV_TABS: readonly {
  id: MainTabType;
  label: string;
  pngSrc: string;
  icon: React.ReactNode;
  activeWidth: number;
  gapClass: string;
  pngOffsetClass: string;
  iconOffsetClass?: string;
}[] = [
  {
    id: 'goals',
    label: 'نظام اهداف',
    pngSrc: '/assets/ui/v2/nav_goals.png',
    icon: <NavGoalsIcon className="w-[18.5px] h-[18.5px] sm:w-[20px] sm:h-[20px]" />,
    activeWidth: 164,
    gapClass: 'gap-0.5',
    pngOffsetClass: '-mr-[2.5px]',
  },
  {
    id: 'tasks',
    label: 'نظام وظائف',
    pngSrc: '/assets/ui/v2/nav_tasks.png',
    icon: <NavTasksIcon className="w-[18.5px] h-[18.5px] sm:w-[20px] sm:h-[20px]" />,
    activeWidth: 156,
    gapClass: 'gap-[3px]',
    pngOffsetClass: '',
  },
  {
    id: 'planning',
    label: 'برنامه ریزی',
    pngSrc: '/assets/ui/v2/nav_planning.png',
    icon: <NavPlanningIcon className="w-[18.5px] h-[18.5px] sm:w-[20px] sm:h-[20px]" />,
    activeWidth: 146,
    gapClass: 'gap-[3px]',
    pngOffsetClass: '',
  },
  {
    id: 'stories',
    label: 'روایت ها',
    pngSrc: '/assets/ui/v2/nav_stories.png',
    icon: <NavStoriesIcon className="w-[18.5px] h-[18.5px] sm:w-[20px] sm:h-[20px]" />,
    activeWidth: 138,
    gapClass: 'gap-0.5',
    pngOffsetClass: '-mr-[2.5px]',
    iconOffsetClass: 'translate-x-[2.5px]',
  },
  {
    id: 'myHarekat',
    label: 'حرکت من',
    pngSrc: '/assets/ui/v2/nav_my_harekat.png',
    icon: <NavMyHarekatIcon className="w-[18.5px] h-[18.5px] sm:w-[20px] sm:h-[20px]" />,
    activeWidth: 142,
    gapClass: 'gap-0',
    pngOffsetClass: '-mr-[6px]',
  },
];

const BottomNavComponent: React.FC<BottomNavProps> = ({ currentTab, onTabChange, isDarkMode = false }) => {
  // رنگ‌های فعال بر اساس حالت روز یا شب
  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const currentKatibehBg = isDarkMode ? '#0b0e24' : '#ffffff';
  const currentInactiveIconColor = isDarkMode ? '#ffffff' : '#1f2275';

  return (
    <nav
      className={`shrink-0 w-full select-none z-30 flex flex-col px-3 sm:px-4 transition-colors ${
        isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
      }`}
      dir="rtl"
    >
      {/* ۱. خط جداکننده تکی بالا (همرنگ مستطیل‌ها - مرز پایینی محوشدگی محتوا) */}
      <SingleBlueLine color={currentLineColor} />

      {/* فاصله استاندارد مقیاس‌پذیر بین خط بالایی و مستطیل ناوبری */}
      <div style={{ height: 'var(--zilou-gap, 6px)' }} />

      {/* ۲. مستطیل اصلی نوار ناوبری پایین */}
      <div
        className="relative w-full h-[64px] sm:h-[66px] px-1 sm:px-2 flex items-center justify-around sm:justify-center sm:gap-2 overflow-visible transition-colors"
        style={{ backgroundColor: currentRectBg }}
      >
        {BOTTOM_NAV_TABS.map((tab) => {
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`group relative flex select-none transition-all duration-300 ease-out active:scale-95 cursor-pointer h-full overflow-visible ${
                isActive
                  ? 'items-center justify-center px-1 text-white'
                  : 'items-end justify-center pb-0 px-0.5'
              }`}
              style={{
                width: isActive ? `${tab.activeWidth}px` : `${KATIBEH_WIDTH}px`,
                minWidth: isActive ? `${tab.activeWidth}px` : `${KATIBEH_WIDTH}px`,
              }}
              title={tab.label}
              aria-label={tab.label}
            >
              {/* کتیبه کشیده برای تب فعال؛ کمی به سمت بالا تنظیم شده تا با دندانه‌های کتیبه‌های کوچک هم‌تراز شود */}
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none -translate-y-[2.5px]">
                <div
                  className="w-full h-full flex items-center justify-center"
                  style={{
                    transformOrigin: 'center center',
                    transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
                    opacity: isActive ? 1 : 0,
                    transition:
                      'transform 320ms cubic-bezier(0.16, 1, 0.3, 1), opacity 200ms ease-out',
                  }}
                >
                  <BeytShape
                    length={tab.activeWidth}
                    step={7.5}
                    color={currentDeepColor}
                    borderWidth={0}
                    className="w-full h-auto"
                  />
                </div>
              </div>

              {/* کتیبه کوچک پله‌ای برای تب‌های غیرفعال */}
              {!isActive && (
                <PersianKatibehNotch
                  orientation="bottom"
                  width={KATIBEH_WIDTH}
                  height={KATIBEH_HEIGHT}
                  color={currentKatibehBg}
                  borderWidth={0}
                  className="pointer-events-none align-bottom mb-0"
                >
                  <span
                    className="flex items-center justify-center leading-none transition-transform group-hover:scale-105"
                    style={{ color: currentInactiveIconColor }}
                  >
                    {tab.icon}
                  </span>
                </PersianKatibehNotch>
              )}

              {/* آیکون و خطاطی PNG تب فعال */}
              {isActive && (
                <div
                  className={`relative z-10 flex items-center justify-center ${tab.gapClass} px-2 h-full overflow-visible -translate-y-[2.5px]`}
                  style={{
                    transformOrigin: 'center center',
                    transform: isActive ? 'scaleX(1)' : 'scaleX(0.7)',
                    opacity: isActive ? 1 : 0,
                    transition:
                      'transform 300ms cubic-bezier(0.16, 1, 0.3, 1), opacity 220ms ease-out',
                  }}
                >
                  <span
                    className={`shrink-0 text-white flex items-center justify-center leading-none ${
                      tab.iconOffsetClass || ''
                    }`}
                  >
                    {tab.icon}
                  </span>
                  <img
                    src={tab.pngSrc}
                    alt={tab.label}
                    draggable={false}
                    className={`h-[39px] sm:h-[42px] w-auto shrink-0 object-contain select-none pointer-events-none -translate-y-[4px] ${tab.pngOffsetClass}`}
                    style={{ filter: WHITE_INK_FILTER }}
                  />
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* فاصله استاندارد مقیاس‌پذیر بین مستطیل ناوبری و خطوط دوگانه پایینی */}
      <div style={{ height: 'var(--zilou-gap, 8px)' }} />

      {/* ۳. دو خط موازی پایینی قاب زیلو */}
      <DoubleBlueLine color={currentLineColor} />

      {/* فاصله استاندارد مقیاس‌پذیر تا انتهای برنامه */}
      <div style={{ height: 'var(--zilou-gap, 8px)' }} />
    </nav>
  );
};

// بهینه‌سازی نوار پایین با React.memo
export const BottomNav = React.memo(BottomNavComponent);
export default BottomNav;

