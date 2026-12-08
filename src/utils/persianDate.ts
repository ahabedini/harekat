// توابع کمکی تبدیل ارقام، تقویم دقیق جلالی (شمسی)، مدیریت بازه‌های برنامه‌ریزی و محاسبه زمان

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

// تبدیل تمام ارقام لاتین درون رشته یا عدد به ارقام فارسی
export function toPersianDigits(input: string | number | undefined | null): string {
  if (input === undefined || input === null) return '';
  const str = input.toString();
  return str.replace(/\d/g, (d) => PERSIAN_DIGITS[parseInt(d, 10)]);
}

// تبدیل ارقام فارسی و عربی به ارقام انگلیسی استاندارد برای پردازش‌های ریاضی و تاریخ
export function toEnglishDigits(str: string): string {
  return str
    .replace(/[۰-۹]/g, (w) => PERSIAN_DIGITS.indexOf(w).toString())
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
}

// فهرست روزهای هفته به ترتیب تقویم ایرانی (شنبه = ۰ تا جمعه = ۶)
export const PERSIAN_WEEKDAYS = [
  { id: 0, name: 'شنبه', short: 'ش' },
  { id: 1, name: 'یکشنبه', short: 'ی' },
  { id: 2, name: 'دوشنبه', short: 'د' },
  { id: 3, name: 'سه‌شنبه', short: 'س' },
  { id: 4, name: 'چهارشنبه', short: 'چ' },
  { id: 5, name: 'پنجشنبه', short: 'پ' },
  { id: 6, name: 'جمعه', short: 'ج' },
];

// نام ۱۲ ماه سال هجری شمسی
export const PERSIAN_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

// مدل یک روز در نوار تاریخ
export interface WeekDayItem {
  key: string; // فرمت YYYY-MM-DD
  dayIndex: number; // اندیس روز هفته (۰ تا ۶)
  dayName: string; // نام فارسی روز هفته
  dayNumber: number; // شماره روز در ماه
  label: string; // نمایش خلاصه مثل "شنبه | ۱۲"
  fullLabel: string; // نمایش کامل مثل "شنبه ۱۲ دی"
}

// ساختار خام یک بازه برنامه‌ریزی
export interface PlanningDateRange {
  startKey: string; // تاریخ شروع مثل "1405-08-24"
  endKey: string; // تاریخ پایان مثل "1405-08-30"
  lengthDays: number; // تعداد کل روزهای بازه
}

// رکورد ذخیره‌شده بازه برنامه‌ریزی با وضعیت نمایش/مخفی
export interface PlanningRangeRecord extends PlanningDateRange {
  id: string;
  visible: boolean;
  createdAt: string;
}

// آیتم غنی‌شده روز در نوار تاریخ که نوع بازه (امروز/قبلی/آینده) را مشخص می‌کند
export interface PlanningStripItem extends WeekDayItem {
  rangeId: string;
  rangeKind: 'current' | 'past' | 'future';
  rangeIndex: number;
}

// --- هسته ریاضی خالص تبدیل تقویم میلادی و جلالی به عدد روز ژولین (بدون وابستگی بیرونی و کاملاً آفلاین) ---
function divInt(a: number, b: number): number {
  return Math.trunc(a / b);
}

function modInt(a: number, b: number): number {
  return a - Math.trunc(a / b) * b;
}

