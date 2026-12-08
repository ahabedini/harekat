// تعاریف انواع داده و ساختارهای اصلی سامانه «حرکت» (هماهنگ با مدل دیتابیس محلی SQLite)

// هفت عرصه زندگی به‌همراه دسته مقدماتی/عمومی
export enum Arseh {
  Maanvi = 0, // معنویت
  Elmi = 1, // علم
  Maharati = 2, // مهارت
  Basirati = 3, // فکر و بصیرت
  KariTashkilati = 4, // کار و تشکیلات
  Khanevadeh = 5, // خانواده و روابط اجتماعی
  Jesmani = 6, // سلامت جسم و کارهای شخصی
  Moghadamati = 7, // مقدماتی / عمومی
}

// سطوح اهمیت کار (اولویت ارزشی)
export enum Ahammiat {
  BiAhammiat = 1, // بی اهمیت
  KamAhammiat = 2, // کم اهمیت
  PorAhammiat = 3, // با اهمیت
}

// سطوح ضرورت کار (فوریت زمانی)
export enum Zarorat {
  GheyrZarori = 1, // غیرضروری
  KamZarorat = 2, // کم ضرورت
  Zarori = 3, // ضروری
}

// شناسه‌های مجاز برای نمادهای تصویری اهداف و کارها
export type NamayeKarIcon =
  | 'mosque'
  | 'quran'
  | 'prayer'
  | 'moon'
  | 'light'
  | 'book'
  | 'study'
  | 'pen'
  | 'laptop'
  | 'brain'
  | 'skill'
  | 'work'
  | 'target'
  | 'calendar'
  | 'wallet'
  | 'mic'
  | 'family'
  | 'phone'
  | 'earth'
  | 'gift'
  | 'sport'
  | 'health'
  | 'sleep'
  | 'food'
  | 'home'
  | 'travel'
  | 'sun'
  | 'shower'
  | 'personal'
  | 'coffee'
  | 'music';

// افق زمانی هدف: بلندمدت، میان‌مدت یا کوتاه‌مدت
export type GoalHorizon = 'long' | 'mid' | 'short';

// دسته‌بندی روایت‌ها در بخش روایت‌ها
export type StoryCategory =
  | 'emam'
  | 'masajed'
  | 'asatid'
  | 'khanevadeh'
  | 'baradaran'
  | 'followers'
  | 'harekat';

// ساختار یک هدف در نظام اهداف
export interface Hadaf {
  shenasehHadaf: string; // شناسه یکتا
  onvan: string; // عنوان هدف
  tozihat?: string; // توضیحات تکمیلی اختیاری
  ofogh: GoalHorizon; // افق زمانی هدف
  arsehKar: Arseh; // عرصه زندگی مرتبط
  namayeKar: NamayeKarIcon; // آیکون انتخاب‌شده
  ahammiat?: Ahammiat; // اهمیت اختیاری
  meghdarPishraft: number; // درصد پیشرفت از ۰ تا ۱۰۰
  shakhesSanjesh?: string; // شاخص سنجه قدیمی (برای سازگاری با داده‌های قبلی)
  mohlat?: string; // مهلت تیترگونه (مثلاً پایان ترم)
  tarikhHadaf?: string; // تاریخ شمسی هدف (مثلاً ۱۴۰۵/۱۲/۲۹)
  barchasb?: string[]; // لیست برچسب‌ها
  tahaqoqYafte: boolean; // وضعیت تحقق کامل هدف
  zamanEijad: string; // زمان ثبت به فرمت ISO
}

// ساختار یک کار و وظیفه در نظام وظائف
export interface Vazife {
  shenasehVazife: string; // شناسه یکتا
  onvan: string; // عنوان کار
  tozihat?: string; // توضیحات اختیاری
  mizanZamanEjra?: number; // مدت تخمینی اجرا برحسب دقیقه (برای کارهای زمان‌دار)
  makan?: string; // مکان اجرا (اختیاری)
  namayeKar: NamayeKarIcon; // آیکون کار
  arsehKar: Arseh; // عرصه زندگی
  barchasb?: string[]; // برچسب‌ها
  shekastani: boolean; // آیا کار قابلیت تقسیم به بخش‌های کوچک‌تر دارد؟
  sabet: boolean; // true: زمان‌دار (برنامه ساعتی) | false: بدون زمان (عمل روزانه)
  ahammiat?: Ahammiat; // میزان اهمیت اختیاری
  zarorat?: Zarorat; // میزان ضرورت اختیاری
  tekrar?: 'yekbar' | 'bazi_ayam' | 'har_rooz'; // الگوی تکرار
  ayamHafte?: string[]; // نام روزهای هفته در صورت انتخاب «بعضی ایام»
  zamanEijad: string; // زمان ثبت به فرمت ISO
}

