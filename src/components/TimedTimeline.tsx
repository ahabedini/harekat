import React from 'react';
import { Vazife, Barname, Amal, ItemBedoneBarname } from '../types';
import {
  parseTimeToMinutes,
  formatMinutesToTime,
} from '../utils/persianDate';
import { BarnamehCard, SubAmalItem } from './BarnamehCard';
import { BedoneBarnamehCard } from './BedoneBarnamehCard';
import { TadakholCard } from './TadakholCard';

// مشخصات ورودی خط زمان برنامه‌های زمان‌دار روز
interface TimedTimelineProps {
  vazayef: Vazife[];
  barnameha: Barname[];
  amalha?: Amal[];
  onToggleComplete: (barnameId: string) => void;
  onToggleSkip: (barnameId: string) => void;
  onOpenGapTaskModal: (startTime: string, endTime: string) => void;
  onClickItemExecute: (barname: Barname, vazife: Vazife) => void;
  onEditStatusNote?: (barname: Barname, vazife: Vazife) => void;
  onToggleSubAmal?: (amalId: string) => void;
  onTapSubAmal?: (amal: Amal, vazife: Vazife) => void;
  onEditSubAmalStatusNote?: (amal: Amal, vazife: Vazife) => void;
  isDarkMode?: boolean;
  highlightedSearchKey?: string | null;
  selectionMode?: boolean;
  selectedIds?: string[];
  onLongPressBarname?: (barnameId: string) => void;
  onToggleSelectBarname?: (barnameId: string) => void;
}

// گره‌های قابل نمایش در خط زمان: برنامه، شکاف خالی یا هشدار تداخل
type TimelineItemNode =
  | {
      type: 'barname';
      key: string;
      barname: Barname;
      vazife: Vazife;
      index: number;
    }
  | {
      type: 'gap';
      key: string;
      gap: ItemBedoneBarname;
    }
  | {
      type: 'tadakhol';
      key: string;
      mizanTadakholDaqiqeh: number;
    };

