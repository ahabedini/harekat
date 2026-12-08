import { Arseh, JenseRevayatType, StoryCategory } from '../types';

// ساختار نگهداری رنگ‌های هر عرصه در حالت روز و شب
export interface ArsehColorSet {
  color: string; // رنگ پایه کتیبه کوچک و کشیده در حالت روز
  colorDark: string; // رنگ پایه در حالت شب
  hoverColor: string; // رنگ هنگام هاور در حالت روز
  hoverColorDark: string; // رنگ هنگام هاور در حالت شب
  badgeBg: string; // پس‌زمینه نشانگر فرعی
  textColor: string; // رنگ متن روی کتیبه (سفید با کنتراست استاندارد)
  accentBorder: string; // رنگ حاشیه ظریف هماهنگ
  nameFa: string; // نام فارسی عرصه
}

/**
 * پالت هم‌خانواده زیلو میبد برای عرصه‌های هشت‌گانه زندگی:
 * تمام رنگ‌ها از خانواده لاجوردی، کبالت، نیلی و سرمه‌ای تم اصلی (#1f2275 و #dbe1f6) انتخاب شده‌اند
 * تا ضمن یکدستی بصری با بافت زیلو، تفکیک شفاف و کنتراست خوانا (>4.5:1) با متن سفید داشته باشند.
 */
export const ARSEH_COLOR_MAP: Record<Arseh, ArsehColorSet> = {
  // ۱. معنویت: لاجوردی فیروزه‌ای اصیل
  [Arseh.Maanvi]: {
    color: '#1e4e79',
    colorDark: '#2a679e',
    hoverColor: '#245b8c',
    hoverColorDark: '#3379b8',
    badgeBg: '#143452',
    textColor: '#ffffff',
    accentBorder: '#5b8fbf',
    nameFa: 'معنویت',
  },
  // ۲. علم: آبی کبالت روشن‌تر
  [Arseh.Elmi]: {
    color: '#2c539e',
    colorDark: '#3d6bc4',
    hoverColor: '#3460b5',
    hoverColorDark: '#4a7cd9',
    badgeBg: '#1d3769',
    textColor: '#ffffff',
    accentBorder: '#6f94db',
    nameFa: 'علم',
  },
  // ۳. مهارت: نیلی اصیل زیلو
  [Arseh.Maharati]: {
    color: '#263487',
    colorDark: '#3648ad',
    hoverColor: '#2e3e9e',
    hoverColorDark: '#4256c4',
    badgeBg: '#192259',
    textColor: '#ffffff',
    accentBorder: '#6475cf',
    nameFa: 'مهارت',
  },
  // ۴. فکر و بصیرت: بنفش نیلی شاهانه
  [Arseh.Basirati]: {
    color: '#433585',
    colorDark: '#5948ab',
    hoverColor: '#4e3f99',
    hoverColorDark: '#6956c2',
    badgeBg: '#2c2357',
    textColor: '#ffffff',
    accentBorder: '#8273cc',
    nameFa: 'فکر و بصیرت',
  },
  // ۵. کار و تشکیلات: سرمه‌ای فولادی
  [Arseh.KariTashkilati]: {
    color: '#283a5e',
    colorDark: '#395182',
    hoverColor: '#314670',
    hoverColorDark: '#456199',
    badgeBg: '#1b2740',
    textColor: '#ffffff',
    accentBorder: '#6279a6',
    nameFa: 'کار و تشکیلات',
  },
  // ۶. خانواده و روابط اجتماعی: یاقوتی نیلی ملایم
  [Arseh.Khanevadeh]: {
    color: '#4c3d7d',
    colorDark: '#6452a3',
    hoverColor: '#58478f',
    hoverColorDark: '#7460ba',
    badgeBg: '#322854',
    textColor: '#ffffff',
    accentBorder: '#897abf',
    nameFa: 'خانواده و روابط اجتماعی',
  },
  // ۷. سلامت جسم و کارهای شخصی: آبی یشمی سربی
  [Arseh.Jesmani]: {
    color: '#25546b',
    colorDark: '#326f8c',
    hoverColor: '#2d637d',
    hoverColorDark: '#3c83a3',
    badgeBg: '#193847',
    textColor: '#ffffff',
    accentBorder: '#5c91ab',
    nameFa: 'سلامت جسم و کارهای شخصی',
  },
  // ۸. مقدماتی / عمومی: لاجوردی مبنای حرکت
  [Arseh.Moghadamati]: {
    color: '#1f2275',
    colorDark: '#3344a6',
    hoverColor: '#272b8f',
    hoverColorDark: '#4054bf',
    badgeBg: '#15174f',
    textColor: '#ffffff',
    accentBorder: '#5b63bf',
    nameFa: 'عمومی',
  },
};

