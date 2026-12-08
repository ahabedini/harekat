import React, { useMemo, useState, useEffect } from 'react';
import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  Clock,
  FileText,
  Film,
  Flag,
  Hash,
  Headphones,
  Image as ImageIcon,
  ImageOff,
  ListChecks,
  Pause,
  Play,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { Revayat, StoryMediaBlock } from '../types';
import { ARSEH_CONFIG } from '../data/initialData';
import { DASTEBANDI_NIAZ_LABELS, JENSE_REVAYAT_LABELS } from '../data/storiesData';
import {
  COLOR_DEEP,
  COLOR_DEEP_DARK,
  COLOR_LINE,
  COLOR_LINE_DARK,
  COLOR_RECT_BG,
  COLOR_RECT_BG_DARK,
  CarpetCornerBracket,
  DoubleBlueLine,
} from './PersianHeader';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './ZaroratPngIcon';
import { getArsehColor } from '../utils/arsehTheme';
import { toPersianDigits } from '../utils/persianDate';
import { renderArsehIcon } from './PersianIcons';

interface StoryReaderModalProps {
  story: Revayat | null;
  isOpen: boolean;
  isDarkMode?: boolean;
  isBookmarked: boolean;
  isMyStory: boolean;
  isMyIssue: boolean;
  isFollowedRavi?: boolean;
  onToggleBookmark: (storyId: string) => void;
  onToggleMyStory: (storyId: string) => void;
  onToggleMyIssue: (storyId: string) => void;
  onToggleFollowRavi?: (raviId: string, raviName: string) => void;
  onClose: () => void;
}

const formatSecToPersianTime = (totalSec: number): string => {
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  return `${toPersianDigits(String(mins).padStart(2, '0'))}:${toPersianDigits(
    String(secs).padStart(2, '0')
  )}`;
};

const StoryMediaImage: React.FC<{
  src: string;
  alt: string;
  isDarkMode: boolean;
}> = ({ src, alt, isDarkMode }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`w-full h-44 flex flex-col items-center justify-center gap-2 ${
          isDarkMode ? 'bg-[#181f4a] text-[#8fa0ff]' : 'bg-[#eceff9] text-[#3a438a]'
        }`}
      >
        <ImageOff className="w-7 h-7" />
        <span className="text-xs font-bold">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full max-h-60 object-cover block"
    />
  );
};

