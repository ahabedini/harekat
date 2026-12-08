import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// ثبت فوری سرویس‌ورکر برای کش آفلاین فایل‌ها و اجرای بدون اینترنت روی گوشی
registerSW({ immediate: true });

// مانت کردن کامپوننت ریشه برنامه حرکت درون عنصر root صفحه
createRoot(document.getElementById('root')!).render(<App />);