// تبدیل تاریخ میلادی به شماره روز ژولین
function g2d(gy: number, gm: number, gd: number): number {
  let d =
    divInt((gy + divInt(gm - 8, 6) + 100100) * 1461, 4) +
    divInt(153 * modInt(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - divInt(divInt(gy + 100100 + divInt(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}

// تبدیل شماره روز ژولین به تاریخ میلادی
function d2g(jdn: number): { gy: number; gm: number; gd: number } {
  let j = 4 * jdn + 139361631;
  j = j + divInt(divInt(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = divInt(modInt(j, 1461), 4) * 5 + 308;
  const gd = divInt(modInt(i, 153), 5) + 1;
  const gm = modInt(divInt(i, 153), 12) + 1;
  const gy = divInt(j, 1461) - 100100 + divInt(8 - gm, 6);
  return { gy, gm, gd };
}

// محاسبه کبیسه‌بودن سال جلالی و روز آغاز بهار (نوروز) در تقویم میلادی
function jalCal(jy: number): { leap: number; gy: number; march: number } {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const bl = breaks.length;
  const gy = jy + 621;
  let leapJ = -14;
  let jp = breaks[0];
  let jump = 0;
  let n: number;

  for (let i = 1; i < bl; i += 1) {
    const jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ = leapJ + divInt(jump, 33) * 8 + divInt(modInt(jump, 33), 4);
    jp = jm;
  }

  n = jy - jp;
  leapJ = leapJ + divInt(n, 33) * 8 + divInt(modInt(n, 33) + 3, 4);
  if (modInt(jump, 33) === 4 && jump - n === 4) {
    leapJ += 1;
  }

  const leapG = divInt(gy, 4) - divInt((divInt(gy, 100) + 1) * 3, 4) - 150;
  const march = 20 + leapJ - leapG;

  if (jump - n < 6) {
    n = n - jump + divInt(jump + 4, 33) * 33;
  }
  let leap = modInt(modInt(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;

  return { leap, gy, march };
}

// تبدیل تاریخ جلالی (سال/ماه/روز) به شماره روز ژولین
export function j2d(jy: number, jm: number, jd: number): number {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - divInt(jm, 7) * (jm - 7) + jd - 1;
}

// تبدیل شماره روز ژولین به تاریخ جلالی
export function d2j(jdn: number): { jy: number; jm: number; jd: number } {
  const gy = d2g(jdn).gy;
  let jy = gy - 621;
  const r = jalCal(jy);
  const jdn1f = g2d(gy, 3, r.march);
  let k = jdn - jdn1f;

  if (k >= 0) {
    if (k <= 185) {
      const jm = 1 + divInt(k, 31);
      const jd = modInt(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  const jm = 7 + divInt(k, 30);
  const jd = modInt(k, 30) + 1;
  return { jy, jm, jd };
}

// بررسی کبیسه‌بودن سال جلالی
export function isJalaliLeapYear(jy: number): boolean {
  return jalCal(jy).leap === 0;
}

// تعداد روزهای یک ماه مشخص در سال جلالی
export function getJalaliMonthLength(jy: number, jm: number): number {
  if (jm <= 6) return 31;
  if (jm <= 11) return 30;
  return isJalaliLeapYear(jy) ? 30 : 29;
}

// به دست آوردن اندیس روز هفته (۰ = شنبه .. ۶ = جمعه)
export function getJalaliWeekdayIndex(jy: number, jm: number, jd: number): number {
  const jdn = j2d(jy, jm, jd);
  return ((jdn + 2) % 7 + 7) % 7;
}

// تجزیه و اعتبارسنجی رشته تاریخ جلالی با فرمت YYYY-MM-DD
export function parseJalaliKey(key: string): { jy: number; jm: number; jd: number } | null {
  if (typeof key !== 'string') return null;
  const parts = toEnglishDigits(key)
    .split('-')
    .map((p) => parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [jy, jm, jd] = parts;
  if (jy < 1300 || jy > 1600 || jm < 1 || jm > 12 || jd < 1 || jd > 31) return null;
  return { jy, jm, jd };
}

// قالب‌بندی اجزای تاریخ به رشته استاندارد YYYY-MM-DD
export function formatJalaliKey(jy: number, jm: number, jd: number): string {
  return `${String(jy).padStart(4, '0')}-${String(jm).padStart(2, '0')}-${String(jd).padStart(2, '0')}`;
}

// دریافت کلید تاریخ جلالی امروز سیستم کاربر
export function getTodayJalaliKey(): string {
  const now = new Date();
  const jdn = g2d(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const { jy, jm, jd } = d2j(jdn);
  return formatJalaliKey(jy, jm, jd);
}

// افزودن یا کم کردن تعداد روز به یک تاریخ جلالی
export function addDaysToJalaliKey(key: string, deltaDays: number): string {
  const parsed = parseJalaliKey(key);
  if (!parsed) return key;
  const jdn = j2d(parsed.jy, parsed.jm, parsed.jd) + deltaDays;
  const next = d2j(jdn);
  return formatJalaliKey(next.jy, next.jm, next.jd);
}

// محاسبه فاصله برحسب روز بین دو تاریخ جلالی (endKey - startKey)
export function diffJalaliKeysDays(startKey: string, endKey: string): number {
  const a = parseJalaliKey(startKey);
  const b = parseJalaliKey(endKey);
  if (!a || !b) return 0;
  return j2d(b.jy, b.jm, b.jd) - j2d(a.jy, a.jm, a.jd);
}

// نمایش کوتاه تاریخ با سال (مثلاً ۱۲ دی ۱۴۰۵)
export function formatJalaliKeyShort(key: string): string {
  const parsed = parseJalaliKey(key);
  if (!parsed) return key;
  const monthName = PERSIAN_MONTH_NAMES[parsed.jm - 1] || '';
  return `${toPersianDigits(parsed.jd)} ${monthName} ${toPersianDigits(parsed.jy)}`;
}

// نمایش فشرده تاریخ بدون سال (مثلاً ۱۲ دی)
export function formatJalaliKeyCompact(key: string): string {
  const parsed = parseJalaliKey(key);
  if (!parsed) return key;
  const monthName = PERSIAN_MONTH_NAMES[parsed.jm - 1] || '';
  return `${toPersianDigits(parsed.jd)} ${monthName}`;
}

// تبدیل کلید تاریخ جلالی به ساختار نمایشی روز در نوار تاریخ
export function jalaliKeyToWeekDayItem(key: string): WeekDayItem {
  const parsed = parseJalaliKey(key);
  if (!parsed) {
    return SAMPLE_WEEK[0];
  }
  const dayIndex = getJalaliWeekdayIndex(parsed.jy, parsed.jm, parsed.jd);
  const dayName = PERSIAN_WEEKDAYS[dayIndex]?.name || 'شنبه';
  const monthName = PERSIAN_MONTH_NAMES[parsed.jm - 1] || '';
  return {
    key,
    dayIndex,
    dayName,
    dayNumber: parsed.jd,
    label: `${dayName} | ${toPersianDigits(parsed.jd)}`,
    fullLabel: `${dayName} ${toPersianDigits(parsed.jd)} ${monthName}`,
  };
}

// تولید فهرست پیوسته روزهای بین تاریخ شروع و پایان (حداکثر ۶۰ روز برای جلوگیری از کندی)
export function generatePlanningDates(startKey: string, endKey: string, maxDays = 60): WeekDayItem[] {
  const diff = diffJalaliKeysDays(startKey, endKey);
  const totalDays = Math.min(maxDays, Math.max(1, diff + 1));
  const result: WeekDayItem[] = [];
  for (let i = 0; i < totalDays; i++) {
    const key = addDaysToJalaliKey(startKey, i);
    result.push(jalaliKeyToWeekDayItem(key));
  }
  return result;
}

/**
 * ثبت بازه برنامه‌ریزی جدید با حفظ سابقه بازه‌های قبلی:
 * اگر بازه‌ای قبلاً تا یا بعد از تاریخ شروع جدید ادامه داشته باشد، به صورت خودکار
 * تا یک روز قبل از شروع جدید کوتاه می‌شود تا روزهای سپری‌شده‌اش در سابقه باقی بماند.
 */
export function upsertPlanningRange(
  existing: PlanningRangeRecord[],
  newStart: string,
  newEnd: string
): { ranges: PlanningRangeRecord[]; added: PlanningRangeRecord } {
  const newLength = Math.max(1, diffJalaliKeysDays(newStart, newEnd) + 1);
  const updated: PlanningRangeRecord[] = [];

  for (const r of existing) {
    // ۱. بازه قبلی پیش از شروع جدید آغاز شده و با آن هم‌پوشانی دارد ← کوتاه‌سازی تا دیروزِ شروع جدید
    if (diffJalaliKeysDays(r.startKey, newStart) > 0 && diffJalaliKeysDays(newStart, r.endKey) >= 0) {
      const cutoffEnd = addDaysToJalaliKey(newStart, -1);
      const truncatedLen = diffJalaliKeysDays(r.startKey, cutoffEnd) + 1;
      if (truncatedLen >= 1) {
        updated.push({
          ...r,
          endKey: cutoffEnd,
          lengthDays: truncatedLen,
        });
      }
      continue;
    }

    // ۲. بازه‌ای با تاریخ شروع دقیقاً یکسان ← جایگزینی تمیز
    if (r.startKey === newStart) {
      continue;
    }

    // ۳. بازه موجود داخل محدوده جدید شروع شده است
    if (diffJalaliKeysDays(newStart, r.startKey) > 0 && diffJalaliKeysDays(r.startKey, newEnd) >= 0) {
      if (diffJalaliKeysDays(r.endKey, newEnd) >= 0) {
        // کاملاً توسط بازه جدید پوشانده شده است
        continue;
      }
      const shiftedStart = addDaysToJalaliKey(newEnd, 1);
      const remainingLen = diffJalaliKeysDays(shiftedStart, r.endKey) + 1;
      if (remainingLen >= 1) {
        updated.push({
          ...r,
          startKey: shiftedStart,
          lengthDays: remainingLen,
        });
      }
      continue;
    }

    // ۴. بازه مجزا و بدون تداخل ← دست‌نخورده حفظ می‌شود
    updated.push(r);
  }

  const added: PlanningRangeRecord = {
    id: `pr-${Date.now()}`,
    startKey: newStart,
    endKey: newEnd,
    lengthDays: newLength,
    visible: true,
    createdAt: new Date().toISOString(),
  };

  updated.push(added);
  updated.sort((a, b) => diffJalaliKeysDays(b.startKey, a.startKey));
  return { ranges: updated, added };
}

// دسته‌بندی بازه نسبت به تاریخ امروز (جاری، گذشته یا آینده)
export function classifyPlanningRange(
  range: PlanningDateRange,
  todayKey: string
): 'current' | 'past' | 'future' {
  if (diffJalaliKeysDays(range.endKey, todayKey) > 0) return 'past';
  if (diffJalaliKeysDays(todayKey, range.startKey) > 0) return 'future';
  return 'current';
}

// ساخت آرایه نهایی روزهای قابل نمایش در نوار تاریخ بر اساس بازه‌های فعال و ترتیب زمانی
export function buildVisiblePlanningStrip(
  ranges: PlanningRangeRecord[],
  todayKey: string
): PlanningStripItem[] {
  const visibleSorted = [...ranges]
    .filter((r) => r.visible)
    .sort((a, b) => diffJalaliKeysDays(b.startKey, a.startKey));

  const seenKeys = new Set<string>();
  const items: PlanningStripItem[] = [];

  visibleSorted.forEach((range, rangeIdx) => {
    const kind = classifyPlanningRange(range, todayKey);
    const days = generatePlanningDates(range.startKey, range.endKey);
    for (const d of days) {
      if (seenKeys.has(d.key)) continue;
      seenKeys.add(d.key);
      items.push({
        ...d,
        rangeId: range.id,
        rangeKind: kind,
        rangeIndex: rangeIdx,
      });
    }
  });

  return items;
}

// هفته نمونه صرفاً به عنوان مقدار پشتیبان برای تاریخ‌های نامعتبر
export const SAMPLE_WEEK: WeekDayItem[] = [
  { key: '1403-10-12', dayIndex: 0, dayName: 'شنبه', dayNumber: 12, label: 'شنبه | ۱۲', fullLabel: 'شنبه ۱۲ دی' },
  { key: '1403-10-13', dayIndex: 1, dayName: 'یکشنبه', dayNumber: 13, label: 'یکشنبه | ۱۳', fullLabel: 'یکشنبه ۱۳ دی' },
  { key: '1403-10-14', dayIndex: 2, dayName: 'دوشنبه', dayNumber: 14, label: 'دوشنبه | ۱۴', fullLabel: 'دوشنبه ۱۴ دی' },
  { key: '1403-10-15', dayIndex: 3, dayName: 'سه‌شنبه', dayNumber: 15, label: 'سه‌شنبه | ۱۵', fullLabel: 'سه‌شنبه ۱۵ دی' },
  { key: '1403-10-16', dayIndex: 4, dayName: 'چهارشنبه', dayNumber: 16, label: 'چهارشنبه | ۱۶', fullLabel: 'چهارشنبه ۱۶ دی' },
  { key: '1403-10-17', dayIndex: 5, dayName: 'پنجشنبه', dayNumber: 17, label: 'پنجشنبه | ۱۷', fullLabel: 'پنجشنبه ۱۷ دی' },
  { key: '1403-10-18', dayIndex: 6, dayName: 'جمعه', dayNumber: 18, label: 'جمعه | ۱۸', fullLabel: 'جمعه ۱۸ دی' },
];

// تبدیل رشته ساعت HH:mm به تعداد دقایق از نیمه‌شب
export function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map((v) => parseInt(v, 10));
  return (h || 0) * 60 + (m || 0);
}

// تبدیل تعداد دقایق به رشته استاندارد HH:mm
export function formatMinutesToTime(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

// نمایش فارسی و خوانای مدت زمان (مثلاً ۱ ساعت و ۳۰ دقیقه)
export function formatDurationPersian(minutes: number): string {
  if (minutes < 60) {
    return `${toPersianDigits(minutes)} دقیقه`;
  }
  const hours = Math.floor(minutes / 60);
  const remainingMins = minutes % 60;
  if (remainingMins === 0) {
    return `${toPersianDigits(hours)} ساعت`;
  }
  return `${toPersianDigits(hours)} ساعت و ${toPersianDigits(remainingMins)} دقیقه`;
}

// نمایش بازه ساعتی فارسی (مثلاً ۰۸:۰۰ تا ۰۹:۳۰)
export function formatTimeRange(startTime: string, endTime: string): string {
  return `${toPersianDigits(startTime)} تا ${toPersianDigits(endTime)}`;
}

/**
 * فرمول هماهنگ محاسبه طول کتیبه‌های برنامه‌ریزی‌شده و بازه‌های بدون برنامه:
 * ارتفاع کارت متناسب با مدت زمان (دقیقه) بین حداقل ۱۰۰ تا حداکثر ۴۲۰ پیکسل تغییر می‌کند.
 */
export function getTimelineItemHeight(minutes: number): number {
  const safeMins = Math.max(5, minutes);
  const calculated = 85 + safeMins * 1.1;
  return Math.min(420, Math.max(100, Math.round(calculated)));
}