export const StoryReaderModal: React.FC<StoryReaderModalProps> = ({
  story,
  isOpen,
  isDarkMode = false,
  isBookmarked,
  isMyStory,
  isMyIssue,
  isFollowedRavi = false,
  onToggleBookmark,
  onToggleMyStory,
  onToggleMyIssue,
  onToggleFollowRavi,
  onClose,
}) => {
  const [playingBlockId, setPlayingBlockId] = useState<string | null>(null);
  const [playProgressSec, setPlayProgressSec] = useState<Record<string, number>>({});

  useEffect(() => {
    setPlayingBlockId(null);
    setPlayProgressSec({});
  }, [story?.shenaseRevayat]);

  useEffect(() => {
    if (!playingBlockId || !story) return;
    const block = story.mediaBlocks.find((b) => b.id === playingBlockId);
    if (!block) return;
    const totalSeconds =
      block.kind === 'sout'
        ? Math.max(30, block.zamanShenidanSout * 60)
        : block.kind === 'video'
        ? Math.max(30, block.zamanDidanVideo * 60)
        : 60;

    const timer = window.setInterval(() => {
      setPlayProgressSec((prev) => {
        const nextVal = (prev[playingBlockId] || 0) + 1;
        if (nextVal >= totalSeconds) {
          setPlayingBlockId(null);
          return { ...prev, [playingBlockId]: 0 };
        }
        return { ...prev, [playingBlockId]: nextVal };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playingBlockId, story]);

  const sortedBlocks = useMemo<StoryMediaBlock[]>(() => {
    if (!story) return [];
    return [...story.mediaBlocks].sort(
      (a, b) => a.shomareTartibChinesh - b.shomareTartibChinesh
    );
  }, [story]);

  if (!isOpen || !story) return null;

  const currentLineColor = isDarkMode ? COLOR_LINE_DARK : COLOR_LINE;
  const currentRectBg = isDarkMode ? COLOR_RECT_BG_DARK : COLOR_RECT_BG;
  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;
  const primaryArsehColor = getArsehColor(story.arseh, isDarkMode);
  const jenseMeta = JENSE_REVAYAT_LABELS[story.jenseRevayat];

  return (
    <div
      className={`absolute inset-0 z-40 flex flex-col overflow-hidden select-text font-tehran transition-colors ${
        isDarkMode ? 'bg-[#0b0e24] dark-theme text-[#e4e9ff]' : 'bg-white text-[#1f2275]'
      } zilou-canvas`}
      dir="rtl"
    >
      <div className="zilou-weave-overlay" aria-hidden="true" />

      {/* هدر ثابت بالای پنجره روایت */}
      <div
        className={`relative z-20 w-full shrink-0 px-3 sm:px-4 overflow-visible select-none ${
          isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
        }`}
        style={{ paddingTop: 'var(--zilou-gap, 8px)' }}
      >
        <DoubleBlueLine color={currentLineColor} />
        <div className="flex items-center justify-between pt-2 pb-1 px-1 overflow-visible">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-6 shrink-0"
              style={{ backgroundColor: primaryArsehColor }}
              aria-hidden="true"
            />
            <span
              className={`text-[15px] sm:text-[16px] font-bold truncate ${
                isDarkMode ? 'text-[#d9e1ff]' : 'text-[#1f2275]'
              }`}
            >
              {jenseMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80 -translate-y-[8px] overflow-visible shrink-0"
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
              className="w-6 h-6 stroke-[2.5] translate-y-[6px]"
              style={{ color: isDarkMode ? '#6782ff' : '#9ca7e6' }}
            />
          </button>
        </div>
      </div>

      {/* بدنه اسکرولی روایت */}
      <div className="relative z-10 flex-1 overflow-y-auto overscroll-contain no-scrollbar px-3 sm:px-4 pb-8 pt-1 space-y-3">
        {/* کارت معرفی و جلد روایت */}
        <div
          className="relative p-[13px]"
          style={{
            backgroundColor: isDarkMode ? '#141a3f' : '#f7f5ee',
            boxShadow: `inset 0 0 0 1px ${isDarkMode ? '#2b3878' : '#d8d4c3'}`,
          }}
        >
          <CarpetCornerBracket position="tr" color={currentDeepColor} size={9} />
          <CarpetCornerBracket position="tl" color={currentDeepColor} size={9} />
          <CarpetCornerBracket position="br" color={currentDeepColor} size={9} />
          <CarpetCornerBracket position="bl" color={currentDeepColor} size={9} />

          {story.coverImage && (
            <div className="overflow-hidden mb-3 border border-black/10">
              <StoryMediaImage
                src={story.coverImage}
                alt={story.onvanRevayat}
                isDarkMode={isDarkMode}
              />
            </div>
          )}

          <h1
            className={`text-[18px] sm:text-[20px] font-bold leading-snug mb-1.5 ${
              isDarkMode ? 'text-white' : 'text-[#1c1f57]'
            }`}
          >
            {story.onvanRevayat}
          </h1>

          <p
            className={`text-[13.5px] sm:text-[14.5px] leading-relaxed mb-3 ${
              isDarkMode ? 'text-[#a8b6eb]' : 'text-[#525873]'
            }`}
          >
            {story.zirOnvanRevayat}
          </p>

          {/* مشخصات راوی، زمان مطالعه و تاریخ انتشار */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t text-[12px] sm:text-[12.5px] ${
              isDarkMode
                ? 'border-[#2b3878] text-[#aebbff]'
                : 'border-[#ddd8c8] text-[#4c4f66]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 inline-block"
                  style={{ backgroundColor: isDarkMode ? '#2998a3' : '#3cb5bd' }}
                />
                <span>به روایت:</span>
                <strong className={isDarkMode ? 'text-white' : 'text-[#1f2275]'}>
                  {story.raviName}
                </strong>
              </div>
              {onToggleFollowRavi && (
                <button
                  type="button"
                  onClick={() => onToggleFollowRavi(story.shenaseRavi, story.raviName)}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11.5px] font-bold border transition-colors cursor-pointer ${
                    isFollowedRavi
                      ? isDarkMode
                        ? 'bg-[#2998a3] text-white border-[#2998a3]'
                        : 'bg-[#1f2275] text-white border-[#1f2275]'
                      : isDarkMode
                      ? 'bg-[#1b2354] text-[#cfe4ff] border-[#3d51a6] hover:bg-[#232d6b]'
                      : 'bg-white text-[#1f2275] border-[#1f2275]/35 hover:bg-[#e8ecfb]'
                  }`}
                >
                  {isFollowedRavi ? (
                    <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isFollowedRavi ? 'دنبال‌شده' : 'دنبال کردن'}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {toPersianDigits(story.zamanShenidanRevayat)} دقیقه
              </span>
              <span>{story.tarikhEijad}</span>
            </div>
          </div>

          {/* عرصه‌های مرتبط روایت (ArsehayeRevayat) */}
          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
            {story.arsehHa.map((arsehId) => {
              const info = ARSEH_CONFIG.find((a) => a.id === arsehId);
              if (!info) return null;
              return (
                <span
                  key={arsehId}
                  className="inline-flex items-center gap-1 px-2 py-0.5 text-[11.5px] text-white font-bold"
                  style={{ backgroundColor: getArsehColor(arsehId, isDarkMode) }}
                >
                  {renderArsehIcon(arsehId, 'w-3 h-3')}
                  <span>{info.titleFa}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* دکمه‌های تعاملی کاربر: نشان کردن / روایت من / مسئله من */}
        <div
          className="grid grid-cols-2 sm:grid-cols-3 gap-2 select-none"
          style={{ gridTemplateColumns: story.jenseRevayat === 'masale' ? undefined : 'repeat(2, minmax(0, 1fr))' }}
        >
          <button
            type="button"
            onClick={() => onToggleBookmark(story.shenaseRevayat)}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 text-[13px] font-bold border transition-colors cursor-pointer ${
              isBookmarked
                ? 'bg-[#1f2275] text-amber-300 border-[#1f2275]'
                : isDarkMode
                ? 'bg-[#181f4a] text-[#dbe1f6] border-[#354496] hover:bg-[#202961]'
                : 'bg-[#edf0fb] text-[#1f2275] border-[#bfc8ee] hover:bg-[#dfe5f8]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${isBookmarked ? 'fill-amber-300' : ''}`} />
            <span>{isBookmarked ? 'نشان‌شده' : 'نشان کردن'}</span>
          </button>

          <button
            type="button"
            onClick={() => onToggleMyStory(story.shenaseRevayat)}
            className={`flex items-center justify-center gap-1.5 py-2 px-2.5 text-[13px] font-bold border transition-colors cursor-pointer ${
              isMyStory
                ? 'bg-[#1e5c4a] text-white border-[#1e5c4a]'
                : isDarkMode
                ? 'bg-[#181f4a] text-[#dbe1f6] border-[#354496] hover:bg-[#202961]'
                : 'bg-[#edf0fb] text-[#1f2275] border-[#bfc8ee] hover:bg-[#dfe5f8]'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{isMyStory ? 'روایت من است' : 'انتخاب به عنوان روایت من'}</span>
          </button>

          {story.jenseRevayat === 'masale' && (
            <button
              type="button"
              onClick={() => onToggleMyIssue(story.shenaseRevayat)}
              className={`col-span-2 sm:col-span-1 flex items-center justify-center gap-1.5 py-2 px-2.5 text-[13px] font-bold border transition-colors cursor-pointer ${
                isMyIssue
                  ? 'bg-[#7a3142] text-white border-[#7a3142]'
                  : isDarkMode
                  ? 'bg-[#181f4a] text-[#f5d0d8] border-[#6b3949] hover:bg-[#291a28]'
                  : 'bg-[#fdf2f4] text-[#7a3142] border-[#e6bec7] hover:bg-[#fae3e8]'
              }`}
            >
              <Flag className="w-4 h-4" />
              <span>{isMyIssue ? 'مسئله من است' : 'انتخاب به عنوان مسئله من'}</span>
            </button>
          )}
        </div>

        {/* چیدمان بخش‌های رسانه‌ای روایت بر اساس ShomareTartibChinesh */}
        <div className="space-y-2.5">
          {sortedBlocks.map((block) => {
            if (block.kind === 'matn') {
              return (
                <section
                  key={block.id}
                  className={`p-3.5 border leading-relaxed ${
                    isDarkMode
                      ? 'bg-[#13193b] border-[#293675] text-[#e5ebff]'
                      : 'bg-white border-[#d6dcee] text-[#22253a]'
                  }`}
                >
                  {block.onvanMatn && (
                    <h2
                      className={`text-[15px] sm:text-[16px] font-bold mb-1.5 flex items-center gap-1.5 ${
                        isDarkMode ? 'text-[#9bb0ff]' : 'text-[#1f2275]'
                      }`}
                    >
                      <FileText className="w-4 h-4 shrink-0" />
                      <span>{block.onvanMatn}</span>
                    </h2>
                  )}
                  <p className="text-[14px] sm:text-[15px] leading-[1.85] text-justify">
                    {block.matn}
                  </p>
                  {(block.zamanMotaleeyeMatn || block.teedadKalamatMatn) && (
                    <div
                      className={`mt-2 pt-1.5 border-t text-[11px] flex items-center gap-3 ${
                        isDarkMode
                          ? 'border-[#25316b] text-[#98a7e8]'
                          : 'border-[#ebeef8] text-[#616787]'
                      }`}
                    >
                      {block.teedadKalamatMatn && (
                        <span>{toPersianDigits(block.teedadKalamatMatn)} کلمه</span>
                      )}
                      {block.zamanMotaleeyeMatn && (
                        <span>زمان مطالعه: {toPersianDigits(block.zamanMotaleeyeMatn)} دقیقه</span>
                      )}
                    </div>
                  )}
                </section>
              );
            }

            if (block.kind === 'tasvir') {
              return (
                <section
                  key={block.id}
                  className={`p-2.5 border ${
                    isDarkMode
                      ? 'bg-[#13193b] border-[#293675]'
                      : 'bg-[#f8f7f2] border-[#dad5c3]'
                  }`}
                >
                  {block.onvanTasvir && (
                    <div
                      className={`text-[13.5px] font-bold mb-1.5 flex items-center gap-1.5 ${
                        isDarkMode ? 'text-[#b4c2ff]' : 'text-[#1f2275]'
                      }`}
                    >
                      <ImageIcon className="w-4 h-4 shrink-0" />
                      <span>{block.onvanTasvir}</span>
                    </div>
                  )}
                  <div className="overflow-hidden border border-black/10">
                    <StoryMediaImage
                      src={block.tasvir}
                      alt={block.onvanTasvir || story.onvanRevayat}
                      isDarkMode={isDarkMode}
                    />
                  </div>
                  {block.tozihatTasvir && (
                    <p
                      className={`text-[12.5px] mt-1.5 ${
                        isDarkMode ? 'text-[#c2ccff]' : 'text-[#4c4f63]'
                      }`}
                    >
                      {block.tozihatTasvir}
                    </p>
                  )}
                </section>
              );
            }

            if (block.kind === 'sout') {
              const isPlaying = playingBlockId === block.id;
              const elapsed = playProgressSec[block.id] || 0;
              const totalSec = Math.max(30, block.zamanShenidanSout * 60);
              const pct = Math.min(100, Math.round((elapsed / totalSec) * 100));

              return (
                <section
                  key={block.id}
                  className="p-3 border transition-colors"
                  style={{
                    backgroundColor: currentRectBg,
                    borderColor: isDarkMode ? '#354596' : '#bfc7ec',
                  }}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPlayingBlockId((prev) => (prev === block.id ? null : block.id))
                        }
                        className="w-10 h-10 shrink-0 flex items-center justify-center text-white cursor-pointer transition-transform active:scale-95"
                        style={{ backgroundColor: currentDeepColor }}
                        aria-label={isPlaying ? 'توقف صوت' : 'پخش صوت'}
                      >
                        {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </button>

                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[13.5px] font-bold">
                          <Headphones className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{block.onvanSout}</span>
                        </div>
                        {block.tozihatSout && (
                          <p
                            className={`text-[12px] mt-0.5 leading-relaxed ${
                              isDarkMode ? 'text-[#bcc8ff]' : 'text-[#43497a]'
                            }`}
                          >
                            {block.tozihatSout}
                          </p>
                        )}
                      </div>
                    </div>

                    <span className="text-[11.5px] font-bold shrink-0">
                      {formatSecToPersianTime(elapsed)} /{' '}
                      {toPersianDigits(block.zamanShenidanSout)} دقیقه
                    </span>
                  </div>

                  <div
                    className={`w-full h-1.5 mt-2.5 overflow-hidden ${
                      isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
                    }`}
                  >
                    <div
                      className="h-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: currentDeepColor,
                      }}
                    />
                  </div>
                </section>
              );
            }

            if (block.kind === 'video') {
              const isPlaying = playingBlockId === block.id;
              const elapsed = playProgressSec[block.id] || 0;
              const totalSec = Math.max(30, block.zamanDidanVideo * 60);
              const pct = Math.min(100, Math.round((elapsed / totalSec) * 100));

              return (
                <section
                  key={block.id}
                  className={`border overflow-hidden ${
                    isDarkMode
                      ? 'bg-[#13193b] border-[#2e3d85]'
                      : 'bg-[#f4f6fc] border-[#c4cceb]'
                  }`}
                >
                  <div className="relative">
                    {block.posterTasvir ? (
                      <StoryMediaImage
                        src={block.posterTasvir}
                        alt={block.onvanVideo}
                        isDarkMode={isDarkMode}
                      />
                    ) : (
                      <div className="w-full h-36 bg-[#1b2250]" />
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        setPlayingBlockId((prev) => (prev === block.id ? null : block.id))
                      }
                      className="absolute inset-0 bg-black/35 hover:bg-black/45 transition-colors flex flex-col items-center justify-center gap-1.5 text-white cursor-pointer"
                    >
                      <span className="w-11 h-11 flex items-center justify-center bg-[#1f2275]/90 border border-white/40">
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
                      </span>
                      <span className="text-[12px] font-bold bg-black/55 px-2 py-0.5">
                        {isPlaying
                          ? `در حال پخش (${formatSecToPersianTime(elapsed)})`
                          : `مشاهده ویدئو (${toPersianDigits(block.zamanDidanVideo)} دقیقه)`}
                      </span>
                    </button>
                  </div>

                  <div className="p-2.5">
                    <div className="flex items-center gap-1.5 text-[13.5px] font-bold">
                      <Film className="w-4 h-4 shrink-0" />
                      <span>{block.onvanVideo}</span>
                    </div>
                    {block.tozihatVideo && (
                      <p
                        className={`text-[12px] mt-1 ${
                          isDarkMode ? 'text-[#becaff]' : 'text-[#4b5173]'
                        }`}
                      >
                        {block.tozihatVideo}
                      </p>
                    )}
                    {isPlaying && (
                      <div
                        className={`w-full h-1.5 mt-2 overflow-hidden ${
                          isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
                        }`}
                      >
                        <div
                          className="h-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: currentDeepColor }}
                        />
                      </div>
                    )}
                  </div>
                </section>
              );
            }

            // سند و فایل (SanadRevayat)
            return (
              <section
                key={block.id}
                className={`p-3 border flex items-start justify-between gap-2.5 ${
                  isDarkMode
                    ? 'bg-[#171e47] border-[#314087]'
                    : 'bg-[#f6f3e9] border-[#d6ceb6]'
                }`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <div
                    className="w-9 h-9 shrink-0 flex items-center justify-center text-white"
                    style={{ backgroundColor: '#8a6234' }}
                  >
                    <FileText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[13.5px] font-bold">{block.onvanSanad}</h3>
                    {block.tozihatSanad && (
                      <p
                        className={`text-[12px] mt-0.5 ${
                          isDarkMode ? 'text-[#c2ccff]' : 'text-[#555043]'
                        }`}
                      >
                        {block.tozihatSanad}
                      </p>
                    )}
                  </div>
                </div>
                <span className="text-[11px] font-bold shrink-0">
                  {toPersianDigits(block.zamanMotaleeyeSanad)} دقیقه مطالعه
                </span>
              </section>
            );
          })}
        </div>

        {/* راویان مشترک (RavianDigar) */}
        {story.ravianDigar && story.ravianDigar.length > 0 && (
          <section
            className={`p-3 border ${
              isDarkMode ? 'bg-[#13193b] border-[#293675]' : 'bg-[#f7f8fd] border-[#d3daf2]'
            }`}
          >
            <h3 className="text-[13.5px] font-bold mb-1.5 flex items-center gap-1.5">
              <Users className="w-4 h-4" />
              <span>راویان مشترک</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {story.ravianDigar.map((r) => (
                <span
                  key={r.shenaseRaviDigar}
                  className={`px-2 py-1 text-[12px] font-bold border ${
                    isDarkMode
                      ? 'bg-[#1b2354] border-[#37489c] text-[#dbe1f6]'
                      : 'bg-white border-[#c8d0ee] text-[#1f2275]'
                  }`}
                >
                  {r.nam}
                </span>
              ))}
            </div>
          </section>
        )}

        {/* کارهای زیرمجموعه روایت (KarhayeRevayat) */}
        {story.relatedTaskTitles && story.relatedTaskTitles.length > 0 && (
          <section
            className={`p-3 border ${
              isDarkMode ? 'bg-[#13193b] border-[#293675]' : 'bg-[#f7f8fd] border-[#d3daf2]'
            }`}
          >
            <h3 className="text-[13.5px] font-bold mb-1.5 flex items-center gap-1.5">
              <ListChecks className="w-4 h-4" />
              <span>کارهای پیشنهادی زیرمجموعه این روایت</span>
            </h3>
            <ul className="space-y-1.5">
              {story.relatedTaskTitles.map((title, idx) => (
                <li
                  key={idx}
                  className={`text-[13px] px-2.5 py-1.5 border flex items-center gap-2 ${
                    isDarkMode
                      ? 'bg-[#18204d] border-[#2e3c85] text-[#dfe6ff]'
                      : 'bg-white border-[#d6def6] text-[#1f2275]'
                  }`}
                >
                  <span
                    className="w-2 h-2 shrink-0"
                    style={{ backgroundColor: primaryArsehColor }}
                  />
                  <span>{title}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* نیازمندی‌های زیرمجموعه روایت (NiazmandihayeRevayat) */}
        {story.niazmandiHa && story.niazmandiHa.length > 0 && (
          <section
            className={`p-3 border ${
              isDarkMode ? 'bg-[#13193b] border-[#293675]' : 'bg-[#f9f6ef] border-[#dfd6c1]'
            }`}
          >
            <h3 className="text-[13.5px] font-bold mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>نیازمندی‌های این روایت</span>
            </h3>
            <div className="space-y-2">
              {story.niazmandiHa.map((niaz) => (
                <div
                  key={niaz.id}
                  className={`p-2.5 border ${
                    isDarkMode
                      ? 'bg-[#18204d] border-[#2e3c85]'
                      : 'bg-white border-[#e2dac6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[13px] font-bold">{niaz.onvanNiaz}</span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 shrink-0 ${
                        isDarkMode
                          ? 'bg-[#293675] text-[#cdd7ff]'
                          : 'bg-[#ede8da] text-[#57492b]'
                      }`}
                    >
                      {DASTEBANDI_NIAZ_LABELS[niaz.dastebandiNiaz]}
                    </span>
                  </div>
                  {niaz.tozihatNiaz && (
                    <p
                      className={`text-[12px] ${
                        isDarkMode ? 'text-[#bcc8ff]' : 'text-[#555246]'
                      }`}
                    >
                      {niaz.tozihatNiaz}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* برچسب‌های روایت (BarchasbRevayat) */}
        {story.barchasbHa.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {story.barchasbHa.map((tag) => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11.5px] border ${
                  isDarkMode
                    ? 'bg-[#141a3f] border-[#2c3a7d] text-[#b4c2ff]'
                    : 'bg-[#eef1fb] border-[#cbd3f0] text-[#283174]'
                }`}
              >
                <Hash className="w-3 h-3" />
                <span>{tag}</span>
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StoryReaderModal;
