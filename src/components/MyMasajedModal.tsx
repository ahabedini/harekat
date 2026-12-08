// پنجره مدیریت و افزودن «مسجدهای من» منطبق با جدول KarbarMasajed و طراحی زیلو
import React, { useState } from 'react';
import { Plus, Trash2, X, Building2 } from 'lucide-react';
import { KarbarMasjedItem } from '../types';
import {
  CarpetCornerBracket,
  COLOR_DEEP,
  COLOR_DEEP_DARK,
} from './PersianHeader';

interface MyMasajedModalProps {
  isOpen: boolean;
  isDarkMode?: boolean;
  myMasajed: KarbarMasjedItem[];
  defaultShahr?: string;
  defaultOstan?: string;
  onAddMasjed: (item: Omit<KarbarMasjedItem, 'id'>) => void;
  onRemoveMasjed: (id: string) => void;
  onClose: () => void;
}

const SUGGESTED_MASAJED: { namMasjed: string; bakhsh: string }[] = [
  { namMasjed: 'مسجد جامع امیرالمؤمنین (ع)', bakhsh: 'بخش مرکزی' },
  { namMasjed: 'مسجد امام حسین (ع) محله مهدیه', bakhsh: 'منطقه ۴' },
  { namMasjed: 'مسجد الرضا (ع)', bakhsh: 'ناحیه شمال' },
  { namMasjed: 'مسجد باقرالعلوم (ع)', bakhsh: 'بخش دانشگاه' },
];