// ساختار یک برنامه زمان‌دار در خط‌زمان روز مشخص
export interface Barname {
  shenaseBarname: string; // شناسه یکتا
  shenaseVazife: string; // ارجاع به شناسه کار در نظام وظائف
  tarikh: string; // کلید تاریخ شمسی مانند "1405-08-24"
  tarikhOnvan: string; // عنوان کوتاه نمایشی مانند "شنبه | ۲۴"
  saatAnjam: string; // ساعت شروع با فرمت HH:mm
  saatPayan: string; // ساعت پایان با فرمت HH:mm
  mizanZamanEjra: number; // مدت زمان برحسب دقیقه
  anjamShode: boolean; // وضعیت تیک انجام
  radShode?: boolean; // وضعیت رد کردن/انصراف
  zamanSarfShode?: number; // زمان واقعی ثبت‌شده با زمان‌سنج (دقیقه)
  tozihatVazeiyat?: string; // یادداشت وضعیت یا برنامه بالادستی
  shenasehVazifeJaygozin?: string; // شناسه کار قبلی در صورت جایگزینی
}

// ساختار یک عمل بدون زمان در برنامه روزانه
export interface Amal {
  shenaseAmal: string; // شناسه یکتا
  shenaseVazife: string; // ارجاع به شناسه کار بدون زمان
  shenaseBarnameMortabet?: string; // ارتباط اختیاری با یک برنامه زمان‌دار
  tarikh: string; // کلید تاریخ شمسی
  tarikhOnvan: string; // عنوان کوتاه روز
  anjamShode: boolean; // وضعیت تیک انجام
  radShode?: boolean; // وضعیت ضربدر / انجام‌نشده
  tozihat?: string; // یادداشت عمل
  tozihatVazeiyat?: string; // یادداشت برنامه بالادستی یا وضعیت
  zamanSarfShode?: number; // زمان صرف‌شده برحسب دقیقه
}

// ساختار یک بازه خالی (بدون برنامه) بین دو برنامه در خط‌زمان روز
export interface ItemBedoneBarname {
  shoro: string; // ساعت شروع بازه خالی
  payan: string; // ساعت پایان بازه خالی
  moddatDaqiqeh: number; // طول بازه خالی برحسب دقیقه
}

// مسجد انتخاب‌شده کاربر در شبکه مساجد (منطبق با KarbarMasajed و KarbariShabakeMasajed)
export interface KarbarMasjedItem {
  id: string;
  namMasjed: string;
  bakhsh?: string;
  ostan?: string;
  sehatSanji?: 'pending' | 'approved' | 'rejected';
}

// اطلاعات پروفایل کاربر ذخیره شده در دیتابیس محلی (منطبق با جدول Karbar)
export interface Karbar {
  shenaseKarbar: string;
  nam: string;
  namKhanevadegi: string;
  shomareTamas?: string;
  jensiyat?: 'mard' | 'zan' | 'namoshakhas';
  namayeKarbar?: string;
  tarikhTavalod?: string;
  email?: string;
  masjed?: string;
  shahr?: string;
  ostan?: string;
  myMasajed?: KarbarMasjedItem[];
}

// اطلاعات نمایشی و رنگ‌بندی هر عرصه
export interface ArsehInfo {
  id: Arseh;
  titleFa: string;
  colorBg: string;
  colorBorder: string;
  iconName: string;
}

// ============================================================================
// مدل داده‌ای بخش «روایت‌ها» منطبق با نمودار مدلسازی معنایی سامانه حرکت
// ============================================================================

// انواع جنس روایت (AnvaeJenseRevayat)
export type JenseRevayatType =
  | 'masale' // روایت مسئله (دارای امکان انتخاب به عنوان مسئله من)
  | 'ghese' // روایت قصه (روایات واقع‌نما، حکمت‌آموز، عبرت‌انگیز و سرگرم‌کننده)
  | 'haghighat' // روایت حقیقت (روایت الهی / سنت‌ها، قواعد و حقایق عالم)
  | 'ayandeh' // روایت آینده / رویا
  | 'gozashteh' // روایت گذشته / تاریخ
  | 'hal' // روایت حال / خبر
  | 'tolid'; // روایت تولید

// قالب نمای کارت روایت در فهرست میانی: افقی (۹-۱۶) و عمودی (۱۶-۹، ۲-۳، ۳-۴، ۴-۵، ۱-۱)
export type StoryTemplateRatio = '9-16' | '16-9' | '2-3' | '3-4' | '4-5' | '1-1';

// نوع شناسه راوی (شخص حقیقی، شبکه مساجد، یا تشکل/جمع)
export type RaviType = 'karbar' | 'masjed' | 'jamVaTashkilat';