// رنگ‌های دایره نوتیف و روبان معرفی هر دسته در بخش روایت‌ها
export const STORY_CATEGORY_BADGE_COLORS: Record<StoryCategory, string> = {
  emam: '#428ef2',
  masajed: '#7dc242',
  asatid: '#22b8cc',
  khanevadeh: '#d98a2b',
  baradaran: '#4f5bd5',
  followers: '#b84774',
  harekat: '#2b3c9e',
};

export const STORY_CATEGORY_BADGE_GLOWS: Record<StoryCategory, string> = {
  emam: 'rgba(66, 142, 242, 0.32)',
  masajed: 'rgba(125, 194, 66, 0.32)',
  asatid: 'rgba(34, 184, 204, 0.32)',
  khanevadeh: 'rgba(217, 138, 43, 0.3)',
  baradaran: 'rgba(79, 91, 213, 0.3)',
  followers: 'rgba(184, 71, 116, 0.3)',
  harekat: 'rgba(43, 60, 158, 0.3)',
};

// رنگ‌های کمی تیره‌تر و نیمه‌شفاف برای روبان مورب توصیه‌کننده روی کادر روایت‌ها
export const STORY_RECOMMEND_RIBBON_COLORS: Record<StoryCategory, string> = {
  emam: 'rgba(43, 108, 199, 0.80)',
  masajed: 'rgba(88, 148, 38, 0.80)',
  asatid: 'rgba(21, 140, 158, 0.80)',
  khanevadeh: 'rgba(176, 104, 22, 0.80)',
  baradaran: 'rgba(56, 67, 173, 0.80)',
  followers: 'rgba(148, 46, 87, 0.80)',
  harekat: 'rgba(29, 42, 125, 0.82)',
};

// طیف سبز روشن (مسجد) تا سبز سیدی (شبکه مساجد عالم) برای کتیبه‌های انتخاب‌شده شبکه مساجد
const MASAJED_GREEN_SPECTRUM_LIGHT = [
  '#45a456', // سطح ۰: مسجد (سبز روشن)
  '#379049', // سطح ۱: بخش مرکزی
  '#2a7c3e', // سطح ۲: شهرستان
  '#1e6934', // سطح ۳: استان
  '#12562a', // سطح ۴: کشور ایران
  '#09441f', // سطح ۵: عالم (سبز سیدی)
];

const MASAJED_GREEN_SPECTRUM_DARK = [
  '#52ba65',
  '#42a356',
  '#338d48',
  '#25783c',
  '#186431',
  '#0c5025',
];

export const getMasajedSpectrumColor = (
  hierarchyLevel = 0,
  isDarkMode = false
): string => {
  const palette = isDarkMode ? MASAJED_GREEN_SPECTRUM_DARK : MASAJED_GREEN_SPECTRUM_LIGHT;
  const clamped = Math.max(0, Math.min(palette.length - 1, Math.round(hierarchyLevel)));
  return palette[clamped];
};

// رنگ‌های رندومِ ثابت و خوانا برای کتیبه‌های انتخاب‌شده سایر بخش‌های روایت‌ها
const STORY_SOURCE_PALETTE_LIGHT = [
  '#2b5ca8',
  '#8e3a6d',
  '#1c7d77',
  '#b8691e',
  '#5243a8',
  '#2a7b4e',
  '#a6414a',
  '#34739c',
  '#7948a6',
  '#b55836',
];

const STORY_SOURCE_PALETTE_DARK = [
  '#3d72c4',
  '#ab4c85',
  '#25968f',
  '#cf7d2d',
  '#6a5ac4',
  '#359660',
  '#c2505a',
  '#448cba',
  '#915ec2',
  '#cf6f4a',
];

export const getStorySourceRandomColor = (
  optionId: string,
  index = 0,
  isDarkMode = false
): string => {
  const palette = isDarkMode ? STORY_SOURCE_PALETTE_DARK : STORY_SOURCE_PALETTE_LIGHT;
  let hash = index * 31;
  for (let i = 0; i < optionId.length; i += 1) {
    hash = (hash * 33 + optionId.charCodeAt(i)) >>> 0;
  }
  return palette[(hash + index) % palette.length];
};

