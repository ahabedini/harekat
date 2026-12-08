// پنجره نصب آفلاین (PWA)، تولید بارکد QR، مدیریت پشتیبان‌گیری و بازیابی دیتابیس محلی SQLite
import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import {
  Smartphone,
  Download,
  QrCode,
  CheckCircle2,
  Copy,
  Check,
  X,
  Database,
  Upload,
  WifiOff,
  ExternalLink,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExportSqlite: () => Promise<void>;
  onImportSqlite: (file: File) => Promise<void>;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  onClose,
  onExportSqlite,
  onImportSqlite,
}) => {
  const { isInstallable, isInstalled, isIOS, installApp } = usePWAInstall();
  const [activeTab, setActiveTab] = useState<'pwa' | 'apk'>('pwa');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [busyDb, setBusyDb] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  // تولید غیرهمزمان تصویر بارکد QR لینک برنامه با محافظت در برابر Unmount شدن مودال
  useEffect(() => {
    let isMounted = true;
    if (isOpen && currentUrl) {
      QRCode.toDataURL(currentUrl, {
        width: 240,
        margin: 2,
        color: {
          dark: '#1c2237',
          light: '#ffffff',
        },
      })
        .then((url) => {
          if (isMounted) setQrDataUrl(url);
        })
        .catch((err) => console.error('Failed to generate QR', err));
    }
    return () => {
      isMounted = false;
    };
  }, [isOpen, currentUrl]);

  // پاک‌سازی تایمر نشانگر کپی هنگام بسته شدن کامپوننت
  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  if (!isOpen) return null;

  // کپی ایمن لینک برنامه با پشتیبانی از مرورگرهایی که مجوز Clipboard API ندارند
  const handleCopy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentUrl);
      } else {
        throw new Error('Clipboard unavailable');
      }
    } catch {
      const tempInput = document.createElement('input');
      tempInput.value = currentUrl;
      tempInput.setAttribute('readonly', '');
      tempInput.style.position = 'fixed';
      tempInput.style.opacity = '0';
      document.body.appendChild(tempInput);
      tempInput.select();
      document.execCommand('copy');
      document.body.removeChild(tempInput);
    }

    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 2000);
  };

  const handleNativeInstall = async () => {
    const outcome = await installApp();
    if (outcome === 'accepted') {
      onClose();
    }
  };

  const handleExportClick = async () => {
    setBusyDb(true);
    try {
      await onExportSqlite();
    } finally {
      setBusyDb(false);
    }
  };

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusyDb(true);
    try {
      await onImportSqlite(file);
    } finally {
      setBusyDb(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="relative w-full max-w-lg bg-[#fbf9f4] rounded-2xl shadow-2xl border-2 border-[#2b3595]/30 overflow-hidden flex flex-col max-h-[90vh]"
        dir="rtl"
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#222b82] to-[#343e9e] text-white p-4 flex items-center justify-between shadow-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 p-1 flex items-center justify-center border border-white/20">
              <img src="/logo.png" alt="حرکت" className="w-full h-full object-contain" />
            </div>
            <div>
              <h2 className="font-bold text-lg leading-tight font-vazir">نصب آفلاین و دیتابیس «حرکت»</h2>
              <p className="text-xs text-blue-200 font-light">اجرای تمام‌صفحه و آفلاین با دیتابیس SQLite روی دستگاه</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tab selection */}
        <div className="flex border-b border-[#2b3595]/15 bg-[#eae6dc]">
          <button
            onClick={() => setActiveTab('pwa')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'pwa'
                ? 'bg-[#fbf9f4] text-[#222b82] border-b-2 border-[#222b82]'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Smartphone size={18} />
            نصب آفلاین + SQLite
          </button>
          <button
            onClick={() => setActiveTab('apk')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTab === 'apk'
                ? 'bg-[#fbf9f4] text-[#222b82] border-b-2 border-[#222b82]'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            <Download size={18} />
            تبدیل به فایل APK اندروید
          </button>
        </div>

        {/* Body content */}
        <div className="p-5 overflow-y-auto space-y-4 text-[#1c2237]">
          {activeTab === 'pwa' ? (
            <>
              {/* Status banner */}
              {isInstalled ? (
                <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-300 text-emerald-800 p-3.5 rounded-xl text-sm">
                  <CheckCircle2 size={24} className="text-emerald-600 shrink-0" />
                  <div>
                    <span className="font-bold">برنامه هم‌اکنون به‌صورت آفلاین روی دستگاه نصب است!</span>
                    <p className="text-xs text-emerald-700 mt-0.5">تمامی فایل‌ها، فونت‌ها و دیتابیس SQLite روی حافظه دستگاه شما کش شده‌اند.</p>
                  </div>
                </div>
              ) : isInstallable ? (
                <div className="bg-gradient-to-l from-indigo-50 to-blue-50 border border-indigo-200 p-4 rounded-xl flex items-center justify-between gap-4">
                  <div>
                    <span className="font-bold text-[#222b82] text-sm block">نصب با یک کلیک (کاملاً آفلاین)</span>
                    <span className="text-xs text-stone-600">پس از نصب، بدون نیاز به اینترنت اجرا می‌شود</span>
                  </div>
                  <button
                    onClick={handleNativeInstall}
                    className="shrink-0 px-4 py-2 bg-[#222b82] hover:bg-[#1a2168] text-white font-bold rounded-xl text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <Download size={16} />
                    نصب برنامه
                  </button>
                </div>
              ) : null}

              {/* Local SQLite Database Card */}
              <div className="bg-white border border-[#2b3595]/25 rounded-xl p-4 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-sm text-[#222b82] flex items-center gap-2">
                    <Database size={18} />
                    دیتابیس محلی SQLite روی دستگاه شما
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    <WifiOff size={12} />
                    ذخیره آفلاین فعال
                  </span>
                </div>
                <p className="text-xs text-stone-600 leading-relaxed">
                  همه کارها، برنامه‌ها و اعمال شما مستقیماً در موتور <strong>SQLite محلی</strong> (ذخیره‌شده در حافظه دائمی دستگاه) نگهداری می‌شوند و می‌توانید هر زمان فایل <code className="bg-stone-100 px-1 rounded font-mono">.db</code> آن را دانلود یا بازیابی کنید.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={busyDb}
                    onClick={handleExportClick}
                    className="flex-1 min-w-[160px] py-2 px-3 bg-[#222b82] hover:bg-[#1a2168] disabled:opacity-60 text-white rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Download size={15} />
                    <span>دانلود فایل دیتابیس (.db)</span>
                  </button>
                  <button
                    type="button"
                    disabled={busyDb}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex-1 min-w-[140px] py-2 px-3 bg-stone-100 hover:bg-stone-200 disabled:opacity-60 text-[#1c2237] border border-stone-300 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Upload size={15} />
                    <span>بازیابی از فایل .db</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".db,.sqlite,.sqlite3"
                    onChange={handleImportChange}
                    className="hidden"
                  />
                </div>
              </div>

              {/* QR Code & Link Section */}
              <div className="bg-white border border-[#2b3595]/20 rounded-xl p-4 shadow-xs">
                <h3 className="font-bold text-sm text-[#222b82] flex items-center gap-2 mb-3">
                  <QrCode size={18} />
                  باز کردن و نصب روی گوشی موبایل
                </h3>
                <div className="flex flex-col sm:flex-row items-center gap-4">
                  {qrDataUrl ? (
                    <div className="p-2 bg-white rounded-lg border border-stone-200 shadow-xs shrink-0">
                      <img src={qrDataUrl} alt="QR Code" className="w-32 h-32" />
                    </div>
                  ) : null}
                  <div className="space-y-2.5 text-xs text-stone-600 flex-1">
                    <p>
                      <strong className="text-stone-800">۱. با اسکن بارکد</strong> یا کپی لینک زیر، صفحه را یک‌بار در مرورگر گوشی باز کنید:
                    </p>
                    <div className="flex items-center gap-2 bg-stone-100 p-2 rounded-lg border border-stone-200">
                      <input
                        type="text"
                        readOnly
                        value={currentUrl}
                        className="bg-transparent text-xs text-stone-700 flex-1 outline-none font-mono"
                      />
                      <button
                        onClick={handleCopy}
                        className="p-1.5 bg-[#222b82] text-white rounded-md hover:bg-[#1a2168] transition-colors shrink-0 flex items-center gap-1 text-[11px] px-2 font-bold cursor-pointer"
                      >
                        {copied ? <Check size={14} /> : <Copy size={14} />}
                        {copied ? 'کپی شد' : 'کپی لینک'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Step by Step Instructions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className={`p-3.5 rounded-xl border ${!isIOS ? 'bg-amber-50/60 border-amber-300' : 'bg-white border-stone-200'}`}>
                  <div className="font-bold text-sm text-[#1c2237] mb-2">گوشی‌های اندروید (Chrome)</div>
                  <ol className="text-xs text-stone-600 space-y-1 list-decimal pr-4">
                    <li>لینک را در مرورگر <strong>Chrome</strong> گوشی باز کنید.</li>
                    <li>منوی <strong>سه نقطه (⋮)</strong> ← <strong>«Install app»</strong> یا <strong>«افزودن به صفحه اصلی»</strong> را بزنید.</li>
                    <li>اگر روی دامنه‌های <code className="font-mono text-[11px]">*.run.app</code> پیام «This app can&apos;t be installed» دیدید، به‌خاطر صفحه بررسی کوکی گوگل کلود پیش از مانیفست است؛ پوشه <code className="font-mono text-[11px]">dist</code> را روی یک هاست استاتیک رایگان مثل <strong>Netlify Drop / Cloudflare Pages / Vercel</strong> بگذارید تا نصب کامل WebAPK فعال شود.</li>
                  </ol>
                </div>

                <div className={`p-3.5 rounded-xl border ${isIOS ? 'bg-amber-50/60 border-amber-300' : 'bg-white border-stone-200'}`}>
                  <div className="font-bold text-sm text-[#1c2237] mb-2">آیفون و آیپد (Safari)</div>
                  <ol className="text-xs text-stone-600 space-y-1 list-decimal pr-4">
                    <li>لینک را در <strong>Safari</strong> باز کنید.</li>
                    <li>دکمه <strong>اشتراک‌گذاری (Share)</strong> را بزنید.</li>
                    <li>گزینه <strong>«Add to Home Screen»</strong> را انتخاب و تأیید کنید.</li>
                  </ol>
                </div>
              </div>
            </>
          ) : (
            /* APK Tab */
            <div className="space-y-4">
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 text-xs text-amber-950 leading-relaxed">
                <strong className="block text-sm font-bold text-[#222b82] mb-1">
                  نکته درباره ساخت فایل نصبی APK اندروید
                </strong>
                در محیط ابری فعلی، ابزارهای بیلد اندروید (Android SDK و Gradle) نصب نیستند؛ بنابراین تولید مستقیم فایل <code className="bg-amber-100 px-1 rounded font-mono">.apk</code> در همین محیط امکان‌پذیر نیست. با این حال، چون کل برنامه اکنون کاملاً آفلاین و مبتنی بر PWA + SQLite محلی است، با دو روش ساده می‌توانید فایل <code className="font-mono">.apk</code> آن را بسازید:
              </div>

              {/* Method 1: PWABuilder */}
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2">
                <span className="inline-block bg-[#222b82] text-white text-[10px] font-bold px-2 py-0.5 rounded">
                  روش ۱ (سریع‌ترین، بدون نصب هیچ برنامه روی کامپیوتر)
                </span>
                <h4 className="font-bold text-sm text-stone-800 flex items-center gap-1.5">
                  تبدیل آنلاین به APK با PWABuilder
                  <ExternalLink size={14} className="text-[#222b82]" />
                </h4>
                <ol className="text-xs text-stone-600 space-y-1.5 list-decimal pr-4 leading-relaxed">
                  <li>ابتدا خروجی <code className="font-mono">npm run build</code> (پوشه <code className="font-mono">dist</code>) را روی یک هاست استاتیک رایگان بدون دروازه کوکی (مثل <strong>app.netlify.com/drop</strong> یا <strong>Cloudflare Pages</strong>) آپلود کنید (لینک‌های <code className="font-mono">*.run.app</code> به‌خاطر دروازه <code className="font-mono">__cookie_check</code> اجازه خواندن مستقیم به سرور PWABuilder نمی‌دهند).</li>
                  <li>لینک عمومی هاست جدید را در سایت <strong>pwabuilder.com</strong> وارد کنید.</li>
                  <li>بخش <strong>Package for stores ← Android</strong> را بزنید تا فایل آماده <code className="font-mono">.apk</code> را تحویل بگیرید و روی گوشی نصب کنید.</li>
                </ol>
              </div>

              {/* Method 2: Capacitor Android */}
              <div className="bg-white border border-stone-200 rounded-xl p-4 space-y-2">
                <span className="inline-block bg-emerald-700 text-white text-[10px] font-bold px-2 py-0.5 rounded">
                  روش ۲ (بیلد محلی روی سیستم با Android Studio)
                </span>
                <h4 className="font-bold text-sm text-stone-800">خروجی Capacitor Android از سورس همین پروژه</h4>
                <div className="bg-stone-900 text-amber-300 p-2.5 rounded-lg text-xs font-mono ltr text-left overflow-x-auto space-y-1">
                  <div>npm run build</div>
                  <div>npm i @capacitor/core @capacitor/cli @capacitor/android</div>
                  <div>npx cap init "Harekat" "ir.harekat.app" --web-dir=dist</div>
                  <div>npx cap add android && npx cap open android</div>
                </div>
                <p className="text-xs text-stone-500">
                  سپس داخل Android Studio گزینه <strong>Build ← Build APK(s)</strong> را بزنید تا فایل APK آفلاین با دیتابیس SQLite آماده نصب شود.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-3 bg-[#f2eee5] border-t border-[#2b3595]/15 flex items-center justify-between text-xs text-stone-600">
          <span className="flex items-center gap-1.5 font-vazir">
            <Database size={14} className="text-[#222b82]" />
            دیتابیس SQLite محلی + کش آفلاین PWA
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-stone-300 hover:bg-stone-400 text-stone-800 font-bold rounded-lg transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};

export default PWAInstallModal;