const TimedTimelineComponent: React.FC<TimedTimelineProps> = ({
  vazayef,
  barnameha,
  amalha = [],
  onToggleComplete,
  onToggleSkip,
  onOpenGapTaskModal,
  onClickItemExecute,
  onEditStatusNote,
  onToggleSubAmal,
  onTapSubAmal,
  onEditSubAmalStatusNote,
  isDarkMode = false,
  highlightedSearchKey = null,
  selectionMode = false,
  selectedIds = [],
  onLongPressBarname,
  onToggleSelectBarname,
}) => {
  // نگاشت سریع شناسه وظیفه به آبجکت وظیفه برای دسترسی O(1)
  const vazifeMap = React.useMemo(() => {
    const map = new Map<string, Vazife>();
    vazayef.forEach((v) => map.set(v.shenasehVazife, v));
    return map;
  }, [vazayef]);

  // گروه‌بندی کارهای بدون زمانِ زیرمجموعه بر اساس شناسه برنامه زمان‌دار والد
  const subAmalsByBarnameId = React.useMemo(() => {
    const map = new Map<string, SubAmalItem[]>();
    amalha.forEach((amal) => {
      if (!amal.shenaseBarnameMortabet) return;
      const v = vazifeMap.get(amal.shenaseVazife);
      if (!v) return;
      const list = map.get(amal.shenaseBarnameMortabet) || [];
      list.push({ amal, vazife: v });
      map.set(amal.shenaseBarnameMortabet, list);
    });
    return map;
  }, [amalha, vazifeMap]);

  // محاسبه ترتیب برنامه‌ها، بازه‌های خالی و تداخل‌های زمانی در شبانه‌روز (۰۰:۰۰ تا ۲۳:۵۹)
  const timelineNodes = React.useMemo(() => {
    const sorted = [...barnameha]
      .filter((b) => b.saatAnjam && b.saatPayan)
      .sort((a, b) => parseTimeToMinutes(a.saatAnjam) - parseTimeToMinutes(b.saatAnjam));

    const dayStartMinutes = 0; // ساعت شروع هر روز از 00:00
    const dayEndMinutes = 23 * 60 + 59; // تا ساعت 23:59

    // در صورت نبود هیچ برنامه زمان‌دار، کل روز به صورت یک بازه قابل برنامه‌ریزی نمایش داده می‌شود
    if (sorted.length === 0) {
      const fullDayGap: TimelineItemNode = {
        type: 'gap',
        key: 'gap-0000-2359',
        gap: {
          shoro: '00:00',
          payan: '23:59',
          moddatDaqiqeh: dayEndMinutes,
        },
      };
      return [fullDayGap];
    }

    const nodes: TimelineItemNode[] = [];
    let cursor = dayStartMinutes;
    let barIndex = 0;

    for (let i = 0; i < sorted.length; i++) {
      const item = sorted[i];
      const vazife = vazifeMap.get(item.shenaseVazife);
      if (!vazife) continue;

      const shoro = parseTimeToMinutes(item.saatAnjam);
      const duration = item.mizanZamanEjra || (parseTimeToMinutes(item.saatPayan) - shoro) || 30;
      const payan = shoro + duration;

      if (shoro > cursor) {
        // وجود فاصله خالی بین پایان برنامه قبلی و شروع برنامه فعلی
        const gapDuration = shoro - cursor;
        if (gapDuration >= 5) {
          nodes.push({
            type: 'gap',
            key: `gap-${cursor}-${shoro}`,
            gap: {
              shoro: formatMinutesToTime(cursor),
              payan: formatMinutesToTime(shoro),
              moddatDaqiqeh: gapDuration,
            },
          });
        }
        nodes.push({
          type: 'barname',
          key: `barname-${item.shenaseBarname}`,
          barname: item,
          vazife,
          index: barIndex++,
        });
        cursor = payan;
      } else if (shoro < cursor) {
        // ثبت هشدار تداخل زمانی با برنامه قبلی
        const overlap = cursor - shoro;
        nodes.push({
          type: 'tadakhol',
          key: `tadakhol-${item.shenaseBarname}-${i}`,
          mizanTadakholDaqiqeh: overlap,
        });
        nodes.push({
          type: 'barname',
          key: `barname-${item.shenaseBarname}`,
          barname: item,
          vazife,
          index: barIndex++,
        });
        cursor = Math.max(cursor, payan);
      } else {
        // اتصال دقیق بدون فاصله و تداخل به برنامه قبلی
        nodes.push({
          type: 'barname',
          key: `barname-${item.shenaseBarname}`,
          barname: item,
          vazife,
          index: barIndex++,
        });
        cursor = payan;
      }
    }

    // بازه خالی باقی‌مانده تا پایان شبانه‌روز (۲۳:۵۹)
    if (cursor < dayEndMinutes) {
      nodes.push({
        type: 'gap',
        key: `gap-${cursor}-${dayEndMinutes}`,
        gap: {
          shoro: formatMinutesToTime(cursor),
          payan: formatMinutesToTime(dayEndMinutes),
          moddatDaqiqeh: dayEndMinutes - cursor,
        },
      });
    }

    return nodes;
  }, [barnameha, vazifeMap]);

  if (timelineNodes.length === 0) {
    return null;
  }

  return (
    <div className="w-full min-h-full flex flex-col flex-1 justify-start pb-0 pt-0 pr-[2px] pl-1 sm:pr-[4px] sm:pl-1.5 select-none" dir="rtl">
      {timelineNodes.map((node, idx) => {
        const isFirst = idx === 0;
        const isLast = idx === timelineNodes.length - 1;

        if (node.type === 'barname') {
          const searchKey = `barname-${node.barname.shenaseBarname}`;
          const isHighlighted = highlightedSearchKey === searchKey;
          return (
            <div
              key={node.key}
              data-katibeh-key={searchKey}
              className={`w-full transition-all duration-300 ${
                isLast ? 'flex-1 flex flex-col' : ''
              } ${
                isHighlighted
                  ? isDarkMode
                    ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
                    : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
                  : ''
              }`}
            >
              <BarnamehCard
                barname={node.barname}
                vazife={node.vazife}
                replacementVazife={
                  node.barname.shenasehVazifeJaygozin
                    ? vazifeMap.get(node.barname.shenasehVazifeJaygozin)
                    : undefined
                }
                subAmalItems={subAmalsByBarnameId.get(node.barname.shenaseBarname) || []}
                highlightedSearchKey={highlightedSearchKey}
                index={node.index}
                isFirst={isFirst}
                isLast={isLast}
                onTap={() => onClickItemExecute(node.barname, node.vazife)}
                onToggleDone={() => onToggleComplete(node.barname.shenaseBarname)}
                onToggleClose={() => onToggleSkip(node.barname.shenaseBarname)}
                onEditStatusNote={() => onEditStatusNote?.(node.barname, node.vazife)}
                onToggleSubAmal={onToggleSubAmal}
                onTapSubAmal={onTapSubAmal}
                onEditSubAmalStatusNote={onEditSubAmalStatusNote}
                isDarkMode={isDarkMode}
                selectionMode={selectionMode}
                isSelected={selectedIds.includes(node.barname.shenaseBarname)}
                onLongPress={() => onLongPressBarname?.(node.barname.shenaseBarname)}
                onToggleSelect={() => onToggleSelectBarname?.(node.barname.shenaseBarname)}
              />
            </div>
          );
        }

        if (node.type === 'gap') {
          return (
            <BedoneBarnamehCard
              key={node.key}
              gap={node.gap}
              isFirst={isFirst}
              isLast={isLast}
              onOpenAddModal={onOpenGapTaskModal}
              isDarkMode={isDarkMode}
            />
          );
        }

        if (node.type === 'tadakhol') {
          return (
            <TadakholCard
              key={node.key}
              mizanTadakholDaqiqeh={node.mizanTadakholDaqiqeh}
            />
          );
        }

        return null;
      })}
    </div>
  );
};

// بهینه‌سازی خط زمان با React.memo
export const TimedTimeline = React.memo(TimedTimelineComponent);

