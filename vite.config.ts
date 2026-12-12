import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

// پیکربندی اصلی Vite برای ساخت، بهینه‌سازی باندل و فعال‌سازی PWA آفلاین برنامه «حرکت»
export default defineConfig(() => {
  return {
    // پلاگین‌های هسته: کامپایل React، پردازش Tailwind CSS و تولید خودکار Service Worker
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // به‌روزرسانی خودکار سرویس‌ورکر به محض انتشار نسخه جدید
        registerType: 'autoUpdate',
        // ارسال کوکی‌ها هنگام دریافت manifest در میزبان‌های دارای احراز هویت/پروکسی (مانند پیش‌نمایش ابری)
        useCredentials: true,
        // فایل‌های ثابت و ضروری که باید در کش آفلاین PWA ذخیره شوند
        includeAssets: [
          'favicon.ico',
          'favicon.png',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'sql-wasm.wasm',
          'pasZamine.png',
          'pasZamineMyHarekat.png',
          'fonts/**/*',
          'assets/ui/**/*',
          'assets/masks/**/*',
          'assets/titles/**/*',
          'assets/aistudio/**/*',
        ],
        // مشخصات مانیفست برای نصب برنامه روی موبایل (اندروید و آیفون) به‌صورت تمام‌صفحه
        manifest: {
          id: '/',
          name: 'حرکت - نرم‌افزار برنامه‌ریزی و مدیریت وظایف',
          short_name: 'حرکت',
          description:
            'سامانه جامع حرکت برای مدیریت کارها و وظائف، برنامه‌ریزی روزانه زمان‌دار و بدون زمان بر پایه سبک زندگی',
          theme_color: '#ffffff',
          background_color: '#ffffff',
          display: 'standalone',
          orientation: 'portrait',
          prefer_related_applications: false,
          start_url: '/',
          scope: '/',
          dir: 'rtl',
          lang: 'fa',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        // تنظیمات کش آفلاین Workbox برای اجرای ۱۰۰٪ بدون اینترنت و لود فوری تصاویر/فونت‌ها
        workbox: {
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff2,ttf,wasm}'],
          // سقف حجم هر فایل قابل کش (۵ مگابایت برای پشتیبانی از فونت ایران‌نستعلیق و فایل wasm)
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          runtimeCaching: [
            {
              // کش دائمی فوری برای تمام تصاویر PNG/JPG و فونت‌های محلی
              urlPattern: /\.(?:png|jpg|jpeg|webp|ttf|woff2)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'harekat-static-media-v12',
                expiration: {
                  maxEntries: 120,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // کش دائمی استایل فونت‌های گوگل در اولین بازدید
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              // کش دائمی فایل‌های فونت دریافت‌شده از گوگل
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 20,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        // فعال‌سازی سرویس‌ورکر در حالت توسعه با فرمت classic منطبق بر خروجی Workbox
        devOptions: {
          enabled: true,
          type: 'classic',
        },
      }),
    ],
    // نام‌گذاری مسیر کوتاه @ به ریشه پروژه
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    // بهینه‌سازی تقسیم‌بندی باندل نهایی (Code Splitting) برای بارگذاری و آپلود سریع‌تر
    build: {
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks: (id: string) => {
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/sql.js')) {
              return 'vendor-sqlite';
            }
            if (id.includes('node_modules/lucide-react')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/qrcode')) {
              return 'vendor-qr';
            }
            return undefined;
          },
        },
      },
    },
    // تنظیمات سرور توسعه (حفظ سازگاری کامل با محیط بدون HMR)
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR در محیط AI Studio از طریق متغیر DISABLE_HMR کنترل می‌شود.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
