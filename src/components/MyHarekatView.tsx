import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { BeytShape } from './BeytShape';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { NavStoriesIcon } from './PersianIcons';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';

export type SocialTheoryChoice = 'bazaar' | 'estila' | 'anbiya';

interface MyHarekatViewProps {
  isDarkMode?: boolean;
  onOpenRecommendedStory: () => void;
}

const STORAGE_KEY_MY_HAREKAT_MODEL = 'harekat_my_harekat_model_choice_v1';

// واحدهای دقیق شبکه ۱۰۰×۹۵۵ منطبق بر فایل core_e1aaa356.png (۱۰۸۰×۱۹۲۰ با شبکه ۱۷×۱۷ پیکسلی و مبدا x=169, y=297)
const VIEW_W = 1000;
const VIEW_H = 955;
const CORE_SCALE = VIEW_W / 1080;
const U = 17 * CORE_SCALE; // ~15.74074 (اندازه یک پیکسل هسته)
const H = U / 2; // ~7.87037 (اندازه یک پیکسل سبز و گره‌های کوچک)
const X0 = 49.48; // مختصات افقی ستون سیم چپ هسته (~4.95% عرض)
const Y0 = 150; // مختصات عمودی ابتدای سیم چپ هسته (gy = 0)
const RIGHT_WIRE_X = 936; // ستون سیم عمودی سمت راست (~4.83% فاصله از لبه راست)

const toSvgX = (col: number) => X0 + col * U;
const toSvgY = (row: number) => Y0 + row * U;

// الگوی ۱۱×۱۱ گره درشت بنفش (نوع ۱: ترنج توخالی)
const LARGE_ROSETTE_OFFSETS: readonly [number, number][] = (() => {
  const cells: [number, number][] = [];
  for (let dy = -5; dy <= 5; dy += 1) {
    for (let dx = -5; dx <= 5; dx += 1) {
      const m = Math.abs(dx) + Math.abs(dy);
      const isOuter = m === 5 || (m === 4 && !(Math.abs(dx) === 2 && Math.abs(dy) === 2));
      const isInner = (Math.abs(dx) === 1 && Math.abs(dy) === 1) || (m === 2 && (dx === 0 || dy === 0));
      if (isOuter || isInner) {
        cells.push([dx, dy]);
      }
    }
  }
  return cells;
})();

// الگوی ۳×۳ گره کوچک بنفش (نوع ۲: بعلاوه)
const SMALL_PLUS_OFFSETS: readonly [number, number][] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

// الگوی ۷×۷ گره فعال (نوع ۳: لوزی سرمه‌ای‌تیره + آبی‌شاهی + مرکز سفید)
const ACTIVE_DIAMOND_CELLS: readonly { dx: number; dy: number; kind: 'tip' | 'dark' | 'royal' | 'white' }[] = [
  { dx: 0, dy: -3, kind: 'tip' },
  { dx: 0, dy: 3, kind: 'tip' },
  { dx: -3, dy: 0, kind: 'tip' },
  { dx: 3, dy: 0, kind: 'tip' },
  { dx: -1, dy: -2, kind: 'dark' },
  { dx: 1, dy: -2, kind: 'dark' },
  { dx: -2, dy: -1, kind: 'dark' },
  { dx: 2, dy: -1, kind: 'dark' },
  { dx: -2, dy: 1, kind: 'dark' },
  { dx: 2, dy: 1, kind: 'dark' },
  { dx: -1, dy: 2, kind: 'dark' },
  { dx: 1, dy: 2, kind: 'dark' },
  { dx: 0, dy: -2, kind: 'royal' },
  { dx: 0, dy: 2, kind: 'royal' },
  { dx: -2, dy: 0, kind: 'royal' },
  { dx: 2, dy: 0, kind: 'royal' },
  { dx: -1, dy: -1, kind: 'royal' },
  { dx: 1, dy: -1, kind: 'royal' },
  { dx: -1, dy: 1, kind: 'royal' },
  { dx: 1, dy: 1, kind: 'royal' },
  { dx: 0, dy: -1, kind: 'royal' },
  { dx: 0, dy: 1, kind: 'royal' },
  { dx: -1, dy: 0, kind: 'royal' },
  { dx: 1, dy: 0, kind: 'royal' },
  { dx: 0, dy: 0, kind: 'white' },
];

