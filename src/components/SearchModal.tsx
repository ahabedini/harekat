// صفحه جستجو با طراحی همسان زیلو در میان تمام اهداف، وظائف و برنامه‌های کاربر
import React, { useState, useMemo } from 'react';
import { Hadaf, Vazife, Barname, Amal } from '../types';
import { toPersianDigits } from '../utils/persianDate';
import { getArsehColor } from '../utils/arsehTheme';
import { renderNamayeKarIcon } from './NamayeIconPicker';
import { PersianCardKatibeh } from './PersianCardKatibeh';
import { ZilouTitleSquareIcon } from './PersianIcons';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';
import {
  DoubleBlueLine,
  COLOR_RECT_BG,
  COLOR_LINE,
  COLOR_RECT_BG_DARK,
  COLOR_LINE_DARK,
} from './PersianHeader';
import { ChevronLeft, Search, X } from 'lucide-react';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  ahdaf: Hadaf[];
  vazayef: Vazife[];
  barnameha: Barname[];
  amalha: Amal[];
  onSelectHadaf: (hadaf: Hadaf) => void;
  onSelectVazife: (vazife: Vazife) => void;
  onSelectBarname: (barname: Barname) => void;
  onSelectAmal: (amal: Amal) => void;
  isDarkMode?: boolean;
}

