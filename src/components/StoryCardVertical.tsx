import React, { useState } from 'react';
import { Bookmark, CheckCircle2, ImageOff, User } from 'lucide-react';
import { Revayat, StoryTemplateRatio } from '../types';
import { STORY_GENRE_MAP } from '../utils/arsehTheme';

export type VerticalStoryRatio = Exclude<StoryTemplateRatio, '9-16'>;

interface StoryCardVerticalProps {
  story: Revayat;
  isDarkMode?: boolean;
  isUnread?: boolean;
  isBookmarked?: boolean;
  isMyStory?: boolean;
  isMyIssue?: boolean;
  prioritizeImage?: boolean;
  onOpenStory: (story: Revayat) => void;
}

// برش متقارن چهار گوشه فرورفته کادرهای درونی به اندازه ۱ مربع شاخص (۵px)
const CLIP_NOTCH_5 =
  'polygon(5px 0%, calc(100% - 5px) 0%, calc(100% - 5px) 5px, 100% 5px, 100% calc(100% - 5px), calc(100% - 5px) calc(100% - 5px), calc(100% - 5px) 100%, 5px 100%, 5px calc(100% - 5px), 0% calc(100% - 5px), 0% 5px, 5px 5px)';

// برچسب کتیبه‌ای نیمه‌شفاف گوشه بالا-راست تصویر روایت (۲۰٪ ارتفاع ۱۸px = ۳.۶px)
const CLIP_GENRE_KATIBEH_SM =
  'polygon(7.2px 0%, calc(100% - 7.2px) 0%, calc(100% - 7.2px) 20%, calc(100% - 3.6px) 20%, calc(100% - 3.6px) 40%, 100% 40%, 100% 60%, calc(100% - 3.6px) 60%, calc(100% - 3.6px) 80%, calc(100% - 7.2px) 80%, calc(100% - 7.2px) 100%, 7.2px 100%, 7.2px 80%, 3.6px 80%, 3.6px 60%, 0% 60%, 0% 40%, 3.6px 40%, 3.6px 20%, 7.2px 20%)';

interface VerticalMaskGeometry {
  maskUrl: string;
  heightPx: number;
  notchYPx: number;
}

// هندسه دقیق هر پنج قالب عمودی بر مبنای ۵۹۵px عرض با بخش پایینی بلندتر و حاشیه متقارن
const VERTICAL_MASK_GEOMETRY: Record<VerticalStoryRatio, VerticalMaskGeometry> = {
  '16-9': { maskUrl: '/assets/masks/stamp_16-9.png', heightPx: 1499, notchYPx: 979 },
  '2-3': { maskUrl: '/assets/masks/stamp_2-3.png', heightPx: 1387, notchYPx: 867 },
  '3-4': { maskUrl: '/assets/masks/stamp_3-4.png', heightPx: 1274, notchYPx: 754 },
  '4-5': { maskUrl: '/assets/masks/stamp_4-5.png', heightPx: 1237, notchYPx: 717 },
  '1-1': { maskUrl: '/assets/masks/stamp_1-1.png', heightPx: 1124, notchYPx: 604 },
};

