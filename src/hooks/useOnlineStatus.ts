import { useEffect, useState } from 'react';

// هوک تشخیص وضعیت اتصال اینترنت کاربر (برای نمایش بنر وضعیت آفلاین)
export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    // به‌روزرسانی وضعیت به محض قطع یا وصل شدن شبکه
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // پاک‌سازی شنونده‌ها هنگام حذف کامپوننت برای جلوگیری از نشت حافظه
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}
