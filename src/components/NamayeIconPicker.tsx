import React from 'react';
import { Arseh, NamayeKarIcon } from '../types';
import {
  ArsehMaanviIcon,
  ArsehElmiIcon,
  ArsehMaharatiIcon,
  ArsehBasiratiIcon,
  ArsehKariIcon,
  ArsehKhanevadehIcon,
  ArsehJesmaniIcon,
  WalkingPersonIcon,
  renderArsehIcon,
} from './PersianIcons';
import {
  CarpetCornerBracket,
  COLOR_RECT_BG,
  COLOR_DEEP,
  COLOR_RECT_BG_DARK,
  COLOR_DEEP_DARK,
} from './PersianHeader';
import {
  BookOpen,
  BookMarked,
  Heart,
  HeartHandshake,
  Sun,
  Moon,
  Sparkles,
  Globe,
  Phone,
  PenTool,
  Laptop,
  Target,
  Calendar,
  Wallet,
  Mic,
  Gift,
  BedDouble,
  Utensils,
  Home,
  Compass,
  Coffee,
  Headphones,
  Droplets,
  GraduationCap,
  X,
} from 'lucide-react';

// دسته‌بندی‌های قابل انتخاب در پنجره انتخاب نماد
export type NamayeCategory = 'all' | 'spiritual' | 'study' | 'work' | 'life';

// ساختار هر آیتم نماد کار در فهرست انتخابگر
export interface NamayeCatalogItem {
  id: NamayeKarIcon;
  label: string;
  category: Exclude<NamayeCategory, 'all'>;
}

// فهرست کامل نمادهای کار به تفکیک موضوع
export const NAMAYE_ICON_CATALOG: NamayeCatalogItem[] = [
  // معنوی و اخلاقی
  { id: 'mosque', label: 'مسجد و عبادت', category: 'spiritual' },
  { id: 'quran', label: 'قرآن و دعا', category: 'spiritual' },
  { id: 'prayer', label: 'مراقبه و دل', category: 'spiritual' },
  { id: 'moon', label: 'شب‌زنده‌داری', category: 'spiritual' },
  { id: 'personal', label: 'رشد اخلاقی', category: 'spiritual' },

  // علمی، فکری و مهارتی
  { id: 'light', label: 'علمی و ایده', category: 'study' },
  { id: 'book', label: 'مطالعه کتاب', category: 'study' },
  { id: 'study', label: 'تحصیل و پژوهش', category: 'study' },
  { id: 'pen', label: 'نگارش و تدوین', category: 'study' },
  { id: 'brain', label: 'تفکر و بصیرت', category: 'study' },
  { id: 'laptop', label: 'فناوری و کد', category: 'study' },
  { id: 'skill', label: 'مهارت‌آموزی', category: 'study' },

  // کاری، تشکیلاتی و برنامه‌ریزی
  { id: 'work', label: 'کار و پروژه', category: 'work' },
  { id: 'target', label: 'هدف و مسیر', category: 'work' },
  { id: 'calendar', label: 'قرار و زمان‌بندی', category: 'work' },
  { id: 'mic', label: 'جلسه و تدریس', category: 'work' },
  { id: 'wallet', label: 'مالی و انفاق', category: 'work' },
  { id: 'phone', label: 'تماس و پیگیری', category: 'work' },

  // سلامت، خانواده و زندگی روزمره
  { id: 'sport', label: 'ورزش و تحرک', category: 'life' },
  { id: 'health', label: 'سلامت و تندرستی', category: 'life' },
  { id: 'family', label: 'خانواده و جمع', category: 'life' },
  { id: 'gift', label: 'صلح و محبت', category: 'life' },
  { id: 'earth', label: 'امور اجتماعی', category: 'life' },
  { id: 'sun', label: 'سحر و انرژی', category: 'life' },
  { id: 'sleep', label: 'خواب و قیلوله', category: 'life' },
  { id: 'food', label: 'تغذیه', category: 'life' },
  { id: 'home', label: 'امور منزل', category: 'life' },
  { id: 'travel', label: 'سفر و حرکت', category: 'life' },
  { id: 'coffee', label: 'استراحت و گپ', category: 'life' },
  { id: 'music', label: 'صوت و پادکست', category: 'life' },
];