const HORIZON_LABEL: Record<Hadaf['ofogh'], string> = {
  long: 'بلند مدت',
  mid: 'میان مدت',
  short: 'کوتاه مدت',
};

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  ahdaf,
  vazayef,
  barnameha,
  amalha,
  onSelectHadaf,
  onSelectVazife,
  onSelectBarname,
  onSelectAmal,
  isDarkMode = false,
}) => {
  const [query, setQuery] = useState('');

  // نگاشت سریع شناسه کار برای تطبیق برنامه‌ها با عنوان و عرصه وظیفه مرتبط
  const vazifeMap = useMemo(() => {
    const map = new Map<string, Vazife>();
    vazayef.forEach((v) => map.set(v.shenasehVazife, v));
    return map;
  }, [vazayef]);

  // فیلتر زنده در میان اهداف (عنوان، توضیحات، شاخص سنجش، افق و برچسب‌ها)
  const matchedGoals = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ahdaf;
    return ahdaf.filter((h) => {
      return (
        h.onvan.toLowerCase().includes(q) ||
        (h.tozihat && h.tozihat.toLowerCase().includes(q)) ||
        (h.shakhesSanjesh && h.shakhesSanjesh.toLowerCase().includes(q)) ||
        (h.mohlat && h.mohlat.toLowerCase().includes(q)) ||
        (h.tarikhHadaf && h.tarikhHadaf.toLowerCase().includes(q)) ||
        HORIZON_LABEL[h.ofogh].includes(q) ||
        (h.barchasb && h.barchasb.some((t) => t.toLowerCase().includes(q)))
      );
    });
  }, [ahdaf, query]);

  // فیلتر زنده در میان کارها و وظائف (عنوان، توضیحات و برچسب‌ها)
  const matchedTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vazayef;
    return vazayef.filter((v) => {
      return (
        v.onvan.toLowerCase().includes(q) ||
        (v.tozihat && v.tozihat.toLowerCase().includes(q)) ||
        (v.barchasb && v.barchasb.some((t) => t.toLowerCase().includes(q)))
      );
    });
  }, [vazayef, query]);

  // فیلتر زنده در میان برنامه‌های روزانه (زمان‌دار و بدون زمان)
  const matchedPlans = useMemo(() => {
    const q = query.trim().toLowerCase();
    const timed = barnameha
      .map((b) => ({ kind: 'barname' as const, item: b, vazife: vazifeMap.get(b.shenaseVazife) }))
      .filter((entry): entry is { kind: 'barname'; item: Barname; vazife: Vazife } => !!entry.vazife)
      .filter(({ item, vazife }) => {
        if (!q) return true;
        return (
          vazife.onvan.toLowerCase().includes(q) ||
          (vazife.tozihat && vazife.tozihat.toLowerCase().includes(q)) ||
          (vazife.barchasb && vazife.barchasb.some((t) => t.toLowerCase().includes(q))) ||
          item.tarikhOnvan.toLowerCase().includes(q) ||
          item.tarikh.toLowerCase().includes(q) ||
          item.saatAnjam.toLowerCase().includes(q) ||
          item.saatPayan.toLowerCase().includes(q) ||
          (item.tozihatVazeiyat && item.tozihatVazeiyat.toLowerCase().includes(q)) ||
          'زمان‌دار'.includes(q) ||
          'زمان دار'.includes(q)
        );
      });

    const untimed = amalha
      .map((a) => ({ kind: 'amal' as const, item: a, vazife: vazifeMap.get(a.shenaseVazife) }))
      .filter((entry): entry is { kind: 'amal'; item: Amal; vazife: Vazife } => !!entry.vazife)
      .filter(({ item, vazife }) => {
        if (!q) return true;
        return (
          vazife.onvan.toLowerCase().includes(q) ||
          (vazife.tozihat && vazife.tozihat.toLowerCase().includes(q)) ||
          (vazife.barchasb && vazife.barchasb.some((t) => t.toLowerCase().includes(q))) ||
          item.tarikhOnvan.toLowerCase().includes(q) ||
          item.tarikh.toLowerCase().includes(q) ||
          (item.tozihat && item.tozihat.toLowerCase().includes(q)) ||
          (item.tozihatVazeiyat && item.tozihatVazeiyat.toLowerCase().includes(q)) ||
          'بدون زمان'.includes(q)
        );
      });

    return [...timed, ...untimed];
  }, [barnameha, amalha, vazifeMap, query]);

  if (!isOpen) return null;

  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const btnSolidBg = isDarkMode ? '#3344a6' : '#1f2275';
  const totalResults = matchedGoals.length + matchedTasks.length + matchedPlans.length;

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden select-none font-rooznameh transition-colors ${
        isDarkMode ? 'bg-[#0b0e24] dark-theme text-[#e4e9ff]' : 'bg-white text-[#1f2275]'
      } zilou-canvas`}
      dir="rtl"
    >
      <div className="zilou-weave-overlay" aria-hidden="true" />

      {/* نوار ثابت بالایی هم‌سبک سایر بخش‌های برنامه */}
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

      {/* عنوان صفحه و کادر ورودی جستجو */}
      <div className="relative z-10 px-3 sm:px-4 pt-1 shrink-0 space-y-2">
        <div>
          <div className="flex items-center justify-between px-1 pb-1.5 overflow-visible">
            <div className="flex items-center gap-2 min-w-0 overflow-visible">
              <ZilouTitleSquareIcon className="w-8 h-8 shrink-0" isDarkMode={isDarkMode} />
              <img
                src="/assets/aistudio/IMG_20261116_233834_881_868444ef.png"
                alt="جستجو در اهداف و وظائف و برنامه‌ها"
                draggable={false}
                className="h-[114px] sm:h-[126px] -my-[41px] sm:-my-[45px] w-auto max-w-[228px] sm:max-w-[252px] object-contain select-none pointer-events-none translate-y-[2px]"
                style={{ filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER }}
              />
            </div>
            <span
              className="px-2 py-0.5 text-[13px] font-bold shrink-0"
              style={{
                backgroundColor: currentRectBg,
                color: isDarkMode ? '#dce3ff' : '#1f2275',
              }}
            >
              {toPersianDigits(totalResults)} مورد
            </span>
          </div>
          <div className="w-full h-[4px]" style={{ backgroundColor: currentLineColor }} />
        </div>

        {/* کادر سرچ یکپارچه با استایل کادر عنوان نرم‌افزار */}
        <div className="px-[6px]">
          <div
            className="w-full p-1.5 flex items-center gap-1.5 rounded-none"
            style={{ backgroundColor: btnSolidBg }}
          >
            <div
              className={`w-10 h-10 shrink-0 flex items-center justify-center ${
                isDarkMode ? 'bg-[#0b0e24] text-[#dce3ff]' : 'bg-white text-[#1f2275]'
              }`}
            >
              <Search className="w-5 h-5 stroke-[2.2]" />
            </div>

            <div className="relative flex-1 h-10 border-2 border-white/95 flex items-center pr-3 pl-2">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="..."
                aria-label="جستجو در اهداف و وظائف و برنامه‌ها"
                className="w-full bg-transparent text-white placeholder:text-white/75 font-rooznameh text-[18px] sm:text-[19px] font-bold outline-hidden text-right leading-[1.6] translate-y-[2px]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="shrink-0 p-1 text-white/85 hover:text-white cursor-pointer"
                  aria-label="پاک کردن متن جستجو"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="w-full h-[3px]" style={{ backgroundColor: currentLineColor }} />
      </div>

      {/* لیست نتایج در قالب کتیبه‌های اهداف و کارها هم‌اندازه نمای اصلی برنامه */}
      <div className="relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-3 sm:px-4 py-2.5">
        {totalResults === 0 ? (
          <div className="px-2.5 sm:px-3">
            <div
              className="mt-4 p-4 text-center border text-[16px] font-bold"
              style={{
                backgroundColor: currentRectBg,
                borderColor: isDarkMode ? 'rgba(103,130,255,0.35)' : 'rgba(31,34,117,0.2)',
                color: isDarkMode ? '#cfd8ff' : '#2b326c',
              }}
            >
              موردی در اهداف، وظائف و برنامه‌ها یافت نشد.
            </div>
          </div>
        ) : (
          <div className="px-2.5 sm:px-3 space-y-4">
            {/* نتایج بخش اهداف */}
            {matchedGoals.length > 0 && (
              <section className="space-y-[7px]">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[17px] font-bold shrink-0 ${
                      isDarkMode ? 'text-[#dce3ff]' : 'text-[#1f2275]'
                    }`}
                  >
                    اهداف ({toPersianDigits(matchedGoals.length)})
                  </span>
                  <div
                    className="flex-1 h-[3px] opacity-75"
                    style={{ backgroundColor: currentLineColor }}
                  />
                </div>

                <div className="space-y-[7px]">
                  {matchedGoals.map((h) => {
                    const color = getArsehColor(h.arsehKar, isDarkMode);
                    return (
                      <div
                        key={h.shenasehHadaf}
                        onClick={() => {
                          onSelectHadaf(h);
                          onClose();
                        }}
                        className="flex items-center w-full box-border py-0.5 px-0.5 gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-[0.99]"
                      >
                        <div className="shrink-0 mr-0.5 sm:mr-1">
                          <PersianCardKatibeh size={42} color={color}>
                            {renderNamayeKarIcon(h.namayeKar, h.arsehKar, 'w-[18px] h-[18px] text-white stroke-[2.2]')}
                          </PersianCardKatibeh>
                        </div>

                        <div
                          className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-3.5 sm:pr-6 sm:pl-4 flex items-center justify-between gap-2 shadow-xs"
                          style={{ backgroundColor: color }}
                        >
                          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
                            <h3 className="font-rooznameh text-[17px] sm:text-[18.5px] font-bold text-white truncate leading-tight translate-y-[3px]">
                              {toPersianDigits(h.onvan)}
                            </h3>
                            {(h.tozihat || h.shakhesSanjesh) && (
                              <p className="font-rooznameh text-[13px] sm:text-[14px] text-white/68 truncate leading-snug -translate-y-[1px]">
                                {toPersianDigits(h.tozihat || h.shakhesSanjesh)}
                              </p>
                            )}
                          </div>

                          <span
                            className="shrink-0 px-1.5 h-[16px] flex items-center justify-center border text-[11.5px] font-bold translate-x-[5px]"
                            style={{
                              backgroundColor: isDarkMode ? 'rgba(8,10,28,0.44)' : 'rgba(11,14,46,0.32)',
                              borderColor: 'rgba(255,255,255,0.2)',
                              color: '#ffffff',
                            }}
                          >
                            <span className="leading-none pt-[1px]">{HORIZON_LABEL[h.ofogh]}</span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* نتایج بخش کارها و وظائف */}
            {matchedTasks.length > 0 && (
              <section className="space-y-[7px]">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[17px] font-bold shrink-0 ${
                      isDarkMode ? 'text-[#dce3ff]' : 'text-[#1f2275]'
                    }`}
                  >
                    کارها و وظائف ({toPersianDigits(matchedTasks.length)})
                  </span>
                  <div
                    className="flex-1 h-[3px] opacity-75"
                    style={{ backgroundColor: currentLineColor }}
                  />
                </div>

                <div className="space-y-[7px]">
                  {matchedTasks.map((v) => {
                    const color = getArsehColor(v.arsehKar, isDarkMode);
                    return (
                      <div
                        key={v.shenasehVazife}
                        onClick={() => {
                          onSelectVazife(v);
                          onClose();
                        }}
                        className="flex items-center w-full box-border py-0.5 px-0.5 gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-[0.99]"
                      >
                        <div className="shrink-0 mr-0.5 sm:mr-1">
                          <PersianCardKatibeh size={42} color={color}>
                            {renderNamayeKarIcon(v.namayeKar, v.arsehKar, 'w-[18px] h-[18px] text-white stroke-[2.2]')}
                          </PersianCardKatibeh>
                        </div>

                        <div
                          className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-3.5 sm:pr-6 sm:pl-4 flex items-center justify-between gap-2 shadow-xs"
                          style={{ backgroundColor: color }}
                        >
                          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
                            <h3 className="font-rooznameh text-[17px] sm:text-[18.5px] font-bold text-white truncate leading-tight translate-y-[3px]">
                              {toPersianDigits(v.onvan)}
                            </h3>
                            {v.tozihat && (
                              <p className="font-rooznameh text-[13px] sm:text-[14px] text-white/68 truncate leading-snug -translate-y-[1px]">
                                {toPersianDigits(v.tozihat)}
                              </p>
                            )}
                          </div>

                          <span
                            className="shrink-0 px-1.5 h-[16px] flex items-center justify-center border text-[11.5px] font-bold translate-x-[5px]"
                            style={{
                              backgroundColor: isDarkMode ? 'rgba(8,10,28,0.44)' : 'rgba(11,14,46,0.32)',
                              borderColor: 'rgba(255,255,255,0.2)',
                              color: '#ffffff',
                            }}
                          >
                            <span className="leading-none pt-[1px]">
                              {v.sabet ? 'زمان‌دار' : 'بدون زمان'}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* نتایج بخش برنامه‌ها (زمان‌دار و بدون زمان) */}
            {matchedPlans.length > 0 && (
              <section className="space-y-[7px]">
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[17px] font-bold shrink-0 ${
                      isDarkMode ? 'text-[#dce3ff]' : 'text-[#1f2275]'
                    }`}
                  >
                    برنامه‌ها ({toPersianDigits(matchedPlans.length)})
                  </span>
                  <div
                    className="flex-1 h-[3px] opacity-75"
                    style={{ backgroundColor: currentLineColor }}
                  />
                </div>

                <div className="space-y-[7px]">
                  {matchedPlans.map((entry) => {
                    const { kind, item, vazife } = entry;
                    const color = getArsehColor(vazife.arsehKar, isDarkMode);
                    const key =
                      kind === 'barname'
                        ? `plan-b-${item.shenaseBarname}`
                        : `plan-a-${item.shenaseAmal}`;
                    const subtitle =
                      kind === 'barname'
                        ? `${toPersianDigits(item.tarikhOnvan)} • ${toPersianDigits(
                            item.saatAnjam
                          )} تا ${toPersianDigits(item.saatPayan)}${
                            item.tozihatVazeiyat ? ` — ${toPersianDigits(item.tozihatVazeiyat)}` : ''
                          }`
                        : `${toPersianDigits(item.tarikhOnvan)}${
                            item.tozihatVazeiyat || item.tozihat
                              ? ` — ${toPersianDigits(item.tozihatVazeiyat || item.tozihat)}`
                              : ''
                          }`;

                    return (
                      <div
                        key={key}
                        onClick={() => {
                          if (kind === 'barname') {
                            onSelectBarname(item);
                          } else {
                            onSelectAmal(item);
                          }
                          onClose();
                        }}
                        className="flex items-center w-full box-border py-0.5 px-0.5 gap-2 cursor-pointer transition-all hover:brightness-110 active:scale-[0.99]"
                      >
                        <div className="shrink-0 mr-0.5 sm:mr-1">
                          <PersianCardKatibeh size={42} color={color}>
                            {renderNamayeKarIcon(
                              vazife.namayeKar,
                              vazife.arsehKar,
                              'w-[18px] h-[18px] text-white stroke-[2.2]'
                            )}
                          </PersianCardKatibeh>
                        </div>

                        <div
                          className="flex-1 min-w-0 h-[42px] beyt-shape-horizontal pr-5.5 pl-3.5 sm:pr-6 sm:pl-4 flex items-center justify-between gap-2 shadow-xs"
                          style={{ backgroundColor: color }}
                        >
                          <div className="flex-1 min-w-0 text-right overflow-hidden flex flex-col justify-center mr-0.5">
                            <h3 className="font-rooznameh text-[17px] sm:text-[18.5px] font-bold text-white truncate leading-tight translate-y-[3px]">
                              {toPersianDigits(vazife.onvan)}
                            </h3>
                            <p className="font-rooznameh text-[13px] sm:text-[14px] text-white/68 truncate leading-snug -translate-y-[1px]">
                              {subtitle}
                            </p>
                          </div>

                          <span
                            className="shrink-0 px-1.5 h-[16px] flex items-center justify-center border text-[11.5px] font-bold translate-x-[5px]"
                            style={{
                              backgroundColor: isDarkMode
                                ? 'rgba(8,10,28,0.44)'
                                : 'rgba(11,14,46,0.32)',
                              borderColor: 'rgba(255,255,255,0.2)',
                              color: '#ffffff',
                            }}
                          >
                            <span className="leading-none pt-[1px]">
                              {kind === 'barname' ? 'زمان‌دار' : 'بدون زمان'}
                            </span>
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchModal;