// دسته‌بندی نیازهای زیرمجموعه روایت (NiazmandihayeRevayat.DastebandiNiaz)
export type DastebandiNiazType =
  | 'doaVaTavasol' // دعا و توسل
  | 'maharatVaTavanmandi' // مهارت و توانمندی
  | 'movasat' // مواسات
  | 'sarmayeGozari' // سرمایه‌گذاری
  | 'mojavvez' // مجوز
  | 'gharzolHasane' // قرض‌الحسنه
  | 'sadagheh' // صدقه
  | 'sayer'; // سایر

// بخش‌های رسانه‌ای چیده‌شده داخل یک روایت (مرتب‌شده بر اساس ShomareTartibChinesh)
export type StoryMediaBlock =
  | {
      id: string;
      kind: 'matn'; // MatnRevayat
      shomareTartibChinesh: number;
      onvanMatn?: string;
      matn: string;
      teedadKalamatMatn?: number;
      zamanMotaleeyeMatn?: number; // دقیقه
    }
  | {
      id: string;
      kind: 'tasvir'; // TasvirRevayat
      shomareTartibChinesh: number;
      onvanTasvir?: string;
      tasvir: string;
      tozihatTasvir?: string;
      zamanDidanTasvir?: number; // ثانیه/دقیقه
    }
  | {
      id: string;
      kind: 'video'; // VideoVaFilmRevayat
      shomareTartibChinesh: number;
      onvanVideo: string;
      video?: string;
      posterTasvir?: string;
      tozihatVideo?: string;
      zamanDidanVideo: number; // دقیقه
    }
  | {
      id: string;
      kind: 'sout'; // SoutVaMosighiRevayat
      shomareTartibChinesh: number;
      onvanSout: string;
      sout?: string;
      tozihatSout?: string;
      zamanShenidanSout: number; // دقیقه
    }
  | {
      id: string;
      kind: 'sanad'; // SanadRevayat
      shomareTartibChinesh: number;
      onvanSanad: string;
      sanad?: string;
      tozihatSanad?: string;
      zamanMotaleeyeSanad: number; // دقیقه
    };

// نیازمندی زیرمجموعه روایت (NiazmandihayeRevayat)
export interface NiazmandiRevayat {
  id: string;
  onvanNiaz: string;
  tozihatNiaz?: string;
  dastebandiNiaz: DastebandiNiazType;
  shomareTartibChinesh: number;
  shomareNiaz?: number;
}

// راوی دیگر در روایت مشترک (RavianDigar)
export interface RaviDigar {
  shenaseRaviDigar: string;
  nam: string;
  shomareTartib: number;
  vazeiatDarkhast: 'pending' | 'approved' | 'rejected';
}

// موجودیت اصلی روایت (Revayatha + روابط ArsehayeRevayat, JenseRevayat, Media, ...)
export interface Revayat {
  shenaseRevayat: string;
  category: StoryCategory;
  templateRatio: StoryTemplateRatio;
  onvanRevayat: string;
  zirOnvanRevayat: string;
  coverImage: string;
  shenaseRavi: string;
  raviName: string;
  raviType: RaviType;
  raviAvatar?: string; // نمایه مربعی راوی (NamayeKarbar / NamayeKarbari)
  zamanShenidanRevayat: number; // زمان کلی نیاز برای دیدن/شنیدن/خواندن (دقیقه)
  tarikhEijad: string;
  saatEijad: string;
  tarikhTaghir?: string;
  saatTaghir?: string;
  entesharOmomi: boolean;
  arseh: Arseh; // عرصه اصلی کارت برای رنگ‌بندی موتیف زیلو
  arsehHa: Arseh[]; // جدول میانی ArsehayeRevayat
  jenseRevayat: JenseRevayatType;
  mediaBlocks: StoryMediaBlock[]; // ترکیب مرتب‌شده متن، تصویر، ویدئو، صوت و سند
  barchasbHa: string[]; // BarchasbRevayat
  niazmandiHa?: NiazmandiRevayat[]; // NiazmandihayeRevayat
  relatedTaskTitles?: string[]; // KarhayeRevayat (کارهای پیشنهادی زیرمجموعه)
  relatedRevayatIds?: string[]; // RevayathayeRevayat (روایت‌های زنجیره‌ای مرتبط)
  ravianDigar?: RaviDigar[]; // RavianDigar (راویان مشترک)
  recommendedById?: string; // شناسه کاربر/شبکه توصیه‌کننده روایت
  recommendedByName?: string; // نام کاربر/شبکه توصیه‌کننده روایت
  recommendedByAvatar?: string; // نمایه مربعی کاربر توصیه‌کننده روی روبان گوشه چپ تمبر
}

// گزینه فیلتر اختصاصی منبع/توصیه‌کننده روایت در بالای صفحه روایت‌ها
export interface StorySourceFilterOption {
  id: string;
  label: string;
  subtitle?: string;
  avatarSrc?: string;
  isMasjed?: boolean;
  hierarchyLevel?: number;
}
