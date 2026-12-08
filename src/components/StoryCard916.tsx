import React, { useState } from 'react';
import { Bookmark, CheckCircle2, ImageOff, User } from 'lucide-react';
import { Revayat } from '../types';
import { STORY_GENRE_MAP } from '../utils/arsehTheme';

interface StoryCard916Props {
  story: Revayat;
  isDarkMode?: boolean;
  isUnread?: boolean;
  isBookmarked?: boolean;
  isMyStory?: boolean;
  isMyIssue?: boolean;
  prioritizeImage?: boolean;
  onOpenStory: (story: Revayat) => void;
}

// برش مستطیل با چهار گوشه فرورفته به اندازه یک مربع (مطابق سه کتیبه اصلی رفرنس)
const buildNotchedCornerClipPath = (sqPx: number): string =>
  `polygon(${sqPx}px 0%, calc(100% - ${sqPx}px) 0%, calc(100% - ${sqPx}px) ${sqPx}px, 100% ${sqPx}px, 100% calc(100% - ${sqPx}px), calc(100% - ${sqPx}px) calc(100% - ${sqPx}px), calc(100% - ${sqPx}px) 100%, ${sqPx}px 100%, ${sqPx}px calc(100% - ${sqPx}px), 0% calc(100% - ${sqPx}px), 0% ${sqPx}px, ${sqPx}px ${sqPx}px)`;

// اندازه یکسان مربع خالی چهار گوشه تمام کادرهای درونی در همه نسبت‌ها (۱ واحد = ۵px)
const CLIP_NOTCH_5 = buildNotchedCornerClipPath(5);

// برچسب کتیبه‌ای نیمه‌شفاف گوشه بالا-راست تصویر روایت (۲۰٪ ارتفاع ۲۰px = ۴px)
const CLIP_GENRE_KATIBEH_SM =
  'polygon(8px 0%, calc(100% - 8px) 0%, calc(100% - 8px) 20%, calc(100% - 4px) 20%, calc(100% - 4px) 40%, 100% 40%, 100% 60%, calc(100% - 4px) 60%, calc(100% - 4px) 80%, calc(100% - 8px) 80%, calc(100% - 8px) 100%, 8px 100%, 8px 80%, 4px 80%, 4px 60%, 0% 60%, 0% 40%, 4px 40%, 4px 20%, 8px 20%)';