export const MyMasajedModal: React.FC<MyMasajedModalProps> = ({
  isOpen,
  isDarkMode = false,
  myMasajed,
  defaultShahr = 'تهران',
  defaultOstan = 'تهران',
  onAddMasjed,
  onRemoveMasjed,
  onClose,
}) => {
  const [masjedName, setMasjedName] = useState('');
  const [masjedBakhsh, setMasjedBakhsh] = useState(defaultShahr);

  if (!isOpen) return null;

  const currentDeepColor = isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = masjedName.trim();
    if (!trimmed) return;
    const normalizedName = trimmed.startsWith('مسجد') ? trimmed : `مسجد ${trimmed}`;
    onAddMasjed({
      namMasjed: normalizedName,
      bakhsh: masjedBakhsh.trim() || defaultShahr,
      ostan: defaultOstan,
      sehatSanji: 'approved',
    });
    setMasjedName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0b0e24]/55 flex items-center justify-center p-3 sm:p-4"
      dir="rtl"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`relative w-full max-w-[385px] p-[2px] font-rooznameh overflow-hidden animate-fade-in ${
          isDarkMode ? 'bg-[#111738] text-white' : 'bg-white text-[#1f2275]'
        }`}
        style={{
          boxShadow: `inset 0 0 0 2px ${currentDeepColor}, 0 24px 48px -12px rgba(11, 14, 36, ${
            isDarkMode ? '0.68' : '0.32'
          })`,
        }}
      >
        <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.88)" size={10} />
        <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.88)" size={10} />
        <CarpetCornerBracket position="br" color={currentDeepColor} size={10} />
        <CarpetCornerBracket position="bl" color={currentDeepColor} size={10} />

        {/* هدر پنجره */}
        <div
          className="px-3.5 py-2.5 text-white flex items-center justify-between gap-2"
          style={{ backgroundColor: isDarkMode ? '#3344a6' : '#1f2275' }}
        >
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 shrink-0 text-amber-300" />
            <span className="text-[17px] sm:text-[18px] font-bold leading-none translate-y-[1px]">
              مسجدهای من
            </span>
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

        <div className="p-3.5 space-y-3 text-right max-h-[75vh] overflow-y-auto no-scrollbar">
          <p
            className={`text-[13.5px] leading-relaxed ${
              isDarkMode ? 'text-[#cad4ff]' : 'text-[#444c7a]'
            }`}
          >
            مسجدهایی که در شبکه مساجد به آن‌ها متصل هستید را مدیریت کنید تا روایت‌های مسجد و سلسله‌مراتب آن در بخش روایت‌ها برای شما نمایش داده شود.
          </p>

          {/* فرم افزودن مسجد جدید */}
          <form onSubmit={handleSubmit} className="space-y-2">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={masjedName}
                onChange={(e) => setMasjedName(e.target.value)}
                placeholder="نام مسجد (مثلاً مسجد امام حسین (ع)...)"
                className={`flex-1 min-w-0 px-2.5 py-2 text-[14px] border focus:outline-none ${
                  isDarkMode
                    ? 'bg-[#0b0e24] border-[#3d4fa8] text-white placeholder:text-white/45'
                    : 'bg-[#f6f8fe] border-[#bfc8ee] text-[#1f2275] placeholder:text-[#7880ab]'
                }`}
              />
              <button
                type="submit"
                className="px-3 py-2 text-[14px] font-bold text-white flex items-center gap-1 shrink-0 cursor-pointer transition-opacity hover:opacity-90"
                style={{ backgroundColor: isDarkMode ? '#3344a6' : '#1f2275' }}
              >
                <Plus className="w-4 h-4" />
                <span>افزودن</span>
              </button>
            </div>
            <input
              type="text"
              value={masjedBakhsh}
              onChange={(e) => setMasjedBakhsh(e.target.value)}
              placeholder="محله، بخش یا شهر (اختیاری)"
              className={`w-full px-2.5 py-1.5 text-[13px] border focus:outline-none ${
                isDarkMode
                  ? 'bg-[#0b0e24] border-[#2c3a7d] text-white/90 placeholder:text-white/40'
                  : 'bg-[#fafbfe] border-[#d3daf2] text-[#1f2275] placeholder:text-[#868db3]'
              }`}
            />
          </form>

          {/* لیست مسجدهای ثبت‌شده کاربر */}
          <div className="space-y-1.5">
            <div className="text-[13.5px] font-bold">
              مسجدهای ثبت‌شده شما:
            </div>
            {myMasajed.length === 0 ? (
              <p
                className={`text-[13px] py-2 ${
                  isDarkMode ? 'text-[#9aaae6]' : 'text-[#5b628c]'
                }`}
              >
                هنوز مسجدی به فهرست مسجدهای شما اضافه نشده است.
              </p>
            ) : (
              <div className="space-y-1.5">
                {myMasajed.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 px-2.5 py-2 border ${
                      isDarkMode
                        ? 'bg-[#182052] border-[#394ba8] text-white'
                        : 'bg-[#f4f6fd] border-[#c8d1f2] text-[#1f2275]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <img
                        src="/assets/aistudio/609815605835178985_392364e5.jpg"
                        alt={item.namMasjed}
                        className="w-6 h-6 object-cover border border-black/15 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="text-[14px] font-bold truncate">
                          {item.namMasjed}
                        </div>
                        {item.bakhsh && (
                          <div
                            className={`text-[11.5px] ${
                              isDarkMode ? 'text-[#aebeff]' : 'text-[#545c91]'
                            }`}
                          >
                            {item.bakhsh}
                          </div>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMasjed(item.id)}
                      className={`p-1.5 cursor-pointer shrink-0 transition-colors ${
                        isDarkMode
                          ? 'text-rose-300 hover:bg-rose-500/20'
                          : 'text-rose-700 hover:bg-rose-100'
                      }`}
                      title="حذف از مسجدهای من"
                      aria-label={`حذف ${item.namMasjed}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* پیشنهادهای آماده شبکه مساجد برای افزودن سریع */}
          <div className="space-y-1.5 pt-1">
            <div
              className={`text-[12.5px] font-bold ${
                isDarkMode ? 'text-[#aab8f5]' : 'text-[#4e558a]'
              }`}
            >
              افزودن سریع از شبکه مساجد:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_MASAJED.filter(
                (s) => !myMasajed.some((m) => m.namMasjed === s.namMasjed)
              ).map((s) => (
                <button
                  key={s.namMasjed}
                  type="button"
                  onClick={() =>
                    onAddMasjed({
                      namMasjed: s.namMasjed,
                      bakhsh: s.bakhsh,
                      ostan: defaultOstan,
                      sehatSanji: 'approved',
                    })
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 text-[12.5px] font-bold border cursor-pointer transition-colors ${
                    isDarkMode
                      ? 'bg-[#141b42] border-[#3344a6] text-[#d6e0ff] hover:bg-[#1e2963]'
                      : 'bg-white border-[#c8d1f2] text-[#1f2275] hover:bg-[#edf0fb]'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span>{s.namMasjed}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyMasajedModal;