// رندر آیکون نمای کار بر اساس شناسه نماد انتخابی یا عرصه پیش‌فرض
export function renderNamayeKarIcon(
  icon: NamayeKarIcon | undefined,
  arsehKar?: Arseh,
  className = 'w-4 h-4'
): React.ReactNode {
  switch (icon) {
    case 'mosque':
      return <ArsehMaanviIcon className={className} />;
    case 'quran':
      return <BookMarked className={className} />;
    case 'prayer':
      return <HeartHandshake className={className} />;
    case 'moon':
      return <Moon className={className} />;
    case 'light':
      return <ArsehElmiIcon className={className} />;
    case 'book':
      return <BookOpen className={className} />;
    case 'study':
      return <GraduationCap className={className} />;
    case 'pen':
      return <PenTool className={className} />;
    case 'brain':
      return <ArsehBasiratiIcon className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'skill':
      return <ArsehMaharatiIcon className={className} />;
    case 'work':
      return <ArsehKariIcon className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'mic':
      return <Mic className={className} />;
    case 'family':
      return <ArsehKhanevadehIcon className={className} />;
    case 'phone':
      return <Phone className={className} />;
    case 'gift':
      return <Gift className={className} />;
    case 'sport':
      return <WalkingPersonIcon className={className} />;
    case 'health':
      return <ArsehJesmaniIcon className={className} />;
    case 'sleep':
      return <BedDouble className={className} />;
    case 'food':
      return <Utensils className={className} />;
    case 'home':
      return <Home className={className} />;
    case 'travel':
      return <Compass className={className} />;
    case 'sun':
      return <Sun className={className} />;
    case 'shower':
      return <Droplets className={className} />;
    case 'coffee':
      return <Coffee className={className} />;
    case 'music':
      return <Headphones className={className} />;
    case 'personal':
      return <Sparkles className={className} />;
    case 'earth':
      return <Globe className={className} />;
    default:
      if (arsehKar !== undefined) return renderArsehIcon(arsehKar, className);
      return <Globe className={className} />;
  }
}

// مشخصات ورودی پنجره انتخاب نماد
interface NamayeIconPickerProps {
  selected: NamayeKarIcon;
  onSelect: (icon: NamayeKarIcon) => void;
  onClose?: () => void;
  isDarkMode?: boolean;
}

const NamayeIconPickerComponent: React.FC<NamayeIconPickerProps> = ({
  selected,
  onSelect,
  onClose,
  isDarkMode = false,
}) => {
  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const activeBg = isDarkMode ? '#3344a6' : '#1f2275';

  return (
    <div
      className="relative mt-1.5 p-[10px] transition-colors select-none"
      style={{
        backgroundColor: currentRectBg,
        boxShadow: `inset 0 0 0 2px ${currentDeepColor}`,
      }}
      dir="rtl"
    >
      <CarpetCornerBracket position="tr" color={currentDeepColor} size={9} />
      <CarpetCornerBracket position="tl" color={currentDeepColor} size={9} />
      <CarpetCornerBracket position="br" color={currentDeepColor} size={9} />
      <CarpetCornerBracket position="bl" color={currentDeepColor} size={9} />

      <div className="flex items-start gap-1.5">
        {/* شبکه فشرده و یکدست فقط شامل نمادها کنار هم */}
        <div className="flex-1 grid grid-cols-6 sm:grid-cols-8 gap-1.5 max-h-[168px] overflow-y-auto no-scrollbar">
          {NAMAYE_ICON_CATALOG.map((item) => {
            const isSelected = selected === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelect(item.id)}
                title={item.label}
                aria-label={item.label}
                className={`h-8 w-full flex items-center justify-center border cursor-pointer transition-all active:scale-95 ${
                  isSelected
                    ? 'text-white border-transparent shadow-xs'
                    : isDarkMode
                    ? 'bg-[#0b0e24]/75 text-[#dce3ff] border-[#4456b8]/40 hover:bg-[#141a42]'
                    : 'bg-white/90 text-[#1f2275] border-[#1f2275]/20 hover:bg-white'
                }`}
                style={isSelected ? { backgroundColor: activeBg } : undefined}
              >
                {renderNamayeKarIcon(item.id, undefined, 'w-[18px] h-[18px]')}
              </button>
            );
          })}
        </div>

        {/* دکمه ضربدر بستن در کنار فهرست نمادها */}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className={`w-8 h-8 shrink-0 flex items-center justify-center border cursor-pointer transition-opacity hover:opacity-75 ${
              isDarkMode
                ? 'bg-[#0b0e24]/75 text-[#dce3ff] border-[#4456b8]/40'
                : 'bg-white/90 text-[#1f2275] border-[#1f2275]/20'
            }`}
            aria-label="بستن منوی نمادها"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        )}
      </div>
    </div>
  );
};

// بهینه‌سازی پنجره انتخاب نماد با React.memo
export const NamayeIconPicker = React.memo(NamayeIconPickerComponent);

