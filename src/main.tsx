import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

const APP_BUILD_VERSION = '2026-12-08-v2';
const BUILD_VERSION_KEY = 'harekat_app_build_version';
const SW_RELOAD_FLAG = `harekat_sw_reloaded_${APP_BUILD_VERSION}`;

// پاک‌سازی کش‌های قدیمی تصاویر/ماسک‌ها/استایل‌ها هنگام ارتقای نسخه برنامه (بدون حذف داده‌های محلی کاربر)
if (typeof window !== 'undefined') {
  try {
    const prevVersion = localStorage.getItem(BUILD_VERSION_KEY);
    if (prevVersion !== APP_BUILD_VERSION) {
      localStorage.setItem(BUILD_VERSION_KEY, APP_BUILD_VERSION);
      if ('caches' in window) {
        caches
          .keys()
          .then((names) =>
            Promise.all(
              names
                .filter(
                  (name) =>
                    name.startsWith('harekat-static-media-') &&
                    name !== 'harekat-static-media-v12'
                )
                .map((name) => caches.delete(name))
            )
          )
          .catch(() => {});
      }
    }
  } catch {
    // نادیده گرفتن خطای دسترسی به حافظه
  }

  const hadController = Boolean(navigator.serviceWorker?.controller);
  navigator.serviceWorker?.addEventListener('controllerchange', () => {
    if (!hadController) return;
    try {
      if (sessionStorage.getItem(SW_RELOAD_FLAG) === '1') return;
      sessionStorage.setItem(SW_RELOAD_FLAG, '1');
    } catch {
      // ادامه در صورت محدودیت sessionStorage
    }
    window.location.reload();
  });
}

// ثبت فوری سرویس‌ورکر برای کش آفلاین فایل‌ها و دریافت بی‌درنگ نسخه جدید پس از آپدیت APK/PWA
registerSW({
  immediate: true,
  onRegisteredSW(_swUrl, registration) {
    registration?.update().catch(() => {});
  },
});

// مانت کردن کامپوننت ریشه برنامه حرکت درون عنصر root صفحه
createRoot(document.getElementById('root')!).render(<App />);