// مختصات (gx, gy) گره‌های ریزپردازنده اطراف هسته منطبق بر طرح مرجع
const LARGE_ROSETTE_NODES: readonly [number, number][] = [
  [25.2, 2.2],
  [34.5, 29.8],
];

const SMALL_PLUS_NODES: readonly [number, number][] = [
  [6.5, 10.5],
  [1.8, 18.8],
  [8.6, 40.5],
  [37.4, 26.5],
  [29.6, 37.5],
  [39.5, 40.2],
  [45.3, 35.2],
];

const ACTIVE_DIAMOND_NODES: readonly [number, number][] = [
  [4.5, 36.6],
  [21.5, 51.4],
  [33.0, 44.6],
];

// سیم‌های پیکسلی سبز (نقاط شروع و مسیر پله‌ای روی شبکه ریز H)
const buildSteppedLine = (col0: number, row0: number, dCol: number, dRow: number, steps: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i += 1) {
    pts.push([col0 + i * dCol, row0 + i * dRow]);
  }
  return pts;
};

const GREEN_WIRE_CELLS: readonly [number, number][] = [
  // بخش بالا-چپ بالای زیگزاگ هسته
  ...buildSteppedLine(10.0, 8.2, 0.5, 0.5, 7),
  [11.0, 8.2],
  [12.0, 9.2],
  // اتصال گره ترنج بالا-راست به سمت هسته
  ...buildSteppedLine(22.2, 6.2, 0.5, -0.5, 5),
  [23.2, 5.2],
  // شاخه بالا-راست نزدیک متن توضیحی
  ...buildSteppedLine(31.2, 13.0, 0.5, 0.5, 8),
  ...buildSteppedLine(31.2, 14.5, 0.5, 0.5, 6),
  // خوشه سبز حاشیه چپ میانی
  ...buildSteppedLine(0.0, 21.8, 0.5, -0.5, 5),
  ...buildSteppedLine(2.0, 20.8, 0.5, 0.5, 5),
  ...buildSteppedLine(0.0, 28.0, 0.5, 0.5, 6),
  ...buildSteppedLine(2.8, 30.8, 0.5, 0.5, 9),
  // سیم مورب پایین-چپ منتهی به گره فعال چپ و امتداد تا لبه چپ
  ...buildSteppedLine(5.8, 38.0, 0.5, 0.5, 5),
  ...buildSteppedLine(3.2, 38.2, -0.5, 0.5, 7),
  // سیم‌های سبز بال راست و پیرامون گره‌های پایین
  ...buildSteppedLine(36.2, 21.2, 0.5, 0.5, 6),
  ...buildSteppedLine(38.2, 22.8, 0.5, -0.5, 4),
  ...buildSteppedLine(39.0, 25.0, 0.5, 0.5, 5),
  ...buildSteppedLine(40.2, 30.2, 0.5, 0.5, 8),
  ...buildSteppedLine(40.0, 33.8, 0.5, -0.5, 5),
  ...buildSteppedLine(24.5, 42.2, 0.5, -0.5, 6),
  ...buildSteppedLine(27.0, 39.8, 0.5, 0.5, 7),
  ...buildSteppedLine(35.0, 41.8, 0.5, -0.5, 6),
  ...buildSteppedLine(34.5, 43.0, 0.5, 0.5, 4),
];

// گوشه‌های فرورفته ۱ واحدی برای کادرهای درونی کارت تمبری
const CLIP_NOTCH_5 =
  'polygon(5px 0%, calc(100% - 5px) 0%, calc(100% - 5px) 5px, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 5px calc(100% - 5px), 0% calc(100% - 5px), 0% 5px, 5px 5px)';