export const StoryCard916: React.FC<StoryCard916Props> = React.memo(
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
    const genreTheme = story.jenseRevayat ? STORY_GENRE_MAP[story.jenseRevayat] : undefined;
    const hasCoNarrators = Boolean(story.ravianDigar && story.ravianDigar.length > 0);
    const hasRecommender = Boolean(story.recommendedById || story.recommendedByName);
    const ribbonColor = isDarkMode ? 'rgba(82, 96, 156, 0.76)' : 'rgba(110, 120, 156, 0.72)';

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
        className="relative w-full cursor-pointer select-none group focus:outline-none transition-transform duration-200 active:scale-[0.988]"
        style={{
          filter: isDarkMode
            ? 'drop-shadow(0 5px 12px rgba(0, 0, 0, 0.72))'
            : 'drop-shadow(0 2px 4px rgba(14, 20, 56, 0.40))',
        }}
      >
        {/* کادر تمبری ۹-۱۶ با دندانه‌های دایره‌ای دقیق و فاصله متناسب کادر پایینی از دایره میانی */}
        <div
          className="relative w-full overflow-hidden"
          style={{
            aspectRatio: '934 / 676',
            backgroundColor: isDarkMode ? '#27316e' : '#f8f7f2',
            maskImage: "url('/assets/masks/stamp_9-16.png')",
            WebkitMaskImage: "url('/assets/masks/stamp_9-16.png')",
            maskSize: '100% 100%',
            WebkitMaskSize: '100% 100%',
            maskRepeat: 'no-repeat',
            WebkitMaskRepeat: 'no-repeat',
            maskPosition: 'center',
            WebkitMaskPosition: 'center',
          }}
        >
          {/* خط‌چین عمودی متصل‌کننده دندانه نیم‌دایره بالا به دایره وسط کادر */}
          <div
            className={`absolute pointer-events-none -translate-x-1/2 border-l-[1.3px] border-dashed ${
              isDarkMode ? 'border-[#8fa0f5]/70' : 'border-[#8f94ab]'
            }`}
            style={{
              left: '23.88%',
              top: '2.96%',
              bottom: '38.17%',
            }}
            aria-hidden="true"
          />

          {/* کتیبه اول (سمت چپ بالایی): زیرعنوان هم‌اندازه با کارت‌های عمودی */}
          <div
            className={`absolute flex items-center justify-center p-[6px] overflow-hidden transition-colors ${
              isDarkMode ? 'bg-[#192152]' : 'bg-[#dfe0e8]'
            }`}
            style={{
              left: '2.78%',
              width: '19.65%',
              top: '4.04%',
              bottom: '41.0%',
              clipPath: CLIP_NOTCH_5,
            }}
          >
            <p
              dir="rtl"
              className={`font-tehran-box text-center text-[14.5px] sm:text-[16.5px] leading-[1.12] line-clamp-7 ${
                isDarkMode ? 'text-[#a8b6eb]' : 'text-[#525873]'
              }`}
            >
              {story.zirOnvanRevayat}
            </p>
          </div>

          {/* کتیبه دوم (سمت راست بالایی): تصویر روایت کاملاً هم‌تراز وسط بخش خود با حاشیه برابر */}
          <div
            className={`absolute overflow-hidden ${
              isDarkMode ? 'bg-[#161d47]' : 'bg-[#dfe0e8]'
            }`}
            style={{
              left: '25.32%',
              right: '2.95%',
              top: '4.04%',
              bottom: '41.0%',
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
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.025]"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 px-3 text-center">
                <ImageOff
                  className={`w-6 h-6 ${isDarkMode ? 'text-[#7384db]' : 'text-[#4e5694]'}`}
                />
                <span
                  className={`font-tehran text-[15.5px] font-bold ${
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
                className="absolute top-1.5 right-1.5 z-10 h-[22px] px-2.5 flex items-center justify-center pointer-events-none"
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
                <span className="font-tehran-box font-bold text-[13px] sm:text-[14px] leading-none text-white whitespace-nowrap translate-y-[0.5px]">
                  {genreTheme.label}
                </span>
              </div>
            )}

            {/* نشانگرهای وضعیت در گوشه پایین-چپ تصویر */}
            {(isBookmarked || isMyStory || isMyIssue) && (
              <div className="absolute bottom-1.5 left-1.5 z-10 flex items-center gap-1">
                {isBookmarked && (
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 bg-[#1f2275]/90 text-amber-300"
                    title="نشان‌شده"
                  >
                    <Bookmark className="w-3 h-3 fill-amber-300" />
                  </span>
                )}
                {(isMyStory || isMyIssue) && (
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 bg-[#1e5c4a]/90 text-emerald-100"
                    title={isMyIssue ? 'مسئله من' : 'روایت من'}
                  >
                    <CheckCircle2 className="w-3 h-3" />
                  </span>
                )}
              </div>
            )}
          </div>

          {/* کتیبه سوم (بخش پایینی): فاصله متعادل عنوان تا راوی + فاصله متوازن از دایره بزرگ میانی */}
          <div
            className={`absolute flex flex-col justify-between pt-[6.5px] pb-[10px] px-[10px] transition-colors ${
              isDarkMode ? 'bg-[#192152]' : 'bg-[#dfe0e8]'
            }`}
            style={{
              left: '2.78%',
              right: '2.95%',
              top: '67.16%',
              bottom: '4.0%',
              clipPath: CLIP_NOTCH_5,
            }}
            dir="rtl"
          >
            {/* ردیف بالا: عنوان روایت درشت و بدون برش پایینی حروف */}
            <h3
              className={`w-full text-right font-tehran-box font-bold text-[22.5px] sm:text-[26px] leading-[1.14] truncate ${
                isDarkMode ? 'text-[#f6f8ff]' : 'text-[#1c1c1c]'
              }`}
            >
              {story.onvanRevayat}
            </h3>

            {/* ردیف پایین: مربع پروفایل راوی (۲۰px) در فاصله ۲ مربع شاخص + متن هم‌تراز با میانه مربع */}
            <div className="w-full flex items-end gap-1.5 mt-auto" dir="rtl">
              {hasCoNarrators ? (
                <div className="relative w-[24px] h-[22px] shrink-0">
                  <span
                    className="absolute top-0 right-0 w-[14.5px] h-[14.5px] bg-white border border-black/20 overflow-hidden flex items-center justify-center"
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
                    className="absolute bottom-0 left-0 w-[14.5px] h-[14.5px] bg-[#181c36] border border-white/80 flex items-center justify-center"
                    title={story.ravianDigar?.[0]?.nam}
                  >
                    <User className="w-2.5 h-2.5 text-white" />
                  </span>
                </div>
              ) : (
                <span
                  className="w-[20px] h-[20px] bg-white border border-black/15 overflow-hidden flex items-center justify-center shrink-0"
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
                  hasCoNarrators ? 'h-[22px]' : 'h-[20px]'
                }`}
              >
                <div className="w-full min-w-0 flex flex-col items-start">
                  <span
                    className={`font-tehran-box text-[12px] sm:text-[13px] leading-[1.08] opacity-75 ${
                      isDarkMode ? 'text-[#b8c4f5]' : 'text-[#394173]'
                    }`}
                  >
                    به روایت:
                  </span>
                  <span
                    className={`w-full text-right font-tehran-box font-bold text-[16.5px] sm:text-[18.5px] leading-[1.16] -mt-[1px] truncate ${
                      isDarkMode ? 'text-[#d2dcff]' : 'text-[#283174]'
                    }`}
                  >
                    {story.raviName}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* روبان مورب طوسی نیمه‌شفاف بیرون از ماسک تمبری تا لبه‌های بالایی و چپ آن کاملاً صاف و منطبق بر کناره‌های کادر باشد */}
        {hasRecommender && (
          <div
            className="absolute top-0 left-0 z-20 w-[54px] h-[54px] pointer-events-none"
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
                clipPath: 'polygon(25px 0%, 52px 0%, 0% 52px, 0% 25px)',
              }}
            />
            <div className="absolute top-[19px] left-[19px] -translate-x-1/2 -translate-y-1/2 w-[19px] h-[19px] bg-[#5c9bd1] border border-white/85 overflow-hidden flex items-center justify-center shadow-xs">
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
        )}
      </article>
    );
  }
);