const parseHexColor = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  const num = parseInt(clean.slice(0, 6), 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

const mixHexColors = (hexA: string, hexB: string, weightB: number): string => {
  const [r1, g1, b1] = parseHexColor(hexA);
  const [r2, g2, b2] = parseHexColor(hexB);
  const wA = 1 - weightB;
  const r = Math.round(r1 * wA + r2 * weightB);
  const g = Math.round(g1 * wA + g2 * weightB);
  const b = Math.round(b1 * wA + b2 * weightB);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

// تولید رنگ پس‌زمینه کمرنگ و متن خوانا برای حالت انتخاب‌نشده کتیبه‌های فیلتر (هم‌تراز با کتیبه‌های جنس روایت)
export const getChipTintPair = (
  baseHex: string,
  isDarkMode = false
): { bg: string; text: string } => {
  if (isDarkMode) {
    return {
      bg: mixHexColors(baseHex, '#0d122e', 0.72),
      text: mixHexColors(baseHex, '#ffffff', 0.68),
    };
  }
  return {
    bg: mixHexColors(baseHex, '#ffffff', 0.87),
    text: mixHexColors(baseHex, '#0b0e24', 0.16),
  };
};

// محاسبه طول متناسب و شکیل کتیبه‌های عرصه‌ها بر اساس تعداد حروف (با حداقل طول زیبا برای عناوین کوتاه)
export const getArsehChipLength = (
  arseh: Arseh,
  titleFa: string,
  variant: 'header' | 'modal' = 'header'
): number => {
  if (variant === 'modal') {
    switch (arseh) {
      case Arseh.Elmi:
        return 96;
      case Arseh.Maharati:
        return 100;
      case Arseh.Maanvi:
        return 104;
      case Arseh.Jesmani:
        return 202;
      case Arseh.Basirati:
        return 132;
      case Arseh.KariTashkilati:
        return 144;
      case Arseh.Khanevadeh:
        return 194;
      default:
        return Math.max(98, Math.round(62 + titleFa.length * 5.8));
    }
  }

  switch (arseh) {
    case Arseh.Elmi:
      return 88;
    case Arseh.Maharati:
      return 92;
    case Arseh.Maanvi:
      return 96;
    case Arseh.Jesmani:
      return 188;
    case Arseh.Basirati:
      return 122;
    case Arseh.KariTashkilati:
      return 134;
    case Arseh.Khanevadeh:
      return 180;
    default:
      return Math.max(88, Math.round(56 + titleFa.length * 5.4));
  }
};

// برگرداندن رنگ اصلی کارت براساس عرصه و وضعیت شب/روز
export const getArsehColor = (arseh?: Arseh, isDarkMode = false): string => {
  if (arseh === undefined || !(arseh in ARSEH_COLOR_MAP)) {
    return isDarkMode
      ? ARSEH_COLOR_MAP[Arseh.Moghadamati].colorDark
      : ARSEH_COLOR_MAP[Arseh.Moghadamati].color;
  }
  const set = ARSEH_COLOR_MAP[arseh];
  return isDarkMode ? set.colorDark : set.color;
};

// برگرداندن رنگ حالت هاور براساس عرصه و وضعیت شب/روز
export const getArsehHoverColor = (arseh?: Arseh, isDarkMode = false): string => {
  if (arseh === undefined || !(arseh in ARSEH_COLOR_MAP)) {
    return isDarkMode
      ? ARSEH_COLOR_MAP[Arseh.Moghadamati].hoverColorDark
      : ARSEH_COLOR_MAP[Arseh.Moghadamati].hoverColor;
  }
  const set = ARSEH_COLOR_MAP[arseh];
  return isDarkMode ? set.hoverColorDark : set.hoverColor;
};

// برگرداندن رنگ چند درجه تیره‌تر و پررنگ‌تر از رنگ اصلی عرصه برای مستطیل زیر کتیبه راوی
export const getArsehDarkerShade = (arseh?: Arseh, isDarkMode = false): string => {
  if (arseh === undefined || !(arseh in ARSEH_COLOR_MAP)) {
    const fallback = ARSEH_COLOR_MAP[Arseh.Moghadamati];
    return isDarkMode ? fallback.color : fallback.badgeBg;
  }
  const set = ARSEH_COLOR_MAP[arseh];
  return isDarkMode ? set.color : set.badgeBg;
};

// ============================================================================
// پیکربندی رنگ و عنوان هفت جنس روایت به ترتیب ثابت بخش «روایت‌ها»
// ============================================================================

export interface StoryGenreThemeItem {
  id: JenseRevayatType;
  label: string;
  chipLength: number;
  activeBg: string;
  activeBgDark: string;
  inactiveBg: string;
  inactiveBgDark: string;
  inactiveText: string;
  inactiveTextDark: string;
  badgeOverlayBg: string;
  badgeOverlayBgDark: string;
}

export const STORY_GENRE_CONFIG: readonly StoryGenreThemeItem[] = [
  {
    id: 'masale',
    label: 'روایت مسئله',
    chipLength: 96,
    activeBg: '#992c4e',
    activeBgDark: '#ba3a63',
    inactiveBg: '#faeef2',
    inactiveBgDark: '#361425',
    inactiveText: '#872141',
    inactiveTextDark: '#ffbfd2',
    badgeOverlayBg: 'rgba(153, 44, 78, 0.78)',
    badgeOverlayBgDark: 'rgba(186, 58, 99, 0.8)',
  },
  {
    id: 'haghighat',
    label: 'روایت حقیقت',
    chipLength: 100,
    activeBg: '#0f6b73',
    activeBgDark: '#198b94',
    inactiveBg: '#ebf7f8',
    inactiveBgDark: '#0f2d33',
    inactiveText: '#0c5960',
    inactiveTextDark: '#9ef0f7',
    badgeOverlayBg: 'rgba(15, 107, 115, 0.78)',
    badgeOverlayBgDark: 'rgba(25, 139, 148, 0.8)',
  },
  {
    id: 'ghese',
    label: 'روایت قصه',
    chipLength: 92,
    activeBg: '#a65817',
    activeBgDark: '#c97126',
    inactiveBg: '#fcf3eb',
    inactiveBgDark: '#38210d',
    inactiveText: '#8c4710',
    inactiveTextDark: '#ffd0a6',
    badgeOverlayBg: 'rgba(166, 88, 23, 0.78)',
    badgeOverlayBgDark: 'rgba(201, 113, 38, 0.8)',
  },
  {
    id: 'ayandeh',
    label: 'روایت آینده (رویا)',
    chipLength: 132,
    activeBg: '#5e389c',
    activeBgDark: '#7a52bf',
    inactiveBg: '#f3eefb',
    inactiveBgDark: '#231642',
    inactiveText: '#4f2c87',
    inactiveTextDark: '#d8c2ff',
    badgeOverlayBg: 'rgba(94, 56, 156, 0.78)',
    badgeOverlayBgDark: 'rgba(122, 82, 191, 0.8)',
  },
  {
    id: 'gozashteh',
    label: 'روایت گذشته (تاریخ)',
    chipLength: 136,
    activeBg: '#6e522b',
    activeBgDark: '#8f6e3f',
    inactiveBg: '#f8f3ec',
    inactiveBgDark: '#2e2313',
    inactiveText: '#5e4522',
    inactiveTextDark: '#ebd5b0',
    badgeOverlayBg: 'rgba(110, 82, 43, 0.78)',
    badgeOverlayBgDark: 'rgba(143, 110, 63, 0.8)',
  },
  {
    id: 'hal',
    label: 'روایت حال (خبر)',
    chipLength: 122,
    activeBg: '#1c6e4b',
    activeBgDark: '#279164',
    inactiveBg: '#ecf7f2',
    inactiveBgDark: '#103023',
    inactiveText: '#15593c',
    inactiveTextDark: '#a7f0cf',
    badgeOverlayBg: 'rgba(28, 110, 75, 0.78)',
    badgeOverlayBgDark: 'rgba(39, 145, 100, 0.8)',
  },
  {
    id: 'tolid',
    label: 'روایت تولید',
    chipLength: 96,
    activeBg: '#25548f',
    activeBgDark: '#366fb8',
    inactiveBg: '#edf3fa',
    inactiveBgDark: '#132542',
    inactiveText: '#1d4578',
    inactiveTextDark: '#b5d4ff',
    badgeOverlayBg: 'rgba(37, 84, 143, 0.78)',
    badgeOverlayBgDark: 'rgba(54, 111, 184, 0.8)',
  },
] as const;

export const STORY_GENRE_MAP: Record<JenseRevayatType, StoryGenreThemeItem> =
  STORY_GENRE_CONFIG.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {} as Record<JenseRevayatType, StoryGenreThemeItem>);