const ANSWER_OPTIONS: readonly { id: SocialTheoryChoice; label: string }[] = [
  { id: 'bazaar', label: 'طرح جامعه بازار' },
  { id: 'estila', label: 'طرح جامعه استیلا' },
  { id: 'anbiya', label: 'طرح جامعه انبیاء' },
];

export const MyHarekatView: React.FC<MyHarekatViewProps> = ({
  isDarkMode = false,
  onOpenRecommendedStory,
}) => {
  const [selectedChoice, setSelectedChoice] = useState<SocialTheoryChoice | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_MY_HAREKAT_MODEL);
      if (saved === 'bazaar' || saved === 'estila' || saved === 'anbiya') return saved;
    } catch {
      // نادیده گرفتن خطای حافظه
    }
    return null;
  });

  const handleSelectChoice = (choice: SocialTheoryChoice) => {
    setSelectedChoice((prev) => {
      const next = prev === choice ? null : choice;
      try {
        if (next) localStorage.setItem(STORAGE_KEY_MY_HAREKAT_MODEL, next);
        else localStorage.removeItem(STORAGE_KEY_MY_HAREKAT_MODEL);
      } catch {
        // نادیده گرفتن خطای حافظه
      }
      return next;
    });
  };

  // اندازه‌گیری زنده ابعاد کارت تمبری برای رسم دقیق دندانه‌های دایره‌ای و خط‌چین جداکننده
  const cardRef = useRef<HTMLDivElement>(null);
  const dividerRef = useRef<HTMLDivElement>(null);
  const [cardMetrics, setCardMetrics] = useState({ width: 340, height: 320, dividerY: 224 });
  const stampMaskId = useId().replace(/:/g, '_');

  useLayoutEffect(() => {
    const updateMetrics = () => {
      const cardEl = cardRef.current;
      const divEl = dividerRef.current;
      if (!cardEl) return;
      const w = Math.max(200, Math.round(cardEl.offsetWidth));
      const h = Math.max(180, Math.round(cardEl.offsetHeight));
      const divY = divEl ? Math.round(divEl.offsetTop + divEl.offsetHeight / 2) : Math.round(h * 0.7);
      setCardMetrics((prev) =>
        prev.width === w && prev.height === h && prev.dividerY === divY
          ? prev
          : { width: w, height: h, dividerY: divY }
      );
    };

    updateMetrics();
    if (typeof ResizeObserver !== 'undefined' && cardRef.current) {
      const ro = new ResizeObserver(updateMetrics);
      ro.observe(cardRef.current);
      if (dividerRef.current) ro.observe(dividerRef.current);
      return () => ro.disconnect();
    }
    return undefined;
  }, [selectedChoice]);

  useEffect(() => {
    // اطمینان از همگامی اندازه پس از لود فونت‌ها
    document.fonts?.ready?.then(() => {
      if (!cardRef.current) return;
      const w = Math.max(200, Math.round(cardRef.current.offsetWidth));
      const h = Math.max(180, Math.round(cardRef.current.offsetHeight));
      const divEl = dividerRef.current;
      const divY = divEl ? Math.round(divEl.offsetTop + divEl.offsetHeight / 2) : Math.round(h * 0.7);
      setCardMetrics({ width: w, height: h, dividerY: divY });
    });
  }, []);

  // پالت رنگی روز و شب
  const wireColor = isDarkMode ? '#7274e8' : '#5e5fcd';
  const greenWireColor = isDarkMode ? '#1ad4c4' : '#0fb5a8';
  const accentBarColor = isDarkMode ? '#6779e8' : '#5256c8';
  const introTextColor = isDarkMode ? '#cbd5f5' : '#5b6070';
  const stampPaperColor = isDarkMode ? '#27316e' : '#f8f7f2';
  const innerBoxBg = isDarkMode ? '#192152' : '#ececf0';
  const questionTextColor = isDarkMode ? '#e2e8ff' : '#525667';
  const activeBlueColor = isDarkMode ? '#2b59ff' : '#0018b8';
  const activeTipColor = isDarkMode ? '#7288ff' : '#3949c6';
  const activeDarkColor = isDarkMode ? '#090b1a' : '#1f2238';

  // تولید نقاط دایره‌ای دندانه‌های تمبر
  const { width: cw, height: ch, dividerY } = cardMetrics;
  const topCount = Math.max(10, Math.round(cw / 13));
  const sideCount = Math.max(10, Math.round(ch / 13));
  const dotPitch = 12;
  const dotCount = Math.max(8, Math.floor((cw - 44) / dotPitch));
  const holeX = Math.round(cw * 0.3);

  return (
    <div
      className="relative w-full min-h-full flex flex-col select-none overflow-x-hidden pb-6"
      dir="rtl"
    >
      {/* ۱. بخش بالایی: گرافیک هسته پردازنده + گره‌ها + سیم‌های سبز و بنفش + تیتر و متن معرفی */}
      <div className="relative w-full aspect-[1000/955] shrink-0 overflow-visible">
        {/* تصویر هسته اصلی (core_e1aaa356.png) هم‌تراز با سیم چپ و راست */}
        <img
          src="/assets/aistudio/core_e1aaa356.png"
          alt="هسته مدلسازی حرکت"
          draggable={false}
          className="absolute max-w-none select-none pointer-events-none z-[2]"
          style={{
            width: '100%',
            height: 'auto',
            left: '-10.7%',
            top: '-13.09%',
            filter: isDarkMode ? 'brightness(1.18) saturate(1.15)' : undefined,
          }}
        />

        {/* لایه برداری دقیق پیکسلی برای امتداد سیم‌ها، مسیرهای سبز و ۳ نوع گره ریزپردازنده */}
        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-[3]"
          shapeRendering="crispEdges"
          aria-hidden="true"
        >
          {/* امتداد سیم عمودی چپ از بالای کادر تا اتصال یکپارچه به هسته */}
          <rect
            x={X0}
            y={18}
            width={U}
            height={Y0 - 18 + 4}
            fill={wireColor}
          />

          {/* امتداد سیم افقی راست از هسته تا لبه راست و پیچش ۹۰ درجه به پایین */}
          <rect
            x={toSvgX(42)}
            y={toSvgY(28)}
            width={RIGHT_WIRE_X + U - toSvgX(42)}
            height={U}
            fill={wireColor}
          />
          <rect
            x={RIGHT_WIRE_X}
            y={toSvgY(28)}
            width={U}
            height={VIEW_H - toSvgY(28) + 2}
            fill={wireColor}
          />

          {/* مربع کوچک انتهایی شاخه پایین-چپ زیر کمان هسته */}
          <rect
            x={toSvgX(11.0)}
            y={toSvgY(45.2)}
            width={U * 1.35}
            height={U * 1.35}
            fill={wireColor}
          />

          {/* سیم‌های پیکسلی سبز و مسیر عمودی نزولی سمت چپ */}
          {GREEN_WIRE_CELLS.map(([col, row], idx) => (
            <rect
              key={`gw-${idx}`}
              x={toSvgX(col)}
              y={toSvgY(row)}
              width={H + 0.4}
              height={H + 0.4}
              fill={greenWireColor}
            />
          ))}
          {/* ساقه عمودی سبز از گره فعال چپ به پایین */}
          <rect
            x={X0}
            y={toSvgY(41.2)}
            width={H * 1.5}
            height={VIEW_H - toSvgY(41.2) + 2}
            fill={greenWireColor}
          />

          {/* نوع ۱: گره‌های بزرگ بنفش (ترنج توخالی ۱۱×۱۱) */}
          {LARGE_ROSETTE_NODES.map(([col, row], nIdx) => {
            const cx = toSvgX(col);
            const cy = toSvgY(row);
            return (
              <g key={`lr-${nIdx}`}>
                {LARGE_ROSETTE_OFFSETS.map(([dx, dy], cIdx) => (
                  <rect
                    key={cIdx}
                    x={cx + (dx - 0.5) * H}
                    y={cy + (dy - 0.5) * H}
                    width={H + 0.3}
                    height={H + 0.3}
                    fill={wireColor}
                  />
                ))}
              </g>
            );
          })}

          {/* نوع ۲: گره‌های کوچک بنفش (بعلاوه ۳×۳) */}
          {SMALL_PLUS_NODES.map(([col, row], nIdx) => {
            const cx = toSvgX(col);
            const cy = toSvgY(row);
            return (
              <g key={`sp-${nIdx}`}>
                {SMALL_PLUS_OFFSETS.map(([dx, dy], cIdx) => (
                  <rect
                    key={cIdx}
                    x={cx + (dx - 0.5) * H}
                    y={cy + (dy - 0.5) * H}
                    width={H + 0.3}
                    height={H + 0.3}
                    fill={wireColor}
                  />
                ))}
              </g>
            );
          })}

          {/* نوع ۳: گره‌های فعال (تیره + آبی شاهی + مرکز سفید) */}
          {ACTIVE_DIAMOND_NODES.map(([col, row], nIdx) => {
            const cx = toSvgX(col);
            const cy = toSvgY(row);
            return (
              <g key={`ad-${nIdx}`}>
                {ACTIVE_DIAMOND_CELLS.map(({ dx, dy, kind }, cIdx) => {
                  const fill =
                    kind === 'white'
                      ? '#ffffff'
                      : kind === 'dark'
                      ? activeDarkColor
                      : kind === 'tip'
                      ? activeTipColor
                      : activeBlueColor;
                  return (
                    <rect
                      key={cIdx}
                      x={cx + (dx - 0.5) * H}
                      y={cy + (dy - 0.5) * H}
                      width={H + 0.3}
                      height={H + 0.3}
                      fill={fill}
                    />
                  );
                })}
              </g>
            );
          })}
        </svg>

        {/* ۲. بلوک عنوان و متن معرفی بالا-راست بالای سیم افقی */}
        <div
          className="absolute z-[5] flex flex-col items-end text-right"
          style={{
            top: '6.2%',
            right: '4.8%',
            width: '39.5%',
          }}
        >
          {/* خطاطی برش‌خورده «مدلسازی حرکت» با حذف حاشیه شفاف اضافی تصویر */}
          <div
            dir="ltr"
            className="relative overflow-hidden mb-1.5 sm:mb-2 self-end"
            style={{
              width: '86%',
              aspectRatio: '1643 / 690',
            }}
          >
            <img
              src="/assets/aistudio/_____________39652f20.png"
              alt="مدلسازی حرکت"
              draggable={false}
              className="absolute max-w-none select-none pointer-events-none"
              style={{
                width: '243.46%',
                height: '289.86%',
                left: '-66.28%',
                top: '-74.49%',
                filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER,
              }}
            />
          </div>

          {/* متن ۵ خطی توضیح به همراه نوار عمودی نیلی در سمت راست */}
          <div className="flex items-stretch justify-end gap-2 sm:gap-2.5 w-full">
            <div
              className="w-[4.5px] sm:w-[5.5px] shrink-0 my-[2px]"
              style={{ backgroundColor: accentBarColor }}
              aria-hidden="true"
            />
            <p
              dir="rtl"
              className="text-right font-medium text-[clamp(10.5px,3.15vw,14px)] leading-[1.62] tracking-tight"
              style={{ color: introTextColor }}
            >
              بر اساس سوالات اساسی
              <br />
              که با انتخاب هر نوعی از
              <br />
              حرکت برای خود،
              <br />
              ناگزیر به پاسخ به
              <br />
              آنها هستیم..!
            </p>
          </div>
        </div>
      </div>

      {/* ۳. بخش پایینی: امتداد سیم سبز چپ، امتداد سیم بنفش راست و کارت تمبری پرسش و روایت پیشنهادی */}
      <div className="relative w-full pt-1.5 pb-4">
        {/* ادامه یکپارچه سیم عمودی سمت راست تا پایین بخش میانی */}
        <div
          className="pointer-events-none absolute top-0 bottom-0 z-[2]"
          style={{
            right: '4.826%',
            width: '1.574%',
            backgroundColor: wireColor,
          }}
          aria-hidden="true"
        />

        {/* ادامه یکپارچه سیم عمودی سبز سمت چپ در کنار بخش بالایی کارت */}
        <div
          className="pointer-events-none absolute top-0 z-[2]"
          style={{
            left: '4.948%',
            width: '1.18%',
            height: '138px',
            backgroundColor: greenWireColor,
          }}
          aria-hidden="true"
        />

        {/* کارت تمبری پرسش مدلسازی حرکت + روایت پیشنهادی نظریه های اجتماعی */}
        <div
          ref={cardRef}
          className="relative z-[4] mx-auto w-[79.5%] max-w-[360px]"
          style={{
            filter: isDarkMode
              ? 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.72))'
              : 'drop-shadow(0 3px 7px rgba(14, 20, 56, 0.24))',
          }}
        >
          {/* پس‌زمینه تمبری با دندانه‌های دایره‌ای دقیق و سوراخ خط‌چین */}
          <svg
            width={cw}
            height={ch}
            viewBox={`0 0 ${cw} ${ch}`}
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <mask id={stampMaskId}>
                <rect x="0" y="0" width={cw} height={ch} fill="white" />
                {/* دندانه‌های لبه بالا و پایین */}
                {Array.from({ length: topCount + 1 }).map((_, idx) => {
                  const cx = (idx / topCount) * cw;
                  return (
                    <React.Fragment key={`tb-${idx}`}>
                      <circle cx={cx} cy={0} r={4.2} fill="black" />
                      <circle cx={cx} cy={ch} r={4.2} fill="black" />
                    </React.Fragment>
                  );
                })}
                {/* دندانه‌های لبه چپ و راست */}
                {Array.from({ length: sideCount + 1 }).map((_, idx) => {
                  const cy = (idx / sideCount) * ch;
                  return (
                    <React.Fragment key={`lr-${idx}`}>
                      <circle cx={0} cy={cy} r={4.2} fill="black" />
                      <circle cx={cw} cy={cy} r={4.2} fill="black" />
                    </React.Fragment>
                  );
                })}
                {/* دو نیم‌دایره جانبی روی خط‌چین جداکننده و سوراخ پانچ میانی */}
                <circle cx={0} cy={dividerY} r={6.5} fill="black" />
                <circle cx={cw} cy={dividerY} r={6.5} fill="black" />
                <circle cx={holeX} cy={dividerY} r={5.5} fill="black" />
              </mask>
            </defs>
            <rect
              x="0"
              y="0"
              width={cw}
              height={ch}
              fill={stampPaperColor}
              mask={`url(#${stampMaskId})`}
            />
          </svg>

          {/* محتوای داخل کارت تمبری */}
          <div className="relative z-10 flex flex-col px-[13px] py-[13px]">
            {/* کادر بالایی با گوشه‌های فرورفته: پرسش + سه کتیبه انتخابی */}
            <div
              className="w-full px-3.5 py-3 flex flex-col gap-3"
              style={{
                backgroundColor: innerBoxBg,
                clipPath: CLIP_NOTCH_5,
              }}
            >
              <p
                dir="rtl"
                className="text-right font-medium text-[14.5px] sm:text-[15.5px] leading-[1.6]"
                style={{ color: questionTextColor }}
              >
                از میان طرح های موجود در عالم، با کدام طرح قصد حرکت دارید؟
              </p>

              {/* گزینه‌های کتیبه‌ای در دو ردیف مطابق الگوی تصویر مرجع */}
              <div className="flex flex-col items-center gap-2 pb-0.5">
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {ANSWER_OPTIONS.slice(0, 2).map((opt) => {
                    const isSelected = selectedChoice === opt.id;
                    const chipLen = opt.id === 'bazaar' ? 114 : 118;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectChoice(opt.id)}
                        className="relative flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                        style={{ width: `${chipLen}px`, height: '30px' }}
                        aria-pressed={isSelected}
                      >
                        <BeytShape
                          length={chipLen}
                          step={5.5}
                          color={
                            isSelected
                              ? isDarkMode
                                ? '#4456b8'
                                : '#1f2275'
                              : isDarkMode
                              ? '#27326e'
                              : '#ffffff'
                          }
                          borderWidth={0}
                          className="absolute inset-0 m-auto"
                        />
                        <span
                          className="relative z-10 text-[12px] sm:text-[12.5px] font-medium whitespace-nowrap px-3"
                          style={{
                            color: isSelected
                              ? '#ffffff'
                              : isDarkMode
                              ? '#dce3ff'
                              : '#4b4f62',
                          }}
                        >
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {(() => {
                  const opt = ANSWER_OPTIONS[2];
                  const isSelected = selectedChoice === opt.id;
                  const chipLen = 118;
                  return (
                    <button
                      type="button"
                      onClick={() => handleSelectChoice(opt.id)}
                      className="relative flex items-center justify-center cursor-pointer transition-transform active:scale-95"
                      style={{ width: `${chipLen}px`, height: '30px' }}
                      aria-pressed={isSelected}
                    >
                      <BeytShape
                        length={chipLen}
                        step={5.5}
                        color={
                          isSelected
                            ? isDarkMode
                              ? '#4456b8'
                              : '#1f2275'
                            : isDarkMode
                            ? '#27326e'
                            : '#ffffff'
                        }
                        borderWidth={0}
                        className="absolute inset-0 m-auto"
                      />
                      <span
                        className="relative z-10 text-[12px] sm:text-[12.5px] font-medium whitespace-nowrap px-3"
                        style={{
                          color: isSelected
                            ? '#ffffff'
                            : isDarkMode
                            ? '#dce3ff'
                            : '#4b4f62',
                        }}
                      >
                        {opt.label}
                      </span>
                    </button>
                  );
                })()}
              </div>
            </div>

            {/* خط‌چین نقطه‌ای جداکننده میانی با جای پانچ */}
            <div
              ref={dividerRef}
              className="relative w-full h-[18px] flex items-center justify-center pointer-events-none"
              aria-hidden="true"
            >
              <div className="w-full flex items-center justify-between px-2">
                {Array.from({ length: dotCount }).map((_, idx) => (
                  <span
                    key={idx}
                    className="w-[4.5px] h-[4.5px] rounded-full shrink-0"
                    style={{
                      backgroundColor: isDarkMode
                        ? 'rgba(148, 163, 232, 0.45)'
                        : 'rgba(128, 132, 148, 0.45)',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* کادر پایینی با گوشه‌های فرورفته: روایت پیشنهادی «روایت نظریه های اجتماعی» */}
            <div
              onClick={onOpenRecommendedStory}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenRecommendedStory();
                }
              }}
              className="w-full px-3 py-2.5 flex items-center justify-between gap-2 cursor-pointer transition-all hover:brightness-95 active:scale-[0.99]"
              style={{
                backgroundColor: innerBoxBg,
                clipPath: CLIP_NOTCH_5,
              }}
              title="مطالعه روایت نظریه های اجتماعی"
            >
              {/* آیکون کتیبه کوچک سمت راست */}
              <div className="shrink-0">
                <PersianCardKatibeh size={20} color={isDarkMode ? '#4456b8' : '#0d102b'}>
                  <NavStoriesIcon className="w-[11px] h-[11px] text-white" />
                </PersianCardKatibeh>
              </div>

              {/* عنوان روایت پیشنهادی */}
              <span
                className="flex-1 min-w-0 text-center font-medium text-[13.5px] sm:text-[14.5px] truncate"
                style={{ color: questionTextColor }}
              >
                روایت نظریه های اجتماعی
              </span>

              {/* دکمه مستطیلی فلش باز کردن روایت در سمت چپ */}
              <span
                className="shrink-0 px-2.5 h-[20px] flex items-center justify-center text-white text-[13px] font-bold leading-none"
                style={{
                  backgroundColor: isDarkMode ? '#4456b8' : '#7f8391',
                }}
              >
                ←
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyHarekatView;