export const StoryCardVertical: React.FC<StoryCardVerticalProps> = React.memo(
  ({
    story,
    isDarkMode = false,
    isBookmarked = false,
    isMyStory = false,
    isMyIssue = false,
    prioritizeImage = false,
    onOpenStory,
  }) => {
    const [imgFailed, setImgFailed] = useState(false);
    const isTextOnly = !story.coverImage;
    const ratioKey: VerticalStoryRatio =
      story.templateRatio === '9-16' ? '16-9' : story.templateRatio;
    const geo = VERTICAL_MASK_GEOMETRY[ratioKey];

    const genreTheme = story.jenseRevayat ? STORY_GENRE_MAP[story.jenseRevayat] : undefined;
    const hasCoNarrators = Boolean(story.ravianDigar && story.ravianDigar.length > 0);
    const hasRecommender = Boolean(story.recommendedById || story.recommendedByName);
    const ribbonColor = isDarkMode ? 'rgba(82, 96, 156, 0.76)' : 'rgba(110, 120, 156, 0.72)';

    // فاصله سفید کاملاً برابر در بالا، پایین، چپ و راست (۳۵px) و قرینگی اطراف خط‌چین میانی (۲۸px)
    const topImgPct = ((35 / geo.heightPx) * 100).toFixed(2) + '%';
    const bottomImgPct = (((geo.heightPx - (geo.notchYPx - 28)) / geo.heightPx) * 100).toFixed(2) + '%';
    const notchTopPct = ((geo.notchYPx / geo.heightPx) * 100).toFixed(2) + '%';
    const bottomBoxTopPct = (((geo.notchYPx + 28) / geo.heightPx) * 100).toFixed(2) + '%';
    const bottomBoxBottomPct = ((35 / geo.heightPx) * 100).toFixed(2) + '%';

    const renderNarratorRow = (showStatusBadges = false) => (
      <div className="w-full flex items-end justify-between gap-1.5 mt-auto" dir="rtl">
        <div className="flex-1 min-w-0 flex items-end gap-1.5">
          {hasCoNarrators ? (
            <div className="relative w-[23px] h-[21px] shrink-0">
              <span
                className="absolute top-0 right-0 w-[14px] h-[14px] bg-white border border-black/20 overflow-hidden flex items-center justify-center"
                title={story.raviName}
              >
                {story.raviAvatar ? (
                  <img
                    src={story.raviAvatar}
                    alt={story.raviName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-2.5 h-2.5 text-[#1f2275]" />
                )}
              </span>
              <span
                className="absolute bottom-0 left-0 w-[14px] h-[14px] bg-[#181c36] border border-white/80 flex items-center justify-center"
                title={story.ravianDigar?.[0]?.nam}
              >
                <User className="w-2.5 h-2.5 text-white" />
              </span>
            </div>
          ) : (
            <span
              className="w-[19px] h-[19px] bg-white border border-black/15 overflow-hidden flex items-center justify-center shrink-0"
              title={story.raviName}
            >
              {story.raviAvatar ? (
                <img
                  src={story.raviAvatar}
                  alt={story.raviName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-3.5 h-3.5 text-[#1f2275]" />
              )}
            </span>
          )}

          <div
            className={`flex-1 min-w-0 flex items-center overflow-visible ${
              hasCoNarrators ? 'h-[21px]' : 'h-[19px]'
            }`}
          >
            <div className="w-full min-w-0 flex flex-col items-start">
              <span
                className={`font-tehran-box text-[11px] sm:text-[12px] leading-[1.08] opacity-75 ${
                  isDarkMode ? 'text-[#b8c4f5]' : 'text-[#394173]'
                }`}
              >
                به روایت:
              </span>
              <span
                className={`w-full text-right font-tehran-box font-bold text-[15px] sm:text-[16.5px] leading-[1.15] -mt-[1px] truncate ${
                  isDarkMode ? 'text-[#d2dcff]' : 'text-[#283174]'
                }`}
              >
                {story.raviName}
              </span>
            </div>
          </div>
        </div>

        {showStatusBadges && (isBookmarked || isMyStory || isMyIssue) && (
          <div className="flex items-center gap-1 shrink-0">
            {isBookmarked && (
              <span
                className="inline-flex items-center justify-center w-4 h-4 bg-[#1f2275]/90 text-amber-300"
                title="نشان‌شده"
              >
                <Bookmark className="w-2.5 h-2.5 fill-amber-300" />
              </span>
            )}
            {(isMyStory || isMyIssue) && (
              <span
                className="inline-flex items-center justify-center w-4 h-4 bg-[#1e5c4a]/90 text-emerald-100"
                title={isMyIssue ? 'مسئله من' : 'روایت من'}
              >
                <CheckCircle2 className="w-2.5 h-2.5" />
              </span>
            )}
          </div>
        )}
      </div>
    );

    const renderRecommenderRibbon = () =>
      hasRecommender ? (
        <div
          className="absolute top-0 left-0 z-20 w-[50px] h-[50px] pointer-events-none"
          title={
            story.recommendedByName
              ? `توصیه شده توسط ${story.recommendedByName}`
              : 'توصیه‌شده'
          }
        >
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: ribbonColor,
              clipPath: 'polygon(23px 0%, 48px 0%, 0% 48px, 0% 23px)',
            }}
          />
          <div className="absolute top-[17.5px] left-[17.5px] -translate-x-1/2 -translate-y-1/2 w-[18px] h-[18px] bg-[#5c9bd1] border border-white/85 overflow-hidden flex items-center justify-center shadow-xs">
            {story.recommendedByAvatar ? (
              <img
                src={story.recommendedByAvatar}
                alt={story.recommendedByName || 'توصیه‌کننده'}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-3 h-3 text-white" />
            )}
          </div>
        </div>
      ) : null;

    if (isTextOnly) {
      return (
        <article
          role="button"
          tabIndex={0}
          onClick={() => onOpenStory(story)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onOpenStory(story);
            }
          }}
          aria-label={`باز کردن روایت ${story.onvanRevayat} به روایت ${story.raviName}`}
          className="relative w-full cursor-pointer select-none group focus:outline-none transition-transform duration-200 active:scale-[0.985]"
          style={{
            filter: isDarkMode
              ? 'drop-shadow(0 5px 12px rgba(0, 0, 0, 0.72))'
              : 'drop-shadow(0 2px 4px rgba(14, 20, 56, 0.40))',
          }}
        >
          {/* کادر تمبری عمودی بدون تصویر */}
          <div
            className="relative w-full overflow-hidden"
            style={{
              aspectRatio: '595 / 620',
              backgroundColor: isDarkMode ? '#27316e' : '#f8f7f2',
              maskImage: "url('/assets/masks/stamp_text.png')",
              WebkitMaskImage: "url('/assets/masks/stamp_text.png')",
              maskSize: '100% 100%',
              WebkitMaskSize: '100% 100%',
              maskRepeat: 'no-repeat',
              WebkitMaskRepeat: 'no-repeat',
              maskPosition: 'center',
              WebkitMaskPosition: 'center',
            }}
          >
            <div
              className={`absolute flex flex-col justify-between pt-[9px] pb-[10px] px-[10px] transition-colors ${
                isDarkMode ? 'bg-[#192152]' : 'bg-[#dfe0e8]'
              }`}
              style={{
                left: '5.88%',
                right: '5.88%',
                top: '5.65%',
                bottom: '5.65%',
                clipPath: CLIP_NOTCH_5,
              }}
              dir="rtl"
            >
              <div className="min-w-0 flex flex-col items-start">
                {/* کتیبه کمرنگ جنس روایت بالای عنوان با فاصله مناسب */}
                {genreTheme && (
                  <div
                    className="mb-[7px] h-[20px] px-2.5 inline-flex items-center justify-center pointer-events-none shrink-0"
                    style={{
                      backgroundColor: isDarkMode
                        ? genreTheme.inactiveBgDark
                        : genreTheme.inactiveBg,
                      clipPath: CLIP_GENRE_KATIBEH_SM,
                    }}
                  >
                    <span
                      className="font-tehran-box font-bold text-[12px] sm:text-[13px] leading-none whitespace-nowrap translate-y-[0.5px]"
                      style={{
                        color: isDarkMode
                          ? genreTheme.inactiveTextDark
                          : genreTheme.inactiveText,
                      }}
                    >
                      {genreTheme.label}
                    </span>
                  </div>
                )}

                <h3
                  className={`w-full text-right font-tehran-box font-bold text-[21px] sm:text-[24px] leading-[1.1] pb-[2px] line-clamp-2 ${
                    isDarkMode ? 'text-[#f6f8ff]' : 'text-[#1c1c1c]'
                  }`}
                >
                  {story.onvanRevayat}
                </h3>

                <p
                  className={`w-full text-right font-tehran-box text-[14.5px] sm:text-[16.5px] leading-[1.12] mt-[2px] line-clamp-2 ${
                    isDarkMode ? 'text-[#a8b6eb]' : 'text-[#525873]'
                  }`}
                >
                  {story.zirOnvanRevayat}
                </p>
              </div>

              {renderNarratorRow(true)}
            </div>
          </div>

          {renderRecommenderRibbon()}
        </article>
      );
    }

    return (
      <article
        role="button"
        tabIndex={0}
        onClick={() => onOpenStory(story)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenStory(story);
          }
        }}
        aria-label={`باز کردن روایت ${story.onvanRevayat} به روایت ${story.raviName}`}
        className="relative w-full cursor-pointer select-none group focus:outline-none transition-transform duration-200 active:scale-[0.985]"
        style={{
          filter: isDarkMode
            ? 'drop-shadow(0 5px 12px rgba(0, 0, 0, 0.72))'
            : 'drop-shadow(0 2px 4px rgba(14, 20, 56, 0.40))',
        }}
      >
        {/* کادر تمبری عمودی برش‌خورده کاملاً هم‌تراز با لبه ستون */}
        <div
          className="relative w-full overflow-hidden"
          style={{
            aspectRatio: `595 / ${geo.heightPx}`,
            backgroundColor: isDarkMode ? '#27316e' : '#f8f7f2',
            maskImage: `url('${geo.maskUrl}')`,
            WebkitMaskImage: `url('${geo.maskUrl}')`,
            maskSize: '100% 100%',
            WebkitMaskSize: '100% 100%',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          {/* کتیبه اول (بالا): تصویر دقیقاً در مرکز بخش بالایی با فاصله مساوی از کناره‌ها */}
          <div
            className={`absolute overflow-hidden ${
              isDarkMode ? 'bg-[#161d47]' : 'bg-[#dfe0e8]'
            }`}
            style={{
              left: '5.88%',
              right: '5.88%',
              top: topImgPct,
              bottom: bottomImgPct,
              clipPath: CLIP_NOTCH_5,
            }}
          >
            {!imgFailed && story.coverImage ? (
              <img
                src={story.coverImage}
                alt={story.onvanRevayat}
                referrerPolicy="no-referrer"
                loading={prioritizeImage ? 'eager' : 'lazy'}
                fetchPriority={prioritizeImage ? 'high' : 'auto'}
                decoding="async"
                draggable={false}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-2 text-center">
                <ImageOff
                  className={`w-5 h-5 ${isDarkMode ? 'text-[#7384db]' : 'text-[#4e5694]'}`}
                />
                <span
                  className={`font-tehran text-[15px] font-bold ${
                    isDarkMode ? 'text-[#c2ccff]' : 'text-[#283174]'
                  }`}
                >
                  {story.onvanRevayat}
                </span>
              </div>
            )}

            {/* برچسب کتیبه‌ای نیمه‌شفاف جنس روایت در گوشه بالا-راست تصویر */}
            {genreTheme && (
              <div
                className="absolute top-1.5 right-1.5 z-10 h-[20px] px-2 flex items-center justify-center pointer-events-none"
                style={{
                  backgroundColor: isDarkMode
                    ? genreTheme.badgeOverlayBgDark
                    : genreTheme.badgeOverlayBg,
                  clipPath: CLIP_GENRE_KATIBEH_SM,
                  backdropFilter: 'blur(2px)',
                  WebkitBackdropFilter: 'blur(2px)',
                }}
                dir="rtl"
              >
                <span className="font-tehran-box font-bold text-[12.5px] sm:text-[13.5px] leading-none text-white whitespace-nowrap translate-y-[0.5px]">
                  {genreTheme.label}
                </span>
              </div>
            )}

            {/* نشانگرهای وضعیت در گوشه پایین-چپ تصویر */}
            {(isBookmarked || isMyStory || isMyIssue) && (
              <div className="absolute bottom-1.5 left-1.5 z-10 flex items-center gap-1">
                {isBookmarked && (
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 bg-[#1f2275]/90 text-amber-300"
                    title="نشان‌شده"
                  >
                    <Bookmark className="w-2.5 h-2.5 fill-amber-300" />
                  </span>
                )}
                {(isMyStory || isMyIssue) && (
                  <span
                    className="inline-flex items-center justify-center w-4 h-4 bg-[#1e5c4a]/90 text-emerald-100"
                    title={isMyIssue ? 'مسئله من' : 'روایت من'}
                  >
                    <CheckCircle2 className="w-2.5 h-2.5" />
                  </span>
                )}
              </div>
            )}
          </div>

          {/* خط‌چین افقی متصل‌کننده دو نیم‌دایره پرفراژ میانی */}
          <div
            className={`absolute pointer-events-none -translate-y-1/2 border-t-[1.3px] border-dashed ${
              isDarkMode ? 'border-[#8fa0f5]/70' : 'border-[#8f94ab]'
            }`}
            style={{
              top: notchTopPct,
              left: '5.2%',
              right: '5.2%',
            }}
            aria-hidden="true"
          />

          {/* کتیبه دوم (پایین): فاصله سفید متقارن با کناره‌ها + فونت‌های درشت و خوانا + فاصله ۲ مربع شاخص برای بخش راوی */}
          <div
            className={`absolute flex flex-col justify-between pt-[7px] pb-[10px] px-[10px] transition-colors ${
              isDarkMode ? 'bg-[#192152]' : 'bg-[#dfe0e8]'
            }`}
            style={{
              left: '5.88%',
              right: '5.88%',
              top: bottomBoxTopPct,
              bottom: bottomBoxBottomPct,
              clipPath: CLIP_NOTCH_5,
            }}
            dir="rtl"
          >
            {/* بخش بالایی کتیبه پایین: عنوان و زیرعنوان درشت و خوانا با فاصله نزدیک */}
            <div className="min-w-0">
              <h3
                className={`w-full text-right font-tehran-box font-bold text-[21px] sm:text-[24px] leading-[1.1] pb-[2px] line-clamp-2 ${
                  isDarkMode ? 'text-[#f6f8ff]' : 'text-[#1c1c1c]'
                }`}
              >
                {story.onvanRevayat}
              </h3>

              <p
                className={`w-full text-right font-tehran-box text-[14.5px] sm:text-[16.5px] leading-[1.12] mt-[1px] line-clamp-2 ${
                  isDarkMode ? 'text-[#a8b6eb]' : 'text-[#525873]'
                }`}
              >
                {story.zirOnvanRevayat}
              </p>
            </div>

            {/* ردیف پایین: مربع پروفایل راوی (۱۹px) در فاصله ۲ مربع شاخص + متن هم‌تراز با میانه مربع */}
            {renderNarratorRow(false)}
          </div>
        </div>

        {/* روبان مورب طوسی نیمه‌شفاف بیرون از ماسک تمبری تا لبه‌های بالایی و چپ آن کاملاً صاف و منطبق بر کناره‌های کادر باشد */}
        {renderRecommenderRibbon()}
      </article>
    );
  }
);
