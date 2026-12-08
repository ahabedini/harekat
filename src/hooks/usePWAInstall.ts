import { useState, useEffect, useCallback } from 'react';

// نوع رویداد استاندارد مرورگر برای پیشنهاد نصب وب‌اپلیکیشن (PWA)
interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}

// هوک مدیریت نصب برنامه روی گوشی (تشخیص حالت نصب‌شده، سیستم‌عامل iOS و اجرای نصب بومی اندروید)
export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // بررسی اینکه برنامه هم‌اکنون در حالت تمام‌صفحه نصب‌شده (Standalone) اجرا می‌شود یا خیر
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    // تشخیص دستگاه‌های اپل (آیفون و آیپد) که نیاز به راهنمای دستی Safari دارند
    const isIosDevice =
      /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as Window & { MSStream?: unknown }).MSStream;
    setIsIOS(isIosDevice);

    // ذخیره رویداد نصب کروم/اندروید برای اجرای با یک کلیک توسط کاربر
    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setIsInstallable(true);
    };

    // پاک کردن وضعیت پیشنهاد نصب پس از نصب موفق برنامه
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // اجرای پنجره نصب بومی در مرورگرهای پشتیبان‌کننده
  const installApp = useCallback(async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      if (choiceResult.outcome === 'accepted') {
        setIsInstalled(true);
        setIsInstallable(false);
        setDeferredPrompt(null);
      }
      return choiceResult.outcome;
    }
    return 'manual';
  }, [deferredPrompt]);

  return {
    isInstallable,
    isInstalled,
    isIOS,
    installApp,
  };
}
