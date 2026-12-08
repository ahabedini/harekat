import React, { useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import {
  Arseh,
  JenseRevayatType,
  Revayat,
  StoryCategory,
  StoryTemplateRatio,
} from '../types';
import { ARSEH_CONFIG } from '../data/initialData';
import { JENSE_REVAYAT_LABELS } from '../data/storiesData';
import { CarpetCornerBracket, COLOR_DEEP, COLOR_DEEP_DARK } from './PersianHeader';
import { ZilouStoryTitleIcon } from './PersianIcons';

interface CreateStoryModalProps {
  isOpen: boolean;
  defaultCategory: StoryCategory;
  defaultArseh: Arseh | 'all';
  isDarkMode?: boolean;
  onClose: () => void;
  onSaveStory: (story: Revayat) => void;
}

const STORY_CATEGORIES: { id: StoryCategory; label: string }[] = [
  { id: 'emam', label: 'روایت امام' },
  { id: 'masajed', label: 'روایت شبکه مساجد' },
  { id: 'asatid', label: 'روایت اساتید' },
  { id: 'khanevadeh', label: 'روایت خانواده' },
  { id: 'baradaran', label: 'روایت برادران' },
  { id: 'followers', label: 'روایت دنبال کنندگان' },
  { id: 'harekat', label: 'روایت حرکت' },
];

const TEMPLATE_RATIOS: { id: StoryTemplateRatio; label: string; hint: string }[] = [
  { id: '9-16', label: '۹ به ۱۶ (افقی کامل)', hint: 'تمام عرض' },
  { id: '16-9', label: '۱۶ به ۹ (عمودی بلند)', hint: 'ستونی' },
  { id: '2-3', label: '۲ به ۳ (عمودی)', hint: 'ستونی' },
  { id: '3-4', label: '۳ به ۴ (عمودی)', hint: 'ستونی' },
  { id: '4-5', label: '۴ به ۵ (عمودی)', hint: 'ستونی' },
  { id: '1-1', label: '۱ به ۱ (مربعی)', hint: 'ستونی' },
];

const DEFAULT_COVERS_BY_RATIO: Record<StoryTemplateRatio, string> = {
  '9-16': '/assets/aistudio/___________________________6fc79dc4.jpg',
  '16-9': '/assets/aistudio/609815605835178985_392364e5.jpg',
  '2-3': '/assets/aistudio/download__23__bbe75aa3.jpg',
  '3-4': '/assets/aistudio/1094726622062457881_eea2614b.jpg',
  '4-5': '/assets/aistudio/_______________2026____________________Poster_design___Design_trend_2026_e4b15d2d.jpg',
  '1-1': '/assets/aistudio/__1c5976af.jpg',
};

export const CreateStoryModal: React.FC<CreateStoryModalProps> = ({
  isOpen,
  defaultCategory,
  defaultArseh,
  isDarkMode = false,
  onClose,
  onSaveStory,
}) => {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [raviName, setRaviName] = useState('راوی حرکت');
  const [category, setCategory] = useState<StoryCategory>(defaultCategory);
  const [arseh, setArseh] = useState<Arseh>(
    defaultArseh === 'all' ? Arseh.KariTashkilati : defaultArseh
  );
  const [jense, setJense] = useState<JenseRevayatType>('ghese');
  const [ratio, setRatio] = useState<StoryTemplateRatio>('16-9');
  const [bodyText, setBodyText] = useState('');
  const [customCoverUrl, setCustomCoverUrl] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const deepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomCoverUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanSub = subtitle.trim();
    if (!cleanTitle) {
      setErrorMsg('لطفاً عنوان روایت را وارد کنید.');
      return;
    }

    const cover = customCoverUrl || DEFAULT_COVERS_BY_RATIO[ratio];
    const cleanText =
      bodyText.trim() ||
      cleanSub ||
      `روایت «${cleanTitle}» ثبت‌شده در سامانه حرکت.`;
    const wordCount = cleanText.split(/\s+/).filter(Boolean).length;

    const newStory: Revayat = {
      shenaseRevayat: `rev-user-${Date.now()}`,
      category,
      templateRatio: ratio,
      onvanRevayat: cleanTitle,
      zirOnvanRevayat: cleanSub || 'روایت ثبت‌شده در بخش روایت‌ها',
      coverImage: cover,
      shenaseRavi: `ravi-user-${Date.now()}`,
      raviName: raviName.trim() || 'راوی حرکت',
      raviType: 'karbar',
      zamanShenidanRevayat: Math.max(2, Math.ceil(wordCount / 80)),
      tarikhEijad: '۱۴۰۵/۰۹/۲۰',
      saatEijad: '۱۲:۰۰',
      entesharOmomi: true,
      arseh,
      arsehHa: [arseh],
      jenseRevayat: jense,
      mediaBlocks: [
        {
          id: `user-matn-${Date.now()}`,
          kind: 'matn',
          shomareTartibChinesh: 1,
          onvanMatn: cleanTitle,
          matn: cleanText,
          teedadKalamatMatn: wordCount,
          zamanMotaleeyeMatn: Math.max(1, Math.ceil(wordCount / 110)),
        },
      ],
      barchasbHa: ['روایت_جدید'],
    };

    onSaveStory(newStory);
    setTitle('');
    setSubtitle('');
    setBodyText('');
    setCustomCoverUrl('');
    setErrorMsg('');
    onClose();
  };

  const inputClass = `w-full px-2.5 py-1.5 text-[13.5px] border focus:outline-none ${
    isDarkMode
      ? 'bg-[#0b0e24] border-[#4456b8] text-white placeholder-[#7d8ad1]'
      : 'bg-[#f8f9fd] border-[#1f2275]/25 text-[#1f2275] placeholder-[#7880ad]'
  }`;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0e24]/60 flex items-center justify-center p-3.5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
        className={`relative w-full max-w-[360px] max-h-[88dvh] flex flex-col p-[2px] font-tehran overflow-hidden ${
          isDarkMode
            ? 'bg-[#111738] text-white'
            : 'bg-white text-[#1f2275]'
        }`}
        style={{
          boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
        }}
      >
        <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.85)" size={9} />
        <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.85)" size={9} />
        <CarpetCornerBracket position="br" color={deepColor} size={9} />
        <CarpetCornerBracket position="bl" color={deepColor} size={9} />

        {/* سرصفحه پنجره افزودن روایت */}
        <div
          className="px-3.5 py-2.5 text-white flex items-center justify-between gap-2 shrink-0"
          style={{ backgroundColor: isDarkMode ? '#2f3f9e' : '#1f2275' }}
        >
          <div className="flex items-center gap-2">
            <ZilouStoryTitleIcon className="w-5 h-5" color="#ffffff" />
            <span className="text-[16px] font-bold">افزودن روایت جدید</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 flex items-center justify-center bg-white/15 hover:bg-white/25 text-white cursor-pointer"
            aria-label="بستن"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="p-3.5 space-y-2.5 overflow-y-auto no-scrollbar flex-1 min-h-0"
        >
          {errorMsg && (
            <div className="px-2.5 py-1.5 text-[12.5px] font-bold bg-rose-600/15 border border-rose-500/40 text-rose-500 dark:text-rose-300">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-[12.5px] font-bold mb-1">عنوان روایت *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="مثال: نقش همدلی در احیای مسجد محله"
              className={inputClass}
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-bold mb-1">زیرعنوان کوتاه</label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="مثال: گزارشی از حرکت جوانان محله در پاییز امسال"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[12px] font-bold mb-1">بخش روایت</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as StoryCategory)}
                className={inputClass}
              >
                {STORY_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">قالب و نسبت کادر</label>
              <select
                value={ratio}
                onChange={(e) => setRatio(e.target.value as StoryTemplateRatio)}
                className={inputClass}
              >
                {TEMPLATE_RATIOS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[12px] font-bold mb-1">عرصه</label>
              <select
                value={arseh}
                onChange={(e) => setArseh(Number(e.target.value) as Arseh)}
                className={inputClass}
              >
                {ARSEH_CONFIG.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.titleFa}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] font-bold mb-1">جنس روایت</label>
              <select
                value={jense}
                onChange={(e) => setJense(e.target.value as JenseRevayatType)}
                className={inputClass}
              >
                {(Object.keys(JENSE_REVAYAT_LABELS) as JenseRevayatType[]).map((k) => (
                  <option key={k} value={k}>
                    {JENSE_REVAYAT_LABELS[k].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 items-end">
            <div>
              <label className="block text-[12px] font-bold mb-1">نام راوی</label>
              <input
                type="text"
                value={raviName}
                onChange={(e) => setRaviName(e.target.value)}
                className={inputClass}
              />
            </div>

            <label
              className={`flex items-center justify-center gap-1.5 h-[34px] px-2 border text-[12px] font-bold cursor-pointer ${
                isDarkMode
                  ? 'bg-[#1a2252] border-[#4456b8] text-[#dbe1f6] hover:bg-[#232f70]'
                  : 'bg-[#edf0fb] border-[#1f2275]/30 text-[#1f2275] hover:bg-[#dfe5f8]'
              }`}
            >
              <ImagePlus className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {customCoverUrl ? 'تصویر انتخاب شد' : 'انتخاب تصویر جلد'}
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label className="block text-[12.5px] font-bold mb-1">متن روایت</label>
            <textarea
              rows={3}
              value={bodyText}
              onChange={(e) => setBodyText(e.target.value)}
              placeholder="متن اصلی روایت خود را بنویسید..."
              className={inputClass}
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className={`px-3.5 py-1.5 text-[13.5px] font-bold border cursor-pointer ${
                isDarkMode
                  ? 'border-[#4456b8] text-[#dce3ff] hover:bg-[#1a2252]'
                  : 'border-[#1f2275]/30 text-[#1f2275] hover:bg-[#dbe1f6]/50'
              }`}
            >
              انصراف
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-[13.5px] font-bold text-white cursor-pointer"
              style={{ backgroundColor: isDarkMode ? '#3344a6' : '#1f2275' }}
            >
              ثبت روایت
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateStoryModal;
