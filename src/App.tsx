// کامپوننت ریشه سامانه برنامه‌ریزی و هدف‌گذاری «حرکت» — مدیریت وضعیت، همگام‌سازی SQLite آفلاین و رندر بخش‌های پنج‌گانه
import React, { useState, useEffect, useRef, useMemo, lazy, Suspense } from 'react';
import { Vazife, Barname, Amal, Karbar, KarbarMasjedItem, Hadaf, GoalHorizon, StoryCategory, Arseh, Revayat, JenseRevayatType } from './types';
import {
  INITIAL_AHDAF,
  INITIAL_VAZAYEF,
  INITIAL_BARNAMEHA,
  INITIAL_AMALHA,
  INITIAL_PLANNING_RANGES,
  INITIAL_USER,
  STORY_SEARCH_TASK_ID,
  DEFAULT_STORY_SEARCH_VAZIFE,
  ensureSystemTasksInVazayef,
} from './data/initialData';
import { INITIAL_REVAYATHA, getStorySourceFilterConfig } from './data/storiesData';
import {
  PersianHeader,
  CarpetCornerBracket,
  COLOR_LINE,
  COLOR_LINE_DARK,
  COLOR_DEEP,
  COLOR_DEEP_DARK,
  StoryFilterDropdownMode,
} from './components/PersianHeader';
import { CarpetCard } from './components/CarpetCard';
import { GoalCard } from './components/GoalCard';
import { AmalCard } from './components/AmalCard';
import { StoryCard916 } from './components/StoryCard916';
import { StoryCardVertical } from './components/StoryCardVertical';
import { TimedTimeline } from './components/TimedTimeline';
import { BottomNav, MainTabType } from './components/BottomNav';
import { MyHarekatView } from './components/MyHarekatView';
import { MotorBarnamehRizi } from './services/motorBarnamehRizi';
import {
  exportSqliteDatabaseBlob,
  hydrateFromLocalSqlite,
  importSqliteDatabaseFile,
  safeJsonParse,
  syncSnapshotToSqlite,
} from './services/localSqliteDb';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { ZilouAddIcon, ZilouGoalAddIcon } from './components/PersianIcons';
import { NAVY_INK_FILTER, WHITE_INK_FILTER } from './components/ZaroratPngIcon';
import { getArsehColor } from './utils/arsehTheme';
import { Smartphone, Monitor, CheckCircle, Download, WifiOff, Trash2, CheckSquare, X, Lock, Clock } from 'lucide-react';
import {
  PlanningDateRange,
  PlanningRangeRecord,
  buildVisiblePlanningStrip,
  upsertPlanningRange,
  getTodayJalaliKey,
  formatJalaliKeyCompact,
  diffJalaliKeysDays,
  jalaliKeyToWeekDayItem,
  toPersianDigits,
  parseTimeToMinutes,
  formatMinutesToTime,
} from './utils/persianDate';

// بارگذاری تنبل (Code Splitting) پنجره‌ها و مودال‌ها برای کاهش حجم باندل اولیه و افزایش سرعت بارگذاری
const CreateTaskModal = lazy(() => import('./components/CreateTaskModal'));
const CreateGoalModal = lazy(() => import('./components/CreateGoalModal'));
const StatusNoteModal = lazy(() => import('./components/StatusNoteModal'));
const SearchModal = lazy(() => import('./components/SearchModal'));
const PWAInstallModal = lazy(() => import('./components/PWAInstallModal'));
const PlanningRangeModal = lazy(() => import('./components/PlanningRangeModal'));
const StoryReaderModal = lazy(() => import('./components/StoryReaderModal'));
const CreateStoryModal = lazy(() => import('./components/CreateStoryModal'));
const MyMasajedModal = lazy(() => import('./components/MyMasajedModal'));

// فهرست افق‌های زمانی اهداف برای گروه‌بندی در نمای «همه اهداف»
const GOAL_SECTION_META: { id: GoalHorizon; label: string; pngSrc: string }[] = [
  { id: 'long', label: 'بلند مدت', pngSrc: '/assets/ui/v2/horizon_long.png' },
  { id: 'mid', label: 'میان مدت', pngSrc: '/assets/ui/v2/horizon_mid.png' },
  { id: 'short', label: 'کوتاه مدت', pngSrc: '/assets/ui/v2/horizon_short.png' },
];

// کلیدهای ذخیره‌سازی محلی برای کش فوری و بازیابی سریع تم پیش از اتمام لود SQLite
const STORAGE_KEY_AHDAF = 'harekat_ahdaf_v2';
const STORAGE_KEY_VAZAYEF = 'harekat_vazayef_v2';
const STORAGE_KEY_BARNAMEHA = 'harekat_barnameha_v2';
const STORAGE_KEY_AMALHA = 'harekat_amalha_v2';
const STORAGE_KEY_USER = 'harekat_user_v2';
const STORAGE_KEY_THEME = 'harekat_theme';
const STORAGE_KEY_PLANNING_RANGE = 'harekat_planning_range_v2';
const STORAGE_KEY_PLANNING_RANGES = 'harekat_planning_ranges_v2';
const STORAGE_KEY_STORIES_SEEN = 'harekat_stories_seen_v1';
const STORAGE_KEY_STORIES_BOOKMARKED = 'harekat_stories_bookmarked_v1';
const STORAGE_KEY_STORIES_MY = 'harekat_stories_my_v1';
const STORAGE_KEY_STORIES_ISSUES = 'harekat_stories_issues_v1';
const STORAGE_KEY_STORIES_USER = 'harekat_stories_user_v1';
const STORAGE_KEY_FOLLOWED_RAVIS = 'harekat_followed_ravis_v1';
const STORAGE_KEY_MY_MASAJED = 'harekat_karbar_masajed_v1';
const DEFAULT_FOLLOWED_RAVI_IDS = [
  'ravi-follower-1',
  'ravi-follower-2',
  'ravi-follower-3',
  'ravi-follower-chamran',
  'ravi-follower-novin',
  'ravi-follower-eng',
];
const DEMO_SEED_STORAGE_FLAG = 'harekat_demo_sample_seed_v2';

// مقداردهی اولیه یک‌باره داده‌های نمونه (بازه دیروز، بازه ۳ روزه امروز تا دو روز بعد، اهداف، کارها و برنامه‌های تمام عرصه‌ها)
(() => {
  try {
    if (localStorage.getItem(DEMO_SEED_STORAGE_FLAG) !== '1') {
      const a = safeJsonParse<Array<{ shenasehHadaf?: string }>>(
        localStorage.getItem(STORAGE_KEY_AHDAF),
        []
      );
      const v = safeJsonParse<Array<{ shenasehVazife?: string }>>(
        localStorage.getItem(STORAGE_KEY_VAZAYEF),
        []
      );
      const b = safeJsonParse<Array<{ shenaseBarname?: string }>>(
        localStorage.getItem(STORAGE_KEY_BARNAMEHA),
        []
      );
      const am = safeJsonParse<Array<{ shenaseAmal?: string }>>(
        localStorage.getItem(STORAGE_KEY_AMALHA),
        []
      );
      const onlyDemoOrEmpty =
        (!Array.isArray(a) || a.every((item) => String(item?.shenasehHadaf || '').startsWith('h-demo-'))) &&
        (!Array.isArray(v) || v.every((item) => String(item?.shenasehVazife || '').startsWith('v-demo-'))) &&
        (!Array.isArray(b) || b.every((item) => String(item?.shenaseBarname || '').startsWith('b-demo-'))) &&
        (!Array.isArray(am) || am.every((item) => String(item?.shenaseAmal || '').startsWith('a-demo-')));
      if (onlyDemoOrEmpty) {
        localStorage.removeItem(STORAGE_KEY_AHDAF);
        localStorage.removeItem(STORAGE_KEY_VAZAYEF);
        localStorage.removeItem(STORAGE_KEY_BARNAMEHA);
        localStorage.removeItem(STORAGE_KEY_AMALHA);
        localStorage.removeItem(STORAGE_KEY_PLANNING_RANGE);
        localStorage.removeItem(STORAGE_KEY_PLANNING_RANGES);
      }
      localStorage.setItem(DEMO_SEED_STORAGE_FLAG, '1');
    }
  } catch {
    // نادیده گرفتن خطای دسترسی به localStorage
  }
})();

// لیست تصاویر رابط کاربری برای پیش‌بارگذاری پس از رندر اولیه
const UI_PRELOAD_URLS = [
  '/pasZamine.png',
  '/pasZamineMyHarekat.png',
  '/assets/ui/bazgasht.png',
  '/assets/ui/add_task_title.png',
  '/assets/ui/create_task.png',
  '/assets/ui/save_changes.png',
  '/assets/ui/create_new_task.png',
  '/assets/ui/schedule_title.png',
  '/assets/ui/create_schedule.png',
  '/assets/ui/zarori.png',
  '/assets/ui/kam_zarorat.png',
  '/assets/ui/gheyr_zarori.png',
  '/assets/ui/v2/nav_goals.png',
  '/assets/ui/v2/nav_tasks.png',
  '/assets/ui/v2/nav_planning.png',
  '/assets/ui/v2/nav_stories.png',
  '/assets/ui/v2/nav_my_harekat.png',
  '/assets/ui/v2/goals_all.png',
  '/assets/ui/v2/horizon_long.png',
  '/assets/ui/v2/horizon_mid.png',
  '/assets/ui/v2/horizon_short.png',
  '/assets/ui/v2/onvan_kar.png',
  '/assets/ui/v2/onvan_hadaf.png',
  '/assets/ui/v2/add_goal_title.png',
  '/assets/ui/v2/create_goal.png',
  '/assets/ui/v2/save_goal_changes.png',
  '/assets/ui/v2/create_new_goal.png',
  '/assets/ui/v2/story_emam.png',
  '/assets/ui/v2/story_masajed.png',
  '/assets/ui/v2/story_asatid.png',
  '/assets/ui/v2/story_khanevadeh.png',
  '/assets/ui/v2/story_baradaran.png',
  '/assets/ui/v2/story_followers.png',
  '/assets/ui/v2/story_harekat.png',
  '/assets/ui/v2/baze_zamani.png',
  '/assets/ui/v2/add_story_icon.png',
  '/assets/ui/v2/add_story_icon_dark.png',
  '/assets/ui/v2/story_title_icon.png',
  '/assets/ui/v2/icons/arseh_jesmani.png',
  '/assets/aistudio/IMG_20261116_233834_881_868444ef.png',
  '/assets/aistudio/____79ed55ae.png',
  '/assets/aistudio/_____________39652f20.png',
  '/assets/aistudio/core_e1aaa356.png',
];

const STORY_MASK_PRELOAD_URLS = [
  '/assets/masks/stamp_9-16.png',
  '/assets/masks/stamp_16-9.png',
  '/assets/masks/stamp_2-3.png',
  '/assets/masks/stamp_3-4.png',
  '/assets/masks/stamp_4-5.png',
  '/assets/masks/stamp_1-1.png',
];

export default function App() {
  // وضعیت تم با پیش‌فرض حالت شب و ذخیره در حافظه محلی
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_THEME);
      if (saved === 'light') return false;
      return true;
    } catch (e) {
      return true;
    }
  });

  const handleToggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY_THEME, next ? 'dark' : 'light');
      } catch (e) {}
      return next;
    });
  };

  // Synchronize mobile phone browser status bar / navigation bar theme color
  useEffect(() => {
    const color = isDarkMode ? '#0b0e24' : '#ffffff';
    document.documentElement.style.backgroundColor = color;
    document.body.style.backgroundColor = color;

    // 1. Theme Color for Browser Top Bar
    let metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', color);
    } else {
      metaTheme = document.createElement('meta');
      metaTheme.setAttribute('name', 'theme-color');
      metaTheme.setAttribute('content', color);
      document.head.appendChild(metaTheme);
    }

    // 2. Navigation Bar Color for Android bottom system buttons bar
    let metaNav = document.querySelector('meta[name="navigation-bar-color"]');
    if (metaNav) {
      metaNav.setAttribute('content', color);
    } else {
      metaNav = document.createElement('meta');
      metaNav.setAttribute('name', 'navigation-bar-color');
      metaNav.setAttribute('content', color);
      document.head.appendChild(metaNav);
    }
  }, [isDarkMode]);

  // پیش‌بارگذاری دسته‌ای و مرحله‌ای تصاویر و ماسک‌ها در زمان بیکاری مرورگر برای جلوگیری از اشغال هم‌زمان پهنای‌باند
  useEffect(() => {
    let cancelled = false;
    let timerId: number | null = null;
    const BATCH_SIZE = 4;

    const loadBatch = (index: number) => {
      if (cancelled || index >= UI_PRELOAD_URLS.length) return;
      const slice = UI_PRELOAD_URLS.slice(index, index + BATCH_SIZE);
      slice.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
        if (typeof img.decode === 'function') {
          img.decode().catch(() => {});
        }
      });
      timerId = window.setTimeout(() => loadBatch(index + BATCH_SIZE), 120);
    };

    const startPreload = () => loadBatch(0);
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof win.requestIdleCallback === 'function') {
      const idleId = win.requestIdleCallback(startPreload, { timeout: 900 });
      return () => {
        cancelled = true;
        if (timerId !== null) window.clearTimeout(timerId);
        if (typeof win.cancelIdleCallback === 'function') {
          win.cancelIdleCallback(idleId);
        }
      };
    }

    timerId = window.setTimeout(startPreload, 250);
    return () => {
      cancelled = true;
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, []);

  // ۱. وضعیت داده‌های برنامه همراه با تجزیه امن JSON و اعتبارسنجی آرایه‌ها
  const [ahdaf, setAhdaf] = useState<Hadaf[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AHDAF);
      const parsed = safeJsonParse<unknown>(saved, null);
      if (Array.isArray(parsed)) return parsed as Hadaf[];
    } catch (e) {
      console.error(e);
    }
    return INITIAL_AHDAF;
  });

  const [vazayef, setVazayef] = useState<Vazife[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_VAZAYEF);
      const parsed = safeJsonParse<unknown>(saved, null);
      if (Array.isArray(parsed)) return ensureSystemTasksInVazayef(parsed as Vazife[]);
    } catch (e) {
      console.error(e);
    }
    return ensureSystemTasksInVazayef(INITIAL_VAZAYEF);
  });

  const [barnameha, setBarnameha] = useState<Barname[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_BARNAMEHA);
      const parsed = safeJsonParse<unknown>(saved, null);
      if (Array.isArray(parsed)) return parsed as Barname[];
    } catch (e) {
      console.error(e);
    }
    return INITIAL_BARNAMEHA;
  });

  const [amalha, setAmalha] = useState<Amal[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_AMALHA);
      const parsed = safeJsonParse<unknown>(saved, null);
      if (Array.isArray(parsed)) return parsed as Amal[];
    } catch (e) {
      console.error(e);
    }
    return INITIAL_AMALHA;
  });

  const [currentUser, setCurrentUser] = useState<Karbar>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_USER);
      const parsed = safeJsonParse<unknown>(saved, null);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Karbar;
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_USER;
  });

  const [nowTick, setNowTick] = useState<number>(() => Date.now());

  useEffect(() => {
    const updateNow = () => setNowTick(Date.now());
    const timer = window.setInterval(updateNow, 10000);
    const onVisibilityChange = () => {
      if (!document.hidden) updateNow();
    };
    window.addEventListener('focus', updateNow);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', updateNow);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const todayKey = useMemo(() => getTodayJalaliKey(), [nowTick]);

  const currentMinutesOfDay = useMemo(() => {
    const d = new Date(nowTick);
    return d.getHours() * 60 + d.getMinutes();
  }, [nowTick]);

  // بازه‌های تاریخ برنامه‌ریزی (با پشتیبانی از تبدیل نسخه قدیمی تک‌بازه به ساختار جدید)
  const [planningRanges, setPlanningRanges] = useState<PlanningRangeRecord[]>(() => {
    try {
      const savedList = localStorage.getItem(STORAGE_KEY_PLANNING_RANGES);
      const parsed = safeJsonParse<unknown>(savedList, null);
      if (Array.isArray(parsed)) return parsed as PlanningRangeRecord[];

      const legacy = localStorage.getItem(STORAGE_KEY_PLANNING_RANGE);
      const single = safeJsonParse<PlanningDateRange | null>(legacy, null);
      if (single?.startKey && single?.endKey) {
        return [
          {
            ...single,
            id: 'pr-migrated',
            visible: true,
            createdAt: new Date().toISOString(),
          },
        ];
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_PLANNING_RANGES;
  });

  // نوار روزهای قابل مشاهده برای نمایش در بخش برنامه‌ریزی
  const planningDates = useMemo(() => {
    if (planningRanges.length === 0) return [];
    return buildVisiblePlanningStrip(planningRanges, todayKey);
  }, [planningRanges, todayKey]);

  const isOnline = useOnlineStatus();
  const [isSqliteReady, setIsSqliteReady] = useState(false);

  // Hydrate authoritative snapshot from local SQLite database (sql.js + IndexedDB)
  useEffect(() => {
    let active = true;
    hydrateFromLocalSqlite()
      .then((snapshot) => {
        if (!active) return;
        setAhdaf(snapshot.ahdaf);
        setVazayef(ensureSystemTasksInVazayef(snapshot.vazayef));
        setBarnameha(snapshot.barnameha);
        setAmalha(snapshot.amalha);
        setCurrentUser(snapshot.currentUser);
        setIsDarkMode(snapshot.theme === 'dark');
        if (snapshot.planningRanges && snapshot.planningRanges.length > 0) {
          const initialTodayKey = getTodayJalaliKey();
          setPlanningRanges(snapshot.planningRanges);
          const hydratedDays = buildVisiblePlanningStrip(snapshot.planningRanges, initialTodayKey);
          if (hydratedDays.length > 0) {
            const firstCurrent =
              hydratedDays.find((d) => d.key === initialTodayKey) ||
              hydratedDays.find((d) => d.rangeKind === 'current') ||
              hydratedDays[0];
            setSelectedDateKey(firstCurrent.key);
            setSelectedDateTitle(firstCurrent.label);
          } else {
            setSelectedDateKey('');
            setSelectedDateTitle('');
          }
        }
        if (snapshot.myMasajed && snapshot.myMasajed.length > 0) {
          setMyMasajed(snapshot.myMasajed);
        }
        setIsSqliteReady(true);
      })
      .catch((err) => {
        console.error('SQLite hydration fallback to cache:', err);
        if (active) setIsSqliteReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AHDAF, JSON.stringify(ahdaf));
    } catch (e) {}
  }, [ahdaf]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_VAZAYEF, JSON.stringify(vazayef));
    } catch (e) {}
  }, [vazayef]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_BARNAMEHA, JSON.stringify(barnameha));
    } catch (e) {}
  }, [barnameha]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_AMALHA, JSON.stringify(amalha));
    } catch (e) {}
  }, [amalha]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(currentUser));
    } catch (e) {}
  }, [currentUser]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_PLANNING_RANGES, JSON.stringify(planningRanges));
    } catch (e) {}
  }, [planningRanges]);

  // 2. Navigation & Stories State
  const [mainTab, setMainTab] = useState<MainTabType>('goals');

  // پیش‌بارگذاری ماسک‌های تمبری روایت‌ها فقط هنگام ورود به تب روایت‌ها برای سبک ماندن بارگذاری اولیه
  useEffect(() => {
    if (mainTab !== 'stories') return;
    STORY_MASK_PRELOAD_URLS.forEach((src) => {
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    });
  }, [mainTab]);
  const [goalsHorizon, setGoalsHorizon] = useState<GoalHorizon | 'all'>('all');
  const [storyCategory, setStoryCategory] = useState<StoryCategory>('masajed');
  const [userStories, setUserStories] = useState<Revayat[]>(() =>
    safeJsonParse<Revayat[]>(localStorage.getItem(STORAGE_KEY_STORIES_USER), [])
  );
  const revayatha = useMemo(
    () => [...userStories, ...INITIAL_REVAYATHA],
    [userStories]
  );
  const [seenStoryIds, setSeenStoryIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_KEY_STORIES_SEEN), [])
  );
  const [bookmarkedStoryIds, setBookmarkedStoryIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_KEY_STORIES_BOOKMARKED), [])
  );
  const [myStoryIds, setMyStoryIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_KEY_STORIES_MY), [])
  );
  const [myIssueIds, setMyIssueIds] = useState<string[]>(() =>
    safeJsonParse<string[]>(localStorage.getItem(STORAGE_KEY_STORIES_ISSUES), [])
  );
  const [followedRaviIds, setFollowedRaviIds] = useState<string[]>(() => {
    const saved = safeJsonParse<string[]>(
      localStorage.getItem(STORAGE_KEY_FOLLOWED_RAVIS),
      DEFAULT_FOLLOWED_RAVI_IDS
    );
    const isExactLegacyDefault =
      saved.length === 3 &&
      saved.includes('ravi-follower-1') &&
      saved.includes('ravi-follower-2') &&
      saved.includes('ravi-follower-3');
    return isExactLegacyDefault ? DEFAULT_FOLLOWED_RAVI_IDS : saved;
  });
  const [myMasajed, setMyMasajed] = useState<KarbarMasjedItem[]>(() => {
    const saved = safeJsonParse<unknown>(localStorage.getItem(STORAGE_KEY_MY_MASAJED), null);
    if (Array.isArray(saved)) return saved as KarbarMasjedItem[];
    const defaultMasjed = currentUser.masjed?.trim();
    if (defaultMasjed) {
      const normalized = defaultMasjed.startsWith('مسجد') ? defaultMasjed : `مسجد ${defaultMasjed}`;
      return [
        {
          id: 'masjed-user-default',
          namMasjed: normalized,
          bakhsh: currentUser.shahr || 'تهران',
          ostan: currentUser.ostan || 'تهران',
          sehatSanji: 'approved',
        },
      ];
    }
    return [];
  });
  const [isMyMasajedModalOpen, setIsMyMasajedModalOpen] = useState(false);

  // همگام‌سازی کامل داده‌های برنامه با دیتابیس محلی SQLite
  useEffect(() => {
    if (!isSqliteReady) return;
    syncSnapshotToSqlite({
      ahdaf,
      vazayef,
      barnameha,
      amalha,
      currentUser,
      theme: isDarkMode ? 'dark' : 'light',
      planningRanges,
      myMasajed,
      followedRaviIds,
      bookmarkedStoryIds,
      myStoryIds,
      myIssueIds,
      userStories,
    });
  }, [
    isSqliteReady,
    ahdaf,
    vazayef,
    barnameha,
    amalha,
    currentUser,
    isDarkMode,
    planningRanges,
    myMasajed,
    followedRaviIds,
    bookmarkedStoryIds,
    myStoryIds,
    myIssueIds,
    userStories,
  ]);
  const [activeStoryForReader, setActiveStoryForReader] = useState<Revayat | null>(null);
  const [tasksSubTabSabet, setTasksSubTabSabet] = useState<boolean>(true); // true = زمان‌دار (سمت راست)
  const [planningSubTabSabet, setPlanningSubTabSabet] = useState<boolean>(true); // true = خط‌زمان زمان‌دار
  const [selectedArseh, setSelectedArseh] = useState<Arseh | 'all'>('all');
  const [selectedStorySources, setSelectedStorySources] = useState<string[]>([]);
  const [selectedStoryArsehs, setSelectedStoryArsehs] = useState<Arseh[]>([]);
  const [selectedStoryGenres, setSelectedStoryGenres] = useState<JenseRevayatType[]>([]);
  const [storyFilterDropdownMode, setStoryFilterDropdownMode] = useState<StoryFilterDropdownMode>('none');
  const [storyDropdownHeight, setStoryDropdownHeight] = useState<number>(0);

  useEffect(() => {
    setSelectedStorySources([]);
  }, [storyCategory]);

  useEffect(() => {
    if (storyFilterDropdownMode === 'none' || mainTab !== 'stories') {
      setStoryDropdownHeight(0);
    }
  }, [storyFilterDropdownMode, mainTab]);
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() => {
    const initial =
      planningDates.find((d) => d.key === todayKey) ||
      planningDates.find((d) => d.rangeKind === 'current') ||
      planningDates[0];
    return initial?.key || '';
  });
  const [selectedDateTitle, setSelectedDateTitle] = useState<string>(() => {
    const initial =
      planningDates.find((d) => d.key === todayKey) ||
      planningDates.find((d) => d.rangeKind === 'current') ||
      planningDates[0];
    return initial?.label || '';
  });
  const [isPlanningRangeModalOpen, setIsPlanningRangeModalOpen] = useState<boolean>(false);
  const [pendingGapSlot, setPendingGapSlot] = useState<{ startTime: string; endTime: string } | null>(null);

  // Multi-select long-press deletion state
  const [selectionContext, setSelectionContext] = useState<
    'goals' | 'tasks' | 'planning-timed' | 'planning-untimed' | null
  >(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [pendingBatchTaskDeleteIds, setPendingBatchTaskDeleteIds] = useState<string[] | null>(
    null
  );

  const clearSelection = () => {
    setSelectionContext(null);
    setSelectedItemIds([]);
  };

  const startSelection = (
    ctx: 'goals' | 'tasks' | 'planning-timed' | 'planning-untimed',
    id: string
  ) => {
    if (ctx === 'tasks' && id === STORY_SEARCH_TASK_ID) {
      showToast('کار ثابت «در طلب و جستجوی روایت» قابل حذف نیست');
      return;
    }
    setSelectionContext(ctx);
    setSelectedItemIds([id]);
  };

  const toggleSelectedId = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const mainFrameRef = useRef<HTMLElement>(null);

  // 3. Modals State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [createInitialSabet, setCreateInitialSabet] = useState<boolean>(false);
  const [createInitialStartTime, setCreateInitialStartTime] = useState<string | undefined>();
  const [createInitialEndTime, setCreateInitialEndTime] = useState<string | undefined>();
  const [editingVazifeForModal, setEditingVazifeForModal] = useState<Vazife | null>(null);
  const [editingBarnameForScheduleModal, setEditingBarnameForScheduleModal] = useState<Barname | null>(null);
  const [editingAmalForScheduleModal, setEditingAmalForScheduleModal] = useState<Amal | null>(null);
  const [focusScheduleInModal, setFocusScheduleInModal] = useState<boolean>(false);

  const [isGoalModalOpen, setIsGoalModalOpen] = useState(false);
  const [editingHadafForModal, setEditingHadafForModal] = useState<Hadaf | null>(null);
  const [isCreateStoryModalOpen, setIsCreateStoryModalOpen] = useState(false);

  // پنجره ثبت یا ویرایش توضیحات وضعیت «محاسبه»
  const [statusNoteTarget, setStatusNoteTarget] = useState<{
    kind: 'barname' | 'amal';
    id: string;
    katibehColor: string;
    initialNote: string;
  } | null>(null);
  const [pendingReplacementTarget, setPendingReplacementTarget] = useState<{
    barnameId: string;
    dateKey: string;
    dateTitle: string;
    startTime: string;
    endTime: string;
  } | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [highlightedSearchKey, setHighlightedSearchKey] = useState<string | null>(null);
  const [isInstallModalOpen, setIsInstallModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isPhoneFrame, setIsPhoneFrame] = useState(true);
  const toastTimerRef = useRef<number | null>(null);
  const statusModalTimerRef = useRef<number | null>(null);
  const middleScrollRef = useRef<HTMLDivElement | null>(null);
  const navHistoryRef = useRef<
    Array<{
      mainTab: MainTabType;
      goalsHorizon: GoalHorizon | 'all';
      tasksSubTabSabet: boolean;
      planningSubTabSabet: boolean;
      storyCategory: StoryCategory;
    }>
  >([]);
  const lastRootBackAtRef = useRef<number>(0);
  const backHandlerRef = useRef<() => void>(() => {});

  const clearStatusModalTimer = () => {
    if (statusModalTimerRef.current !== null) {
      window.clearTimeout(statusModalTimerRef.current);
      statusModalTimerRef.current = null;
    }
  };

  // اسکرول خودکار درون کانتینر میانی به کتیبه مورد جستجوشده بدون تحریک اسکرول صفحه والد
  useEffect(() => {
    if (!highlightedSearchKey) return;
    let timerId: number | null = null;
    const rafId = window.requestAnimationFrame(() => {
      const container = middleScrollRef.current;
      const targetEl = document.querySelector<HTMLElement>(
        `[data-katibeh-key="${highlightedSearchKey}"]`
      );
      if (container && targetEl) {
        const cRect = container.getBoundingClientRect();
        const tRect = targetEl.getBoundingClientRect();
        const targetTop =
          container.scrollTop + (tRect.top - cRect.top) - cRect.height / 2 + tRect.height / 2;
        container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      }
      timerId = window.setTimeout(() => {
        setHighlightedSearchKey(null);
      }, 1800);
    });
    return () => {
      window.cancelAnimationFrame(rafId);
      if (timerId !== null) window.clearTimeout(timerId);
    };
  }, [highlightedSearchKey, mainTab, goalsHorizon, tasksSubTabSabet, planningSubTabSabet, selectedDateKey]);

  // پاک‌سازی تایمرهای نوتیفیکیشن و پنجره وضعیت هنگام بسته شدن صفحه
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      clearStatusModalTimer();
    };
  }, []);

  // نمایش پیام اعلان موقت بالای صفحه با جلوگیری از تداخل تایمرهای قبلی
  const showToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  // تهیه خروجی فایل دیتابیس SQLite با آزادسازی امن حافظه پس از شروع دانلود در موبایل
  const handleExportSqlite = async () => {
    try {
      const blob = await exportSqliteDatabaseBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'harekat-offline.db';
      document.body.appendChild(a);
      try {
        a.click();
      } finally {
        if (a.parentNode) {
          a.parentNode.removeChild(a);
        }
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      }
      showToast('فایل دیتابیس SQLite دانلود شد');
    } catch (err) {
      console.error(err);
      showToast('خطا در تهیه خروجی دیتابیس');
    }
  };

  // بازیابی و جایگزینی کل اطلاعات برنامه از روی فایل پشتیبان .db انتخاب‌شده توسط کاربر
  const handleImportSqlite = async (file: File) => {
    try {
      const snapshot = await importSqliteDatabaseFile(file);
      setAhdaf(snapshot.ahdaf);
      setVazayef(ensureSystemTasksInVazayef(snapshot.vazayef));
      setBarnameha(snapshot.barnameha);
      setAmalha(snapshot.amalha);
      setCurrentUser(snapshot.currentUser);
      setIsDarkMode(snapshot.theme === 'dark');
      const importedRanges = snapshot.planningRanges || [];
      setPlanningRanges(importedRanges);
      const importedStrip =
        importedRanges.length > 0 ? buildVisiblePlanningStrip(importedRanges, todayKey) : [];
      if (importedStrip.length > 0) {
        const firstDay = importedStrip.find((d) => d.key === todayKey) || importedStrip[0];
        setSelectedDateKey(firstDay.key);
        setSelectedDateTitle(firstDay.label);
      } else {
        setSelectedDateKey('');
        setSelectedDateTitle('');
      }
      showToast('دیتابیس SQLite با موفقیت بازیابی شد');
    } catch (err) {
      console.error(err);
      showToast('فایل دیتابیس معتبر نیست');
    }
  };

  // ۴. محاسبه مموآیزشده برنامه‌ها و اعمال روز جاری و بازه‌های خالی موتور برنامه‌ریزی
  const dayBarnameha = useMemo(
    () => barnameha.filter((b) => b.tarikh === selectedDateKey),
    [barnameha, selectedDateKey]
  );
  const dayAmalha = useMemo(
    () => amalha.filter((a) => a.tarikh === selectedDateKey),
    [amalha, selectedDateKey]
  );
  const dayBarnameIdSet = useMemo(
    () => new Set(dayBarnameha.map((b) => b.shenaseBarname)),
    [dayBarnameha]
  );
  // اعمال بدون زمانِ مستقل (اعمال زیرمجموعه برنامه زمان‌دار در تب زمان‌دار نمایش داده می‌شوند)
  const standaloneDayAmalha = useMemo(
    () =>
      dayAmalha.filter(
        (a) => !a.shenaseBarnameMortabet || !dayBarnameIdSet.has(a.shenaseBarnameMortabet)
      ),
    [dayAmalha, dayBarnameIdSet]
  );

  const availableGaps = useMemo(() => {
    return MotorBarnamehRizi.mohasebeBazehayeKhali(dayBarnameha, '05:00', '23:30');
  }, [dayBarnameha]);

  // نگاشت شناسه وظیفه به آبجکت وظیفه برای دسترسی سریع با پیچیدگی O(1)
  const vazifeMap = useMemo(() => {
    const map = new Map<string, Vazife>();
    vazayef.forEach((v) => map.set(v.shenasehVazife, v));
    return map;
  }, [vazayef]);

  const statusNoteBarname = useMemo(
    () =>
      statusNoteTarget?.kind === 'barname'
        ? barnameha.find((b) => b.shenaseBarname === statusNoteTarget.id) || null
        : null,
    [statusNoteTarget, barnameha]
  );

  const statusNoteReplacementTask = useMemo(
    () =>
      statusNoteBarname?.shenasehVazifeJaygozin
        ? vazifeMap.get(statusNoteBarname.shenasehVazifeJaygozin) || null
        : null,
    [statusNoteBarname, vazifeMap]
  );

  // همگام‌سازی وضعیت‌های تعاملی روایت‌ها با حافظه مرورگر
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STORIES_USER, JSON.stringify(userStories));
    } catch {}
  }, [userStories]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STORIES_SEEN, JSON.stringify(seenStoryIds));
    } catch {}
  }, [seenStoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STORIES_BOOKMARKED, JSON.stringify(bookmarkedStoryIds));
    } catch {}
  }, [bookmarkedStoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STORIES_MY, JSON.stringify(myStoryIds));
    } catch {}
  }, [myStoryIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_STORIES_ISSUES, JSON.stringify(myIssueIds));
    } catch {}
  }, [myIssueIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_FOLLOWED_RAVIS, JSON.stringify(followedRaviIds));
    } catch {}
  }, [followedRaviIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_MY_MASAJED, JSON.stringify(myMasajed));
    } catch {}
  }, [myMasajed]);

  const seenStoryIdSet = useMemo(() => new Set(seenStoryIds), [seenStoryIds]);
  const bookmarkedStoryIdSet = useMemo(() => new Set(bookmarkedStoryIds), [bookmarkedStoryIds]);
  const myStoryIdSet = useMemo(() => new Set(myStoryIds), [myStoryIds]);
  const myIssueIdSet = useMemo(() => new Set(myIssueIds), [myIssueIds]);
  const followedRaviIdSet = useMemo(() => new Set(followedRaviIds), [followedRaviIds]);

  const followedRavisList = useMemo(() => {
    const raviInfoMap = new Map<string, { name: string; avatarSrc?: string }>();
    revayatha.forEach((story) => {
      if (story.shenaseRavi && !raviInfoMap.has(story.shenaseRavi)) {
        raviInfoMap.set(story.shenaseRavi, {
          name: story.raviName,
          avatarSrc: story.raviAvatar,
        });
      }
    });
    return followedRaviIds
      .map((id) => {
        const info = raviInfoMap.get(id);
        return {
          id,
          name: info?.name || id,
          avatarSrc: info?.avatarSrc,
        };
      })
      .filter((r) => Boolean(r.name));
  }, [followedRaviIds, revayatha]);

  const storySourceFilterConfig = useMemo(
    () =>
      getStorySourceFilterConfig(
        storyCategory,
        currentUser,
        myMasajed,
        followedRavisList,
        revayatha
      ),
    [storyCategory, currentUser, myMasajed, followedRavisList, revayatha]
  );

  // محاسبه تعداد روایت‌های جدید/خوانده‌نشده برای نشان نوتیف کنار هر دسته در هدر
  const storyUnreadCounts = useMemo<Partial<Record<StoryCategory, number>>>(() => {
    const counts: Partial<Record<StoryCategory, number>> = {};
    revayatha.forEach((story) => {
      if (!seenStoryIdSet.has(story.shenaseRevayat)) {
        counts[story.category] = (counts[story.category] || 0) + 1;
      }
    });
    return counts;
  }, [revayatha, seenStoryIdSet]);

  // کار ثابت و وضعیت قفل بخش روایت‌ها (فقط در بازه زمانی برنامه‌ریزی‌شده امروز برای «در طلب و جستجوی روایت» باز است)
  const storySearchVazife = useMemo(
    () =>
      vazayef.find((v) => v.shenasehVazife === STORY_SEARCH_TASK_ID) ||
      DEFAULT_STORY_SEARCH_VAZIFE,
    [vazayef]
  );

  const todayStorySearchBars = useMemo(
    () =>
      barnameha
        .filter(
          (b) =>
            b.tarikh === todayKey &&
            b.shenaseVazife === STORY_SEARCH_TASK_ID &&
            !b.radShode
        )
        .sort((a, b) => parseTimeToMinutes(a.saatAnjam) - parseTimeToMinutes(b.saatAnjam)),
    [barnameha, todayKey]
  );

  const isStorySearchActiveNow = useMemo(
    () =>
      todayStorySearchBars.some((b) => {
        const startMin = parseTimeToMinutes(b.saatAnjam);
        const endMin = parseTimeToMinutes(b.saatPayan);
        return currentMinutesOfDay >= startMin && currentMinutesOfDay < endMin;
      }),
    [todayStorySearchBars, currentMinutesOfDay]
  );

  // فهرست روایت‌های فیلترشده بر اساس دسته فعال، منبع/توصیه‌کننده، عرصه‌های انتخابی و جنس روایت
  const filteredStories = useMemo(() => {
    return revayatha.filter((story) => {
      if (storyCategory === 'followers') {
        const isOwnStoryInFollowers =
          story.category === 'followers' && story.shenaseRavi === 'karbar-1';
        if (!isOwnStoryInFollowers && !followedRaviIdSet.has(story.shenaseRavi)) {
          return false;
        }
      } else if (story.category !== storyCategory) {
        return false;
      }

      if (selectedStorySources.length > 0) {
        const directMatch =
          selectedStorySources.includes(story.shenaseRavi) ||
          Boolean(story.recommendedById && selectedStorySources.includes(story.recommendedById));
        const customMasjedMatch =
          story.category === 'masajed' &&
          myMasajed.some(
            (m) =>
              selectedStorySources.includes(m.id) &&
              (story.recommendedById === 'src-masjed-local' ||
                story.raviName.includes(m.namMasjed.replace(/^مسجد\s+/, '')))
          );
        if (!directMatch && !customMasjedMatch) {
          return false;
        }
      }

      if (
        selectedStoryArsehs.length > 0 &&
        !selectedStoryArsehs.some((a) => story.arseh === a || story.arsehHa.includes(a))
      ) {
        return false;
      }
      if (
        selectedStoryGenres.length > 0 &&
        !selectedStoryGenres.includes(story.jenseRevayat)
      ) {
        return false;
      }
      return true;
    });
  }, [
    revayatha,
    storyCategory,
    followedRaviIdSet,
    selectedStorySources,
    myMasajed,
    selectedStoryArsehs,
    selectedStoryGenres,
  ]);

  const handleToggleStorySource = (sourceId: string | 'all') => {
    if (sourceId === 'all') {
      setSelectedStorySources([]);
      return;
    }
    setSelectedStorySources((prev) =>
      prev.includes(sourceId) ? prev.filter((item) => item !== sourceId) : [...prev, sourceId]
    );
  };

  const handleToggleStoryArseh = (arseh: Arseh | 'all') => {
    if (arseh === 'all') {
      setSelectedStoryArsehs([]);
      return;
    }
    setSelectedStoryArsehs((prev) =>
      prev.includes(arseh) ? prev.filter((item) => item !== arseh) : [...prev, arseh]
    );
  };

  const handleToggleStoryGenre = (genre: JenseRevayatType | 'all') => {
    if (genre === 'all') {
      setSelectedStoryGenres([]);
      return;
    }
    setSelectedStoryGenres((prev) =>
      prev.includes(genre) ? prev.filter((item) => item !== genre) : [...prev, genre]
    );
  };

  const handleOpenStory = (story: Revayat) => {
    setStoryFilterDropdownMode('none');
    setActiveStoryForReader(story);
    setSeenStoryIds((prev) =>
      prev.includes(story.shenaseRevayat) ? prev : [...prev, story.shenaseRevayat]
    );
  };

  const handleToggleStoryBookmark = (storyId: string) => {
    setBookmarkedStoryIds((prev) => {
      const exists = prev.includes(storyId);
      showToast(exists ? 'نشان روایت برداشته شد' : 'روایت نشان شد');
      return exists ? prev.filter((id) => id !== storyId) : [...prev, storyId];
    });
  };

  const handleToggleMyStory = (storyId: string) => {
    setMyStoryIds((prev) => {
      const exists = prev.includes(storyId);
      showToast(
        exists ? 'از فهرست «روایت‌های من» خارج شد' : 'به عنوان «روایت من» انتخاب شد'
      );
      return exists ? prev.filter((id) => id !== storyId) : [...prev, storyId];
    });
  };

  const handleToggleMyIssue = (storyId: string) => {
    setMyIssueIds((prev) => {
      const exists = prev.includes(storyId);
      showToast(
        exists ? 'از فهرست «مسئله‌های من» خارج شد' : 'به عنوان «مسئله من» انتخاب شد'
      );
      return exists ? prev.filter((id) => id !== storyId) : [...prev, storyId];
    });
  };

  const handleToggleFollowRavi = (raviId: string, raviName: string) => {
    setFollowedRaviIds((prev) => {
      const exists = prev.includes(raviId);
      showToast(
        exists
          ? `«${raviName}» از فهرست دنبال‌شده‌ها خارج شد`
          : `«${raviName}» دنبال شد و در بخش دنبال‌کنندگان نمایش داده می‌شود`
      );
      return exists ? prev.filter((id) => id !== raviId) : [...prev, raviId];
    });
  };

  const handleSaveNewStory = (newStory: Revayat) => {
    setUserStories((prev) => [newStory, ...prev]);
    setStoryCategory(newStory.category);
    showToast('روایت جدید با موفقیت ثبت شد');
  };

  const handleAddMasjed = (item: Omit<KarbarMasjedItem, 'id'>) => {
    const exists = myMasajed.some((m) => m.namMasjed === item.namMasjed);
    if (exists) {
      showToast('این مسجد قبلاً در فهرست مسجدهای شما ثبت شده است');
      return;
    }
    const newItem: KarbarMasjedItem = {
      ...item,
      id: `masjed-${Date.now()}`,
    };
    setMyMasajed((prev) => [...prev, newItem]);
    showToast(`«${newItem.namMasjed}» به مسجدهای شما اضافه شد`);
  };

  const handleRemoveMasjed = (id: string) => {
    setMyMasajed((prev) => prev.filter((m) => m.id !== id));
    setSelectedStorySources((prev) => prev.filter((srcId) => srcId !== id));
    showToast('مسجد از فهرست شما حذف شد');
  };

  // 5. Actions / Handlers
  const resolveParentBarnameIdForDate = (parentBarnameId: string | undefined, dateKey: string): string | undefined => {
    if (!parentBarnameId) return undefined;
    const refBarname = barnameha.find((b) => b.shenaseBarname === parentBarnameId);
    if (!refBarname) return undefined;
    if (refBarname.tarikh === dateKey) return refBarname.shenaseBarname;
    const siblingOnDate = barnameha.find(
      (b) =>
        b.tarikh === dateKey &&
        b.shenaseVazife === refBarname.shenaseVazife &&
        b.saatAnjam === refBarname.saatAnjam
    );
    return siblingOnDate?.shenaseBarname;
  };

  const handleSaveVazife = (
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions?: {
      addToSchedule: boolean;
      dateKey: string;
      dateTitle: string;
      targetDates?: { dateKey: string; dateTitle: string }[];
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      parentBarnameId?: string;
    }
  ): Vazife => {
    const newId = `v-${Date.now()}`;
    const newVazife: Vazife = {
      ...vazifeData,
      shenasehVazife: newId,
      zamanEijad: new Date().toISOString(),
    };

    setVazayef((prev) => [newVazife, ...prev]);

    if (scheduleOptions && scheduleOptions.addToSchedule) {
      const dates =
        scheduleOptions.targetDates && scheduleOptions.targetDates.length > 0
          ? scheduleOptions.targetDates
          : [
              {
                dateKey: scheduleOptions.dateKey || selectedDateKey,
                dateTitle: scheduleOptions.dateTitle || selectedDateTitle,
              },
            ];

      if (newVazife.sabet) {
        const newItems: Barname[] = dates.map((d, idx) => ({
          shenaseBarname: `b-${Date.now()}-${idx}`,
          shenaseVazife: newId,
          tarikh: d.dateKey,
          tarikhOnvan: d.dateTitle,
          saatAnjam: scheduleOptions.startTime || '08:00',
          saatPayan: scheduleOptions.endTime || '08:30',
          mizanZamanEjra: scheduleOptions.durationMinutes || 30,
          anjamShode: false,
        }));
        setBarnameha((prev) => [...prev, ...newItems]);
        showToast(
          dates.length > 1
            ? `کار جدید ذخیره و در ${toPersianDigits(dates.length)} روز برنامه زمان‌بندی شد`
            : 'کار جدید ذخیره شد و در برنامه زمان‌بندی گردید'
        );
      } else {
        const newItems: Amal[] = dates.map((d, idx) => ({
          shenaseAmal: `a-${Date.now()}-${idx}`,
          shenaseVazife: newId,
          tarikh: d.dateKey,
          tarikhOnvan: d.dateTitle,
          anjamShode: false,
          shenaseBarnameMortabet: resolveParentBarnameIdForDate(
            scheduleOptions.parentBarnameId,
            d.dateKey
          ),
        }));
        setAmalha((prev) => [...prev, ...newItems]);
        showToast(
          dates.length > 1
            ? `عمل روزانه در ${toPersianDigits(dates.length)} روز برنامه افزوده شد`
            : 'عمل روزانه به برنامه اعمال افزوده گردید'
        );
      }
    } else {
      showToast('کار و وظیفه جدید ثبت شد؛ اکنون می‌توانید به برنامه اضافه کنید');
    }

    return newVazife;
  };

  const handleUpdateVazife = (
    vazifeId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>
  ): Vazife | undefined => {
    const prevVazife = vazayef.find((v) => v.shenasehVazife === vazifeId);
    const typeChanged = prevVazife ? prevVazife.sabet !== vazifeData.sabet : false;
    let updated: Vazife | undefined;
    setVazayef((prev) =>
      ensureSystemTasksInVazayef(
        prev.map((v) => {
          if (v.shenasehVazife === vazifeId) {
            updated = { ...v, ...vazifeData };
            return updated;
          }
          return v;
        })
      )
    );

    if (typeChanged) {
      const deletedBarnameIds = new Set(
        barnameha.filter((b) => b.shenaseVazife === vazifeId).map((b) => b.shenaseBarname)
      );
      setBarnameha((prev) =>
        prev
          .filter((b) => b.shenaseVazife !== vazifeId)
          .map((b) =>
            !vazifeData.sabet && b.shenasehVazifeJaygozin === vazifeId
              ? { ...b, shenasehVazifeJaygozin: undefined }
              : b
          )
      );
      setAmalha((prev) =>
        prev.filter(
          (a) =>
            a.shenaseVazife !== vazifeId &&
            !(a.shenaseBarnameMortabet && deletedBarnameIds.has(a.shenaseBarnameMortabet))
        )
      );
      showToast('نوع کار تغییر کرد و برنامه‌های قبلی آن حذف شدند');
    } else {
      showToast('تغییرات کار و وظیفه ذخیره شد');
    }
    return updated;
  };

  const handleAddExistingToSchedule = (
    vazifeId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: {
      dateKey: string;
      dateTitle: string;
      targetDates?: { dateKey: string; dateTitle: string }[];
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      parentBarnameId?: string;
    }
  ) => {
    const dur = scheduleOptions.durationMinutes || vazifeData.mizanZamanEjra || 30;
    setVazayef((prev) =>
      ensureSystemTasksInVazayef(
        prev.map((v) =>
          v.shenasehVazife === vazifeId
            ? {
                ...v,
                ...vazifeData,
                mizanZamanEjra: vazifeData.sabet ? dur : undefined,
              }
            : v
        )
      )
    );

    const dates =
      scheduleOptions.targetDates && scheduleOptions.targetDates.length > 0
        ? scheduleOptions.targetDates
        : [
            {
              dateKey: scheduleOptions.dateKey || selectedDateKey,
              dateTitle: scheduleOptions.dateTitle || selectedDateTitle,
            },
          ];

    if (vazifeData.sabet) {
      const sTime = scheduleOptions.startTime || '08:00';
      const eTime = scheduleOptions.endTime || '08:30';
      const toAdd: Barname[] = [];

      dates.forEach((d, idx) => {
        const already = barnameha.some(
          (b) =>
            b.shenaseVazife === vazifeId &&
            b.tarikh === d.dateKey &&
            b.saatAnjam === sTime
        );
        if (!already) {
          toAdd.push({
            shenaseBarname: `b-${Date.now()}-${idx}`,
            shenaseVazife: vazifeId,
            tarikh: d.dateKey,
            tarikhOnvan: d.dateTitle,
            saatAnjam: sTime,
            saatPayan: eTime,
            mizanZamanEjra: dur,
            anjamShode: false,
          });
        }
      });

      if (toAdd.length === 0) {
        showToast('این کار قبلاً در همین ساعت و روزها در برنامه ثبت شده است');
        return;
      }

      setBarnameha((prev) => [...prev, ...toAdd]);
      showToast(
        toAdd.length > 1
          ? `«${vazifeData.onvan}» در ساعت ${toPersianDigits(sTime)} به ${toPersianDigits(toAdd.length)} روز هفته اضافه شد`
          : `«${vazifeData.onvan}» در ساعت ${toPersianDigits(sTime)} به برنامه ${toAdd[0].tarikhOnvan} اضافه شد`
      );
    } else {
      const toAdd: Amal[] = [];
      dates.forEach((d, idx) => {
        const already = amalha.some(
          (a) => a.shenaseVazife === vazifeId && a.tarikh === d.dateKey
        );
        if (!already) {
          toAdd.push({
            shenaseAmal: `a-${Date.now()}-${idx}`,
            shenaseVazife: vazifeId,
            tarikh: d.dateKey,
            tarikhOnvan: d.dateTitle,
            anjamShode: false,
            shenaseBarnameMortabet: resolveParentBarnameIdForDate(
              scheduleOptions.parentBarnameId,
              d.dateKey
            ),
          });
        }
      });

      if (toAdd.length === 0) {
        showToast('این عمل قبلاً در روزهای انتخاب‌شده ثبت شده است');
        return;
      }

      setAmalha((prev) => [...prev, ...toAdd]);
      showToast(
        toAdd.length > 1
          ? `«${vazifeData.onvan}» به اعمال ${toPersianDigits(toAdd.length)} روز هفته اضافه شد`
          : `«${vazifeData.onvan}» به اعمال ${toAdd[0].tarikhOnvan} اضافه شد`
      );
    }
  };

  // ویرایش برنامه زمان‌دار انتخاب‌شده در بخش برنامه‌ریزی
  const handleUpdateScheduledBarname = (
    barnameId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: {
      dateKey: string;
      dateTitle: string;
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      parentBarnameId?: string;
    }
  ) => {
    const existing = barnameha.find((b) => b.shenaseBarname === barnameId);
    if (!existing) return;

    const nextDateKey = scheduleOptions.dateKey || existing.tarikh;
    const nextDateTitle = scheduleOptions.dateTitle || existing.tarikhOnvan;
    const dur = scheduleOptions.durationMinutes || existing.mizanZamanEjra;

    setVazayef((prev) =>
      prev.map((v) =>
        v.shenasehVazife === existing.shenaseVazife
          ? {
              ...v,
              ...vazifeData,
              mizanZamanEjra: vazifeData.sabet ? dur : undefined,
            }
          : v
      )
    );

    if (vazifeData.sabet) {
      const sTime = scheduleOptions.startTime || existing.saatAnjam;
      const eTime = scheduleOptions.endTime || existing.saatPayan;
      setBarnameha((prev) =>
        prev.map((b) =>
          b.shenaseBarname === barnameId
            ? {
                ...b,
                tarikh: nextDateKey,
                tarikhOnvan: nextDateTitle,
                saatAnjam: sTime,
                saatPayan: eTime,
                mizanZamanEjra: dur,
              }
            : b
        )
      );
      if (nextDateKey !== existing.tarikh) {
        setAmalha((prev) =>
          prev.map((a) =>
            a.shenaseBarnameMortabet === barnameId
              ? { ...a, shenaseBarnameMortabet: undefined }
              : a
          )
        );
      }
    } else {
      setBarnameha((prev) => prev.filter((b) => b.shenaseBarname !== barnameId));
      setAmalha((prev) => [
        ...prev.map((a) =>
          a.shenaseBarnameMortabet === barnameId
            ? { ...a, shenaseBarnameMortabet: undefined }
            : a
        ),
        {
          shenaseAmal: `a-${Date.now()}`,
          shenaseVazife: existing.shenaseVazife,
          tarikh: nextDateKey,
          tarikhOnvan: nextDateTitle,
          anjamShode: existing.anjamShode,
          tozihatVazeiyat: existing.tozihatVazeiyat,
          shenaseBarnameMortabet: resolveParentBarnameIdForDate(
            scheduleOptions.parentBarnameId,
            nextDateKey
          ),
        },
      ]);
    }
    showToast('تغییرات برنامه ذخیره شد');
  };

  // ویرایش عمل بدون زمان انتخاب‌شده در بخش برنامه‌ریزی
  const handleUpdateScheduledAmal = (
    amalId: string,
    vazifeData: Omit<Vazife, 'shenasehVazife' | 'zamanEijad'>,
    scheduleOptions: {
      dateKey: string;
      dateTitle: string;
      startTime?: string;
      endTime?: string;
      durationMinutes?: number;
      parentBarnameId?: string;
    }
  ) => {
    const existing = amalha.find((a) => a.shenaseAmal === amalId);
    if (!existing) return;

    const dur = scheduleOptions.durationMinutes || vazifeData.mizanZamanEjra || 30;
    setVazayef((prev) =>
      prev.map((v) =>
        v.shenasehVazife === existing.shenaseVazife
          ? {
              ...v,
              ...vazifeData,
              mizanZamanEjra: vazifeData.sabet ? dur : undefined,
            }
          : v
      )
    );

    const nextDateKey = scheduleOptions.dateKey || existing.tarikh;
    const nextDateTitle = scheduleOptions.dateTitle || existing.tarikhOnvan;

    if (!vazifeData.sabet) {
      const nextParentId = resolveParentBarnameIdForDate(
        scheduleOptions.parentBarnameId,
        nextDateKey
      );
      setAmalha((prev) =>
        prev.map((a) =>
          a.shenaseAmal === amalId
            ? {
                ...a,
                tarikh: nextDateKey,
                tarikhOnvan: nextDateTitle,
                shenaseBarnameMortabet: nextParentId,
              }
            : a
        )
      );
    } else {
      setAmalha((prev) => prev.filter((a) => a.shenaseAmal !== amalId));
      setBarnameha((prev) => [
        ...prev,
        {
          shenaseBarname: `b-${Date.now()}`,
          shenaseVazife: existing.shenaseVazife,
          tarikh: nextDateKey,
          tarikhOnvan: nextDateTitle,
          saatAnjam: scheduleOptions.startTime || '08:00',
          saatPayan: scheduleOptions.endTime || '08:30',
          mizanZamanEjra: dur,
          anjamShode: existing.anjamShode,
          tozihatVazeiyat: existing.tozihatVazeiyat,
        },
      ]);
    }
    showToast('تغییرات برنامه ذخیره شد');
  };

  // حذف کامل کار و وظیفه به همراه تمام برنامه‌ها، کارهای بدون زمان زیرمجموعه، جایگزینی‌ها و محاسبه‌های مرتبط
  const handleDeleteVazife = (vazifeId: string) => {
    if (vazifeId === STORY_SEARCH_TASK_ID) {
      showToast('کار ثابت «در طلب و جستجوی روایت» قابل حذف نیست');
      return;
    }
    const deletedBarnameIds = new Set(
      barnameha.filter((b) => b.shenaseVazife === vazifeId).map((b) => b.shenaseBarname)
    );
    setVazayef((prev) => prev.filter((v) => v.shenasehVazife !== vazifeId));
    setBarnameha((prev) =>
      prev
        .filter((b) => b.shenaseVazife !== vazifeId)
        .map((b) =>
          b.shenasehVazifeJaygozin === vazifeId
            ? { ...b, shenasehVazifeJaygozin: undefined }
            : b
        )
    );
    setAmalha((prev) =>
      prev.filter(
        (a) =>
          a.shenaseVazife !== vazifeId &&
          !(a.shenaseBarnameMortabet && deletedBarnameIds.has(a.shenaseBarnameMortabet))
      )
    );
    showToast('کار و تمامی برنامه‌ها و داده‌های مرتبط با آن حذف گردید');
  };

  // باز کردن پنجره ثبت توضیحات وضعیت «محاسبه» برای برنامه یا عمل
  const openStatusNoteForBarname = (barname: Barname, vazife?: Vazife) => {
    clearStatusModalTimer();
    const v = vazife || vazifeMap.get(barname.shenaseVazife);
    setStatusNoteTarget({
      kind: 'barname',
      id: barname.shenaseBarname,
      katibehColor: getArsehColor(v?.arsehKar, isDarkMode),
      initialNote: barname.tozihatVazeiyat || '',
    });
  };

  const openStatusNoteForAmal = (amal: Amal, vazife?: Vazife) => {
    clearStatusModalTimer();
    const v = vazife || vazifeMap.get(amal.shenaseVazife);
    setStatusNoteTarget({
      kind: 'amal',
      id: amal.shenaseAmal,
      katibehColor: getArsehColor(v?.arsehKar, isDarkMode),
      initialNote: amal.tozihatVazeiyat || '',
    });
  };

  const handleToggleBarnameComplete = (barnameId: string) => {
    clearStatusModalTimer();
    const target = barnameha.find((b) => b.shenaseBarname === barnameId);
    if (!target) return;
    const nextDone = !target.anjamShode;
    setBarnameha((prev) =>
      prev.map((b) =>
        b.shenaseBarname === barnameId
          ? {
              ...b,
              anjamShode: nextDone,
              radShode: nextDone ? false : b.radShode,
            }
          : b
      )
    );
    if (nextDone) {
      openStatusNoteForBarname(target);
    }
  };

  const handleToggleBarnameSkip = (barnameId: string) => {
    clearStatusModalTimer();
    const target = barnameha.find((b) => b.shenaseBarname === barnameId);
    if (!target) return;
    const nextSkip = !target.radShode;
    setBarnameha((prev) =>
      prev.map((b) =>
        b.shenaseBarname === barnameId
          ? {
              ...b,
              radShode: nextSkip,
              anjamShode: nextSkip ? false : b.anjamShode,
            }
          : b
      )
    );
    if (nextSkip) {
      openStatusNoteForBarname(target);
    }
  };

  // چرخه سه‌حالته اعمال بدون زمان: تیک‌نخورده ← تیک مثبت ✓ (تأخیر ۱.۵ ثانیه‌ای پنجره محاسبه) ← ضربدر ✕ ← تیک‌نخورده
  const handleToggleAmalComplete = (amalId: string) => {
    clearStatusModalTimer();
    const target = amalha.find((a) => a.shenaseAmal === amalId);
    if (!target) return;

    if (!target.anjamShode && !target.radShode) {
      setAmalha((prev) =>
        prev.map((a) =>
          a.shenaseAmal === amalId ? { ...a, anjamShode: true, radShode: false } : a
        )
      );
      statusModalTimerRef.current = window.setTimeout(() => {
        statusModalTimerRef.current = null;
        openStatusNoteForAmal(target);
      }, 1500);
    } else if (target.anjamShode) {
      setAmalha((prev) =>
        prev.map((a) =>
          a.shenaseAmal === amalId ? { ...a, anjamShode: false, radShode: true } : a
        )
      );
      statusModalTimerRef.current = window.setTimeout(() => {
        statusModalTimerRef.current = null;
        openStatusNoteForAmal(target);
      }, 950);
    } else {
      setAmalha((prev) =>
        prev.map((a) =>
          a.shenaseAmal === amalId ? { ...a, anjamShode: false, radShode: false } : a
        )
      );
    }
  };

  const assignReplacementTask = (barnameId: string, vazifeId: string) => {
    const target = barnameha.find((b) => b.shenaseBarname === barnameId);
    setBarnameha((prev) =>
      prev.map((b) =>
        b.shenaseBarname === barnameId
          ? {
              ...b,
              radShode: true,
              anjamShode: false,
              shenasehVazifeJaygozin: vazifeId,
            }
          : b
      )
    );
    setPendingReplacementTarget(null);
    setIsCreateModalOpen(false);
    setEditingVazifeForModal(null);
    setEditingBarnameForScheduleModal(null);
    setEditingAmalForScheduleModal(null);
    setFocusScheduleInModal(false);
    pushNavSnapshot();
    setStoryFilterDropdownMode('none');
    setMainTab('planning');
    setPlanningSubTabSabet(true);
    if (target) {
      setSelectedDateKey(target.tarikh);
      setSelectedDateTitle(target.tarikhOnvan);
      openStatusNoteForBarname({
        ...target,
        radShode: true,
        anjamShode: false,
        shenasehVazifeJaygozin: vazifeId,
      });
    }
    setHighlightedSearchKey(`barname-${barnameId}`);
    showToast('کار جایگزین در برنامه ثبت شد');
  };

  const clearReplacementTask = (barnameId: string) => {
    setBarnameha((prev) =>
      prev.map((b) =>
        b.shenaseBarname === barnameId ? { ...b, shenasehVazifeJaygozin: undefined } : b
      )
    );
    showToast('کار جایگزین حذف شد');
  };

  const handleSaveStatusNote = (note?: string) => {
    if (!statusNoteTarget) return;
    if (statusNoteTarget.kind === 'barname') {
      setBarnameha((prev) =>
        prev.map((b) =>
          b.shenaseBarname === statusNoteTarget.id ? { ...b, tozihatVazeiyat: note } : b
        )
      );
    } else {
      setAmalha((prev) =>
        prev.map((a) =>
          a.shenaseAmal === statusNoteTarget.id ? { ...a, tozihatVazeiyat: note } : a
        )
      );
    }
  };

  // Goal CRUD handlers
  const handleSaveHadaf = (goalData: Omit<Hadaf, 'shenasehHadaf' | 'zamanEijad'>): Hadaf => {
    const newGoal: Hadaf = {
      ...goalData,
      shenasehHadaf: `h-${Date.now()}`,
      zamanEijad: new Date().toISOString(),
    };
    setAhdaf((prev) => [newGoal, ...prev]);
    showToast('هدف جدید با موفقیت ایجاد شد');
    return newGoal;
  };

  const handleUpdateHadaf = (
    goalId: string,
    goalData: Omit<Hadaf, 'shenasehHadaf' | 'zamanEijad'>
  ): Hadaf | undefined => {
    let updated: Hadaf | undefined;
    setAhdaf((prev) =>
      prev.map((h) => {
        if (h.shenasehHadaf === goalId) {
          updated = { ...h, ...goalData };
          return updated;
        }
        return h;
      })
    );
    showToast('تغییرات هدف ذخیره شد');
    return updated;
  };

  const handleDeleteHadaf = (goalId: string) => {
    setAhdaf((prev) => prev.filter((h) => h.shenasehHadaf !== goalId));
    showToast('هدف با موفقیت حذف شد');
  };

  const handleToggleHadafAchieved = (goalId: string) => {
    setAhdaf((prev) =>
      prev.map((h) =>
        h.shenasehHadaf === goalId
          ? {
              ...h,
              tahaqoqYafte: !h.tahaqoqYafte,
              meghdarPishraft: !h.tahaqoqYafte ? 100 : h.meghdarPishraft === 100 ? 75 : h.meghdarPishraft,
            }
          : h
      )
    );
  };

  const handleUpdateHadafProgress = (goalId: string, progress: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(progress)));
    setAhdaf((prev) =>
      prev.map((h) =>
        h.shenasehHadaf === goalId
          ? {
              ...h,
              meghdarPishraft: clamped,
              tahaqoqYafte: clamped >= 100,
            }
          : h
      )
    );
  };

  const confirmBatchDeleteTasks = () => {
    if (!pendingBatchTaskDeleteIds || pendingBatchTaskDeleteIds.length === 0) return;
    const safeDeleteIds = pendingBatchTaskDeleteIds.filter((id) => id !== STORY_SEARCH_TASK_ID);
    if (safeDeleteIds.length === 0) {
      showToast('کار ثابت «در طلب و جستجوی روایت» قابل حذف نیست');
      setPendingBatchTaskDeleteIds(null);
      clearSelection();
      return;
    }
    const idSet = new Set(safeDeleteIds);
    const deletedBarnameIds = new Set(
      barnameha.filter((b) => idSet.has(b.shenaseVazife)).map((b) => b.shenaseBarname)
    );
    setVazayef((prev) => prev.filter((v) => !idSet.has(v.shenasehVazife)));
    setBarnameha((prev) =>
      prev
        .filter((b) => !idSet.has(b.shenaseVazife))
        .map((b) =>
          b.shenasehVazifeJaygozin && idSet.has(b.shenasehVazifeJaygozin)
            ? { ...b, shenasehVazifeJaygozin: undefined }
            : b
        )
    );
    setAmalha((prev) =>
      prev.filter(
        (a) =>
          !idSet.has(a.shenaseVazife) &&
          !(a.shenaseBarnameMortabet && deletedBarnameIds.has(a.shenaseBarnameMortabet))
      )
    );
    showToast(`${toPersianDigits(safeDeleteIds.length)} کار و تمام داده‌های مرتبط حذف شد`);
    setPendingBatchTaskDeleteIds(null);
    clearSelection();
  };

  const handleBatchDeleteSelected = () => {
    if (selectedItemIds.length === 0 || !selectionContext) return;
    const idSet = new Set(selectedItemIds);

    if (selectionContext === 'goals') {
      setAhdaf((prev) => prev.filter((h) => !idSet.has(h.shenasehHadaf)));
      showToast(`${toPersianDigits(selectedItemIds.length)} هدف حذف شد`);
    } else if (selectionContext === 'tasks') {
      const deletableIds = selectedItemIds.filter((id) => id !== STORY_SEARCH_TASK_ID);
      if (deletableIds.length === 0) {
        showToast('کار ثابت «در طلب و جستجوی روایت» قابل حذف نیست');
        clearSelection();
        return;
      }
      // پیش از حذف گروهی کارها، اخطار حذف آبشاری نمایش داده می‌شود
      setPendingBatchTaskDeleteIds(deletableIds);
      return;
    } else if (selectionContext === 'planning-timed') {
      setBarnameha((prev) => prev.filter((b) => !idSet.has(b.shenaseBarname)));
      setAmalha((prev) =>
        prev.filter(
          (a) => !(a.shenaseBarnameMortabet && idSet.has(a.shenaseBarnameMortabet))
        )
      );
      showToast(`${toPersianDigits(selectedItemIds.length)} برنامه حذف شد`);
    } else if (selectionContext === 'planning-untimed') {
      setAmalha((prev) => prev.filter((a) => !idSet.has(a.shenaseAmal)));
      showToast(`${toPersianDigits(selectedItemIds.length)} عمل از برنامه حذف شد`);
    }
    clearSelection();
  };

  const renderSelectionActionBar = (
    ctx: 'goals' | 'tasks' | 'planning-timed' | 'planning-untimed',
    allVisibleIds: string[]
  ) => {
    if (selectionContext !== ctx) return null;
    const allSelected =
      allVisibleIds.length > 0 && allVisibleIds.every((id) => selectedItemIds.includes(id));

    return (
      <div
        className={`sticky top-0 z-20 mb-1.5 h-[32px] px-2.5 border flex items-center justify-between gap-2 shadow-sm font-rooznameh ${
          isDarkMode
            ? 'bg-[#181f4a] border-[#5b71e6] text-white'
            : 'bg-[#dbe1f6] border-[#1f2275]/40 text-[#1f2275]'
        }`}
        dir="rtl"
      >
        <span className="text-[13px] font-bold leading-none pt-[1px] translate-y-[2px]">
          {toPersianDigits(selectedItemIds.length)} مورد انتخاب‌شده
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedItemIds(allSelected ? [] : allVisibleIds)}
            className={`h-[22px] px-2 text-[12.5px] font-bold border flex items-center gap-1 cursor-pointer ${
              isDarkMode
                ? 'bg-[#0b0e24] border-[#4456b8] text-[#dce3ff]'
                : 'bg-white border-[#1f2275]/30 text-[#1f2275]'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-none translate-y-[2px]">
              {allSelected ? 'لغو همه' : 'انتخاب همه'}
            </span>
          </button>

          <button
            type="button"
            disabled={selectedItemIds.length === 0}
            onClick={handleBatchDeleteSelected}
            className="h-[22px] px-2.5 text-[12.5px] font-bold bg-rose-700 hover:bg-rose-800 disabled:opacity-45 text-white flex items-center gap-1 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" />
            <span className="leading-none translate-y-[2px]">حذف</span>
          </button>

          <button
            type="button"
            onClick={clearSelection}
            className={`w-[22px] h-[22px] flex items-center justify-center border cursor-pointer ${
              isDarkMode
                ? 'bg-[#0b0e24] border-[#4456b8] text-[#dce3ff]'
                : 'bg-white border-[#1f2275]/30 text-[#1f2275]'
            }`}
            title="انصراف"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  // Filter tasks & goals
  const activeSubTabSabet = mainTab === 'tasks' ? tasksSubTabSabet : planningSubTabSabet;

  // ثبت وضعیت فعلی در پشته بازگشت برای پشتیبانی کامل از دکمه بازگشت سخت‌افزاری گوشی
  const pushNavSnapshot = () => {
    const snap = {
      mainTab,
      goalsHorizon,
      tasksSubTabSabet,
      planningSubTabSabet,
      storyCategory,
    };
    const stack = navHistoryRef.current;
    const last = stack[stack.length - 1];
    if (
      last &&
      last.mainTab === snap.mainTab &&
      last.goalsHorizon === snap.goalsHorizon &&
      last.tasksSubTabSabet === snap.tasksSubTabSabet &&
      last.planningSubTabSabet === snap.planningSubTabSabet &&
      last.storyCategory === snap.storyCategory
    ) {
      return;
    }
    stack.push(snap);
    if (stack.length > 40) {
      stack.shift();
    }
  };

  backHandlerRef.current = () => {
    const rearmGuard = () => {
      try {
        window.history.pushState({ harekatGuard: true }, '');
      } catch {}
    };

    if (pendingBatchTaskDeleteIds && pendingBatchTaskDeleteIds.length > 0) {
      setPendingBatchTaskDeleteIds(null);
      rearmGuard();
      return;
    }
    if (statusNoteTarget) {
      setStatusNoteTarget(null);
      rearmGuard();
      return;
    }
    if (isInstallModalOpen) {
      setIsInstallModalOpen(false);
      rearmGuard();
      return;
    }
    if (isPlanningRangeModalOpen) {
      setIsPlanningRangeModalOpen(false);
      rearmGuard();
      return;
    }
    if (isSearchOpen) {
      setIsSearchOpen(false);
      rearmGuard();
      return;
    }
    if (isMyMasajedModalOpen) {
      setIsMyMasajedModalOpen(false);
      rearmGuard();
      return;
    }
    if (isCreateStoryModalOpen) {
      setIsCreateStoryModalOpen(false);
      rearmGuard();
      return;
    }
    if (activeStoryForReader) {
      setActiveStoryForReader(null);
      rearmGuard();
      return;
    }
    if (isCreateModalOpen) {
      setIsCreateModalOpen(false);
      setEditingVazifeForModal(null);
      setEditingBarnameForScheduleModal(null);
      setEditingAmalForScheduleModal(null);
      setFocusScheduleInModal(false);
      setPendingGapSlot(null);
      rearmGuard();
      return;
    }
    if (isGoalModalOpen) {
      setIsGoalModalOpen(false);
      setEditingHadafForModal(null);
      rearmGuard();
      return;
    }
    if (storyFilterDropdownMode !== 'none') {
      setStoryFilterDropdownMode('none');
      rearmGuard();
      return;
    }
    if (selectionContext !== null) {
      clearSelection();
      rearmGuard();
      return;
    }
    if (pendingReplacementTarget) {
      setPendingReplacementTarget(null);
      rearmGuard();
      return;
    }
    if (pendingGapSlot) {
      setPendingGapSlot(null);
      rearmGuard();
      return;
    }

    const prev = navHistoryRef.current.pop();
    if (prev) {
      setStoryFilterDropdownMode('none');
      setMainTab(prev.mainTab);
      setGoalsHorizon(prev.goalsHorizon);
      setTasksSubTabSabet(prev.tasksSubTabSabet);
      setPlanningSubTabSabet(prev.planningSubTabSabet);
      setStoryCategory(prev.storyCategory);
      rearmGuard();
      return;
    }

    if (mainTab !== 'goals' || goalsHorizon !== 'all') {
      setStoryFilterDropdownMode('none');
      setMainTab('goals');
      setGoalsHorizon('all');
      rearmGuard();
      return;
    }

    const now = Date.now();
    if (now - lastRootBackAtRef.current > 2000) {
      lastRootBackAtRef.current = now;
      showToast('برای خروج از برنامه، دکمه بازگشت را دوباره بزنید');
      rearmGuard();
    }
  };

  // مدیریت دکمه بازگشت گوشی (Android/Browser popstate) برای بازگشت مرحله‌ای درون برنامه
  useEffect(() => {
    try {
      if (!window.history.state?.harekatGuard) {
        window.history.replaceState({ ...(window.history.state || {}), harekatRoot: true }, '');
        window.history.pushState({ harekatGuard: true }, '');
      }
    } catch {}

    const handlePopState = () => {
      backHandlerRef.current();
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  const handleSubTabChange = (sabet: boolean) => {
    clearSelection();
    if (mainTab === 'tasks') {
      if (tasksSubTabSabet !== sabet) pushNavSnapshot();
      setTasksSubTabSabet(sabet);
      if (!sabet) setPendingGapSlot(null);
    } else if (mainTab === 'planning') {
      if (planningSubTabSabet !== sabet) pushNavSnapshot();
      setPlanningSubTabSabet(sabet);
    }
  };

  // فیلتر مموآیزشده کارها و اهداف بر اساس زیرتب و عرصه انتخابی
  const filteredTasks = useMemo(
    () =>
      vazayef.filter((v) => {
        if (v.sabet !== tasksSubTabSabet) return false;
        if (selectedArseh !== 'all' && v.arsehKar !== selectedArseh) return false;
        return true;
      }),
    [vazayef, tasksSubTabSabet, selectedArseh]
  );

  const domainFilteredGoals = useMemo(
    () =>
      ahdaf.filter((h) => selectedArseh === 'all' || h.arsehKar === selectedArseh),
    [ahdaf, selectedArseh]
  );

  const filteredGoals = useMemo(
    () =>
      goalsHorizon === 'all'
        ? domainFilteredGoals
        : domainFilteredGoals.filter((h) => h.ofogh === goalsHorizon),
    [domainFilteredGoals, goalsHorizon]
  );

  // محاسبه بازه پیش‌فرض با ساعت کنونی برای کار «در طلب و جستجوی روایت»
  const getStorySearchCurrentWindow = (durationMins?: number) => {
    const now = new Date();
    const dur = Math.max(5, durationMins || 15);
    const nowMin = Math.min(23 * 60 + 59 - dur, now.getHours() * 60 + now.getMinutes());
    const endMin = Math.min(23 * 60 + 59, nowMin + dur);
    return {
      startTime: formatMinutesToTime(nowMin),
      endTime: formatMinutesToTime(endMin),
    };
  };

  // باز کردن مستقیم صفحه زمان‌بندی امروز با ساعت کنونی برای کار ثابت «در طلب و جستجوی روایت»
  const openStorySearchScheduler = () => {
    clearSelection();
    clearStatusModalTimer();
    setStoryFilterDropdownMode('none');

    const hasTodayVisible = planningDates.some((d) => d.key === todayKey);
    if (!hasTodayVisible) {
      setPlanningRanges((prev) => upsertPlanningRange(prev, todayKey, todayKey).ranges);
    }
    const todayLabel = jalaliKeyToWeekDayItem(todayKey).label;
    setSelectedDateKey(todayKey);
    setSelectedDateTitle(todayLabel);

    const win = getStorySearchCurrentWindow(storySearchVazife.mizanZamanEjra);

    setEditingVazifeForModal(storySearchVazife);
    setEditingBarnameForScheduleModal(null);
    setEditingAmalForScheduleModal(null);
    setFocusScheduleInModal(true);
    setCreateInitialStartTime(win.startTime);
    setCreateInitialEndTime(win.endTime);
    setIsCreateModalOpen(true);
  };

  const isStoriesLocked = mainTab === 'stories' && !isStorySearchActiveNow;

  return (
    <div className={`min-h-screen ${isDarkMode ? 'bg-[#0b0e24]' : 'bg-white sm:bg-[#dcd7cb]'} py-0 sm:py-6 flex flex-col items-center justify-center font-vazir antialiased text-[#1b223c]`}>
      {/* Desktop view frame bar */}
      <div className="w-full max-w-md hidden sm:flex items-center justify-between mb-2 px-2 text-xs text-[#444c77]">
        <div className="flex items-center gap-1.5 font-bold">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>سامانه «حرکت»</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsInstallModalOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1 bg-[#222b82] hover:bg-[#1a2168] text-white rounded-md font-bold transition-all shadow-xs text-xs"
            title="نصب روی گوشی موبایل یا اسکن بارکد"
          >
            <Download className="w-3.5 h-3.5" />
            <span>نصب روی گوشی</span>
          </button>
          <button
            onClick={() => setIsPhoneFrame(!isPhoneFrame)}
            className="flex items-center gap-1 px-2.5 py-1 bg-white/70 hover:bg-white text-[#222b82] rounded-md font-bold transition-all shadow-2xs border border-[#222b82]/20"
          >
            {isPhoneFrame ? (
              <>
                <Monitor className="w-3.5 h-3.5" />
                <span>تمام‌صفحه</span>
              </>
            ) : (
              <>
                <Smartphone className="w-3.5 h-3.5" />
                <span>قالب گوشی</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Container / Mobile Frame */}
      <main
        ref={mainFrameRef}
        className={`w-full ${isDarkMode ? 'bg-[#0b0e24] dark-theme' : 'bg-white'} zilou-canvas relative flex flex-col transition-all overflow-hidden shadow-2xl clean-phone-frame ${
          isPhoneFrame
            ? 'max-w-[430px] h-[100dvh] sm:h-[860px] sm:max-h-[92vh] sm:rounded-[36px]'
            : 'max-w-3xl h-[100dvh] sm:h-[92vh] sm:rounded-2xl'
        }`}
      >
        {/* Tactile Meybod Zilou woven cotton texture overlay */}
        <div className="zilou-weave-overlay" aria-hidden="true" />

        {/* Global Persian App Header */}
        <PersianHeader
          currentMainTab={mainTab}
          activeSubTabSabet={activeSubTabSabet}
          onSubTabChange={handleSubTabChange}
          activeGoalHorizon={goalsHorizon}
          onGoalHorizonChange={(h) => {
            clearSelection();
            if (goalsHorizon !== h) pushNavSnapshot();
            setGoalsHorizon(h);
          }}
          activeStoryCategory={storyCategory}
          onStoryCategoryChange={(cat) => {
            if (isStoriesLocked) return;
            setStoryFilterDropdownMode('none');
            if (storyCategory !== cat) pushNavSnapshot();
            setStoryCategory(cat);
          }}
          storyUnreadCounts={storyUnreadCounts}
          onOpenSearch={() => setIsSearchOpen(true)}
          selectedArseh={selectedArseh}
          onSelectArseh={(a) => {
            clearSelection();
            setSelectedArseh(a);
          }}
          selectedStorySources={selectedStorySources}
          onToggleStorySource={handleToggleStorySource}
          storySourceFilterTitle={storySourceFilterConfig.dropdownTitle}
          storySourceFilterDescription={storySourceFilterConfig.description}
          storySourceOptions={storySourceFilterConfig.options}
          storySourceChipDefaultLabel={storySourceFilterConfig.chipDefaultLabel}
          selectedStoryArsehs={selectedStoryArsehs}
          onToggleStoryArseh={handleToggleStoryArseh}
          selectedStoryGenres={selectedStoryGenres}
          onToggleStoryGenre={handleToggleStoryGenre}
          storyFilterDropdownMode={storyFilterDropdownMode}
          onStoryFilterDropdownModeChange={(mode) => {
            if (isStoriesLocked) return;
            setStoryFilterDropdownMode(mode);
          }}
          onStoryDropdownHeightChange={setStoryDropdownHeight}
          onOpenMyMasajed={() => showToast('بزودی بخش شبکه مساجد من تکمیل میشود.')}
          onOpenMyAsatid={() => showToast('بزودی بخش مدیریت هممسیران شما (مخاطبین) تکمیل می شود.')}
          onOpenMyKhanevadeh={() => showToast('بزودی بخش مدیریت هممسیران شما (مخاطبین) تکمیل می شود.')}
          onOpenMyBaradaran={() => showToast('بزودی بخش مدیریت هممسیران شما (مخاطبین) تکمیل می شود.')}
          planningDates={planningDates}
          hasSavedPlanningRanges={planningRanges.length > 0}
          onOpenPlanningRange={() => setIsPlanningRangeModalOpen(true)}
          selectedDateKey={selectedDateKey}
          onSelectDate={(item) => {
            clearSelection();
            setSelectedDateKey(item.key);
            setSelectedDateTitle(item.label);
          }}
          isDarkMode={isDarkMode}
          onToggleDarkMode={handleToggleDarkMode}
        />

        {/* Middle Area: Bounded strictly between bottom edge of top line and top edge of bottom line */}
        <div className="relative flex-1 min-h-0 w-full px-3 sm:px-4 overflow-hidden flex flex-col">
          {/* Corridor Container flush with rectangles and lines */}
          <div className="relative w-full h-full flex flex-col">
            {/* 1. TAPESTRY BACKGROUND: Restored to previous corridor-bounded fill */}
            <div
              className="absolute inset-x-0 pointer-events-none select-none z-0 transition-opacity"
              style={{
                top: '8px',
                bottom: '8px',
                backgroundImage:
                  mainTab === 'myHarekat'
                    ? "url('/pasZamineMyHarekat.png')"
                    : "url('/pasZamine.png')",
                backgroundRepeat: 'no-repeat',
                backgroundPosition: 'center center',
                backgroundSize: '100% 100%',
                opacity: isDarkMode ? 0.028 : 0.055,
                filter: isDarkMode ? 'invert(1) brightness(1.1)' : undefined,
              }}
              aria-hidden="true"
            />

            {/* Pinned Fixed Selection Action Bar (stays fixed above scrollable list in Goals, Tasks, and Planning) */}
            {selectionContext && (
              <div className="relative z-20 shrink-0 px-2.5 sm:px-3 pt-1.5">
                {renderSelectionActionBar(
                  selectionContext,
                  selectionContext === 'goals'
                    ? filteredGoals.map((g) => g.shenasehHadaf)
                    : selectionContext === 'tasks'
                    ? filteredTasks
                        .filter((v) => v.shenasehVazife !== STORY_SEARCH_TASK_ID)
                        .map((v) => v.shenasehVazife)
                    : selectionContext === 'planning-timed'
                    ? dayBarnameha.map((b) => b.shenaseBarname)
                    : standaloneDayAmalha.map((a) => a.shenaseAmal)
                )}
              </div>
            )}

            {/* 2. SCROLLABLE MIDDLE CONTENT */}
            <div
              ref={middleScrollRef}
              className={`relative z-10 flex-1 min-h-0 overflow-y-auto overscroll-contain overflow-x-hidden w-full max-w-full box-border no-scrollbar ${
                mainTab === 'planning' && planningSubTabSabet ? 'pb-0 flex flex-col' : 'pb-2 sm:pb-3'
              }`}
              style={{
                paddingTop: 'var(--zilou-gap, 6px)',
              }}
            >
            {/* TAB 1: نظام اهداف */}
            {mainTab === 'goals' && (
              <div className="pt-0 pb-2 px-2.5 sm:px-3 space-y-2 w-full max-w-full box-border">

                {goalsHorizon === 'all' ? (
                  filteredGoals.length === 0 ? null : (
                    <div className="space-y-4 pt-0 w-full max-w-full box-border">
                      {GOAL_SECTION_META.map((sec) => {
                        const secGoals = domainFilteredGoals.filter((g) => g.ofogh === sec.id);
                        if (secGoals.length === 0) return null;
                        return (
                          <section key={sec.id} className="space-y-0.5">
                            {/* Horizon Section PNG Heading: [4x4 square aligned with top-right katibeh] [gap-2] [PNG] [gap-2] [1/4 front bar] */}
                            <div className="flex items-end gap-2 -translate-y-[8px] overflow-visible mr-[15px] sm:mr-[17px]">
                              <div
                                className="w-[4px] h-[4px] mb-[7.5px] sm:mb-[8px] shrink-0 opacity-40"
                                style={{
                                  backgroundColor: isDarkMode ? '#8da2ff' : '#1f2275',
                                }}
                              />
                              <img
                                src={sec.pngSrc}
                                alt={sec.label}
                                draggable={false}
                                className="h-[42px] sm:h-[44px] w-auto object-contain select-none pointer-events-none shrink-0"
                                style={{
                                  filter: isDarkMode ? WHITE_INK_FILTER : NAVY_INK_FILTER,
                                }}
                              />
                              <div
                                className="w-[66px] sm:w-[74px] h-[4px] mb-[7.5px] sm:mb-[8px] shrink-0 opacity-40"
                                style={{
                                  backgroundColor: isDarkMode ? '#8da2ff' : '#1f2275',
                                }}
                              />
                            </div>
                            <div className="space-y-[9px] w-full max-w-full box-border">
                              {secGoals.map((h) => {
                                const searchKey = `goal-${h.shenasehHadaf}`;
                                const isHighlighted = highlightedSearchKey === searchKey;
                                return (
                                  <div
                                    key={h.shenasehHadaf}
                                    data-katibeh-key={searchKey}
                                    className={`transition-all duration-300 ${
                                      isHighlighted
                                        ? isDarkMode
                                          ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
                                          : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
                                        : ''
                                    }`}
                                  >
                                    <GoalCard
                                      hadaf={h}
                                      isDarkMode={isDarkMode}
                                      onToggleAchieved={() => handleToggleHadafAchieved(h.shenasehHadaf)}
                                      onUpdateProgress={(pct) => handleUpdateHadafProgress(h.shenasehHadaf, pct)}
                                      selectionMode={selectionContext === 'goals'}
                                      isSelected={selectedItemIds.includes(h.shenasehHadaf)}
                                      onLongPress={() => startSelection('goals', h.shenasehHadaf)}
                                      onToggleSelect={() => toggleSelectedId(h.shenasehHadaf)}
                                      onClickDetails={() => {
                                        setEditingHadafForModal(h);
                                        setIsGoalModalOpen(true);
                                      }}
                                    />
                                  </div>
                                );
                              })}
                            </div>
                          </section>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="space-y-[9px] pt-0 w-full max-w-full box-border overflow-x-hidden">
                    {filteredGoals.length === 0
                      ? null
                      : filteredGoals.map((h) => {
                          const searchKey = `goal-${h.shenasehHadaf}`;
                          const isHighlighted = highlightedSearchKey === searchKey;
                          return (
                            <div
                              key={h.shenasehHadaf}
                              data-katibeh-key={searchKey}
                              className={`transition-all duration-300 ${
                                isHighlighted
                                  ? isDarkMode
                                    ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
                                    : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
                                  : ''
                              }`}
                            >
                              <GoalCard
                                hadaf={h}
                                isDarkMode={isDarkMode}
                                onToggleAchieved={() => handleToggleHadafAchieved(h.shenasehHadaf)}
                                onUpdateProgress={(pct) => handleUpdateHadafProgress(h.shenasehHadaf, pct)}
                                selectionMode={selectionContext === 'goals'}
                                isSelected={selectedItemIds.includes(h.shenasehHadaf)}
                                onLongPress={() => startSelection('goals', h.shenasehHadaf)}
                                onToggleSelect={() => toggleSelectedId(h.shenasehHadaf)}
                                onClickDetails={() => {
                                  setEditingHadafForModal(h);
                                  setIsGoalModalOpen(true);
                                }}
                              />
                            </div>
                          );
                        })}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: نظام وظائف (کارها و وظائف) */}
            {mainTab === 'tasks' && (
              <div className="py-2 px-2.5 sm:px-3 space-y-2 w-full max-w-full box-border overflow-x-hidden">
                {pendingReplacementTarget && (
                  <div
                    className={`relative overflow-hidden px-[11px] py-[7px] flex items-center justify-between gap-2 text-[12.5px] font-rooznameh font-bold ${
                      isDarkMode
                        ? 'bg-[#281529] text-[#ffdbe8]'
                        : 'bg-[#f8e7ee] text-[#6d2042]'
                    }`}
                    style={{
                      boxShadow: `inset 0 0 0 1px ${
                        isDarkMode ? '#9e3764' : 'rgba(138, 46, 86, 0.45)'
                      }`,
                    }}
                  >
                    <CarpetCornerBracket
                      position="tr"
                      color={isDarkMode ? '#9e3764' : '#8a2e56'}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="tl"
                      color={isDarkMode ? '#9e3764' : '#8a2e56'}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="br"
                      color={isDarkMode ? '#9e3764' : '#8a2e56'}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="bl"
                      color={isDarkMode ? '#9e3764' : '#8a2e56'}
                      size={7}
                    />
                    <span>
                      انتخاب کار جایگزین برای بازهٔ {toPersianDigits(pendingReplacementTarget.startTime)} تا{' '}
                      {toPersianDigits(pendingReplacementTarget.endTime)} (دکمه + روی کار دلخواه را بزنید یا کار جدید بسازید)
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingReplacementTarget(null)}
                      className="p-0.5 cursor-pointer opacity-75 hover:opacity-100"
                      title="انصراف از انتخاب جایگزین"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {pendingGapSlot && !pendingReplacementTarget && (
                  <div
                    className={`relative overflow-hidden px-[11px] py-[7px] flex items-center justify-between gap-2 text-[12.5px] font-rooznameh font-bold ${
                      isDarkMode
                        ? 'bg-[#181f4a] text-[#eef2ff]'
                        : 'bg-[#dbe1f6] text-[#1f2275]'
                    }`}
                    style={{
                      boxShadow: `inset 0 0 0 1px ${
                        isDarkMode ? '#5b71e6' : 'rgba(31, 34, 117, 0.35)'
                      }`,
                    }}
                  >
                    <CarpetCornerBracket
                      position="tr"
                      color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="tl"
                      color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="br"
                      color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                      size={7}
                    />
                    <CarpetCornerBracket
                      position="bl"
                      color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                      size={7}
                    />
                    <span>
                      انتخاب کار زمان‌دار برای بازهٔ {toPersianDigits(pendingGapSlot.startTime)} تا {toPersianDigits(pendingGapSlot.endTime)} (دکمه + روی کار دلخواه را بزنید)
                    </span>
                    <button
                      type="button"
                      onClick={() => setPendingGapSlot(null)}
                      className="p-0.5 cursor-pointer opacity-75 hover:opacity-100"
                      title="بستن"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* فاصله استاندارد بین کتیبه‌های کارها و وظائف */}
                <div className="space-y-[7px] pt-1 w-full max-w-full box-border overflow-x-hidden">
                  {filteredTasks.length === 0
                    ? null
                    : filteredTasks.map((v) => {
                        const searchKey = `task-${v.shenasehVazife}`;
                        const isHighlighted = highlightedSearchKey === searchKey;
                        return (
                          <div
                            key={v.shenasehVazife}
                            data-katibeh-key={searchKey}
                            className={`transition-all duration-300 ${
                              isHighlighted
                                ? isDarkMode
                                  ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
                                  : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
                                : ''
                            }`}
                          >
                            <CarpetCard
                              vazife={v}
                              mode="task-library"
                              selectionMode={
                                selectionContext === 'tasks' &&
                                v.shenasehVazife !== STORY_SEARCH_TASK_ID
                              }
                              isSelected={selectedItemIds.includes(v.shenasehVazife)}
                              onLongPress={() => startSelection('tasks', v.shenasehVazife)}
                              onToggleSelect={() => toggleSelectedId(v.shenasehVazife)}
                              onClickDetails={() => {
                                const storyWin =
                                  v.shenasehVazife === STORY_SEARCH_TASK_ID &&
                                  !pendingReplacementTarget &&
                                  !pendingGapSlot
                                    ? getStorySearchCurrentWindow(v.mizanZamanEjra)
                                    : null;
                                setEditingVazifeForModal(v);
                                setEditingBarnameForScheduleModal(null);
                                setEditingAmalForScheduleModal(null);
                                setFocusScheduleInModal(false);
                                setCreateInitialStartTime(
                                  pendingReplacementTarget?.startTime ||
                                    pendingGapSlot?.startTime ||
                                    storyWin?.startTime
                                );
                                setCreateInitialEndTime(
                                  pendingReplacementTarget?.endTime ||
                                    pendingGapSlot?.endTime ||
                                    storyWin?.endTime
                                );
                                setIsCreateModalOpen(true);
                              }}
                              onAddToSchedule={() => {
                                if (pendingReplacementTarget) {
                                  assignReplacementTask(
                                    pendingReplacementTarget.barnameId,
                                    v.shenasehVazife
                                  );
                                  return;
                                }
                                const storyWin =
                                  v.shenasehVazife === STORY_SEARCH_TASK_ID && !pendingGapSlot
                                    ? getStorySearchCurrentWindow(v.mizanZamanEjra)
                                    : null;
                                setEditingVazifeForModal(v);
                                setEditingBarnameForScheduleModal(null);
                                setEditingAmalForScheduleModal(null);
                                setFocusScheduleInModal(true);
                                setCreateInitialStartTime(
                                  pendingGapSlot?.startTime || storyWin?.startTime
                                );
                                setCreateInitialEndTime(
                                  pendingGapSlot?.endTime || storyWin?.endTime
                                );
                                setIsCreateModalOpen(true);
                              }}
                              isDarkMode={isDarkMode}
                            />
                          </div>
                        );
                      })}
                </div>
              </div>
            )}

            {/* TAB 3: برنامه‌ریزی */}
            {mainTab === 'planning' && (
              <div className={`w-full ${planningSubTabSabet ? 'min-h-full flex flex-col flex-1' : 'space-y-2'}`}>
                {planningDates.length === 0 || !selectedDateKey ? null : planningSubTabSabet ? (
                  /* View: برنامه کارهای زمان‌دار (Timeline + Engine Gaps) */
                  <>
                    <TimedTimeline
                      vazayef={vazayef}
                      barnameha={dayBarnameha}
                      amalha={dayAmalha}
                      onToggleComplete={handleToggleBarnameComplete}
                      onToggleSkip={handleToggleBarnameSkip}
                      selectionMode={selectionContext === 'planning-timed'}
                      selectedIds={selectedItemIds}
                      onLongPressBarname={(id) => startSelection('planning-timed', id)}
                      onToggleSelectBarname={(id) => toggleSelectedId(id)}
                      onOpenGapTaskModal={(startTime, endTime) => {
                        clearSelection();
                        clearStatusModalTimer();
                        pushNavSnapshot();
                        setPendingReplacementTarget(null);
                        setPendingGapSlot({ startTime, endTime });
                        setMainTab('tasks');
                        setTasksSubTabSabet(true);
                      }}
                      onClickItemExecute={(barname, vazife) => {
                        setEditingVazifeForModal(vazife);
                        setEditingBarnameForScheduleModal(barname);
                        setEditingAmalForScheduleModal(null);
                        setFocusScheduleInModal(true);
                        setCreateInitialStartTime(barname.saatAnjam);
                        setCreateInitialEndTime(barname.saatPayan);
                        setIsCreateModalOpen(true);
                      }}
                      onEditStatusNote={(barname, vazife) =>
                        openStatusNoteForBarname(barname, vazife)
                      }
                      onToggleSubAmal={handleToggleAmalComplete}
                      onTapSubAmal={(amal, vazife) => {
                        setEditingVazifeForModal(vazife);
                        setEditingAmalForScheduleModal(amal);
                        setEditingBarnameForScheduleModal(null);
                        setFocusScheduleInModal(true);
                        setCreateInitialStartTime(undefined);
                        setCreateInitialEndTime(undefined);
                        setIsCreateModalOpen(true);
                      }}
                      onEditSubAmalStatusNote={(amal, vazife) =>
                        openStatusNoteForAmal(amal, vazife)
                      }
                      highlightedSearchKey={highlightedSearchKey}
                      isDarkMode={isDarkMode}
                    />
                  </>
                ) : (
                  /* View: برنامه کارهای بدون زمان مستقل (Amalha) */
                  standaloneDayAmalha.length === 0 ? null : (
                    <div className="w-full max-w-full box-border py-2 px-2.5 sm:px-3 space-y-2 overflow-x-hidden">

                      <div className="px-1 py-0.5">
                        <span className={`text-sm sm:text-base font-bold font-rooznameh ${
                          isDarkMode ? 'text-[#e2e8ff]' : 'text-[#181f6c]'
                        }`}>
                          اعمال و کارهای بدون زمان {selectedDateTitle} ({toPersianDigits(standaloneDayAmalha.length)} مورد):
                        </span>
                      </div>

                      <div className="space-y-[7px] w-full max-w-full box-border overflow-x-hidden">
                        {standaloneDayAmalha.map((amal) => {
                          const vazife = vazifeMap.get(amal.shenaseVazife);
                          if (!vazife) return null;
                          const searchKey = `amal-${amal.shenaseAmal}`;
                          const isHighlighted = highlightedSearchKey === searchKey;
                          return (
                            <div
                              key={amal.shenaseAmal}
                              data-katibeh-key={searchKey}
                              className={`transition-all duration-300 ${
                                isHighlighted
                                  ? isDarkMode
                                    ? 'ring-2 ring-inset ring-[#8da2ff] bg-[#181f4a]/45'
                                    : 'ring-2 ring-inset ring-[#1f2275] bg-[#dbe1f6]/55'
                                  : ''
                              }`}
                            >
                              <AmalCard
                                amal={amal}
                                vazife={vazife}
                                selectionMode={selectionContext === 'planning-untimed'}
                                isSelected={selectedItemIds.includes(amal.shenaseAmal)}
                                onLongPress={() => startSelection('planning-untimed', amal.shenaseAmal)}
                                onToggleSelect={() => toggleSelectedId(amal.shenaseAmal)}
                                onToggleDone={() => handleToggleAmalComplete(amal.shenaseAmal)}
                                onTapDetails={() => {
                                  setEditingVazifeForModal(vazife);
                                  setEditingAmalForScheduleModal(amal);
                                  setEditingBarnameForScheduleModal(null);
                                  setFocusScheduleInModal(true);
                                  setCreateInitialStartTime(undefined);
                                  setCreateInitialEndTime(undefined);
                                  setIsCreateModalOpen(true);
                                }}
                                onEditStatusNote={() => openStatusNoteForAmal(amal, vazife)}
                                isDarkMode={isDarkMode}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )
                )}
              </div>
            )}

            {/* TAB 4: روایت‌ها — چیدمان ترکیبی ۲ستونی هم‌تراز با حاشیه متناسب از کناره‌ها و فاصله‌های یکسان */}
            {mainTab === 'stories' && (
              <div
                className={`px-2.5 sm:px-3 pt-0 pb-[var(--zilou-gap,6px)] grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-[var(--zilou-gap,6px)] items-start grid-flow-row-dense w-full max-w-full box-border transition-all duration-150 ${
                  isStoriesLocked || storyFilterDropdownMode !== 'none'
                    ? 'pointer-events-none select-none blur-[3px]'
                    : ''
                }`}
                style={{
                  paddingTop:
                    storyFilterDropdownMode !== 'none' && storyDropdownHeight > 0
                      ? `${storyDropdownHeight + 8}px`
                      : undefined,
                }}
                aria-hidden={isStoriesLocked || storyFilterDropdownMode !== 'none'}
              >
                {filteredStories.length === 0
                  ? null
                  : filteredStories.map((story, idx) =>
                      story.templateRatio === '9-16' ? (
                        <div key={story.shenaseRevayat} className="col-span-2 min-w-0 w-full">
                          <StoryCard916
                            story={story}
                            isDarkMode={isDarkMode}
                            isUnread={!seenStoryIdSet.has(story.shenaseRevayat)}
                            isBookmarked={bookmarkedStoryIdSet.has(story.shenaseRevayat)}
                            isMyStory={myStoryIdSet.has(story.shenaseRevayat)}
                            isMyIssue={myIssueIdSet.has(story.shenaseRevayat)}
                            prioritizeImage={idx < 3}
                            onOpenStory={handleOpenStory}
                          />
                        </div>
                      ) : (
                        <div key={story.shenaseRevayat} className="col-span-1 min-w-0 w-full">
                          <StoryCardVertical
                            story={story}
                            isDarkMode={isDarkMode}
                            isUnread={!seenStoryIdSet.has(story.shenaseRevayat)}
                            isBookmarked={bookmarkedStoryIdSet.has(story.shenaseRevayat)}
                            isMyStory={myStoryIdSet.has(story.shenaseRevayat)}
                            isMyIssue={myIssueIdSet.has(story.shenaseRevayat)}
                            prioritizeImage={idx < 3}
                            onOpenStory={handleOpenStory}
                          />
                        </div>
                      )
                    )}
              </div>
            )}

            {/* TAB 5: حرکت من — مدلسازی حرکت */}
            {mainTab === 'myHarekat' && (
              <MyHarekatView
                isDarkMode={isDarkMode}
                onOpenRecommendedStory={() => {
                  const targetStory =
                    revayatha.find((s) => s.shenaseRevayat === 'rev-harekat-social-theories') ||
                    revayatha.find((s) => s.category === 'harekat');
                  if (targetStory) {
                    handleOpenStory(targetStory);
                  } else {
                    showToast('روایت نظریه های اجتماعی در دسترس نیست.');
                  }
                }}
              />
            )}
          </div>

          {/* منوی قفل بخش روایت‌ها: فقط در بازه زمانی برنامه‌ریزی‌شده «در طلب و جستجوی روایت» باز است و پس‌زمینه روایت‌ها تار و قابل مشاهده می‌ماند */}
          {isStoriesLocked && (
            <div
              className={`absolute inset-0 z-30 flex items-center justify-center p-3 sm:p-4 ${
                isDarkMode ? 'bg-[#0b0e24]/25' : 'bg-transparent'
              }`}
              dir="rtl"
            >
              <div
                className={`relative w-full max-w-[385px] p-[2px] font-rooznameh overflow-hidden animate-fade-in ${
                  isDarkMode
                    ? 'bg-[#111738] text-[#eef2ff]'
                    : 'bg-white text-[#1f2275]'
                }`}
                style={{
                  boxShadow: `inset 0 0 0 2px ${
                    isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP
                  }, 0 24px 48px -12px rgba(11, 14, 36, ${isDarkMode ? '0.68' : '0.32'})`,
                }}
              >
                <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.88)" size={10} />
                <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.88)" size={10} />
                <CarpetCornerBracket
                  position="br"
                  color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                  size={10}
                />
                <CarpetCornerBracket
                  position="bl"
                  color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
                  size={10}
                />

                {/* نوار عنوان قفل بخش روایت‌ها */}
                <div
                  className="px-3.5 py-2.5 text-white flex items-center justify-between gap-2"
                  style={{ backgroundColor: isDarkMode ? '#3344a6' : '#1f2275' }}
                >
                  <div className="flex items-center gap-2">
                    <Lock className="w-4 h-4 shrink-0 text-amber-300" />
                    <span className="text-[17px] sm:text-[18px] font-bold leading-none translate-y-[1px]">
                      کار و زندگی نداری؟ :)
                    </span>
                  </div>
                  <span className="text-[12.5px] font-bold px-2 py-0.5 bg-white/15 text-white/95">
                    مراقبه بر زمان
                  </span>
                </div>

                {/* بدنه توضیحات و کارت کار ثابت */}
                <div className="p-3.5 space-y-3 text-right">
                  <p className="text-[15.5px] sm:text-[16px] leading-[1.65] font-bold">
                    بخش روایت‌ها جهت مراقبه بر زمان و پیشگیری از هرزه‌گردی، تنها در بازهٔ زمانیِ برنامه‌ریزی‌شده برای کار زیر باز می‌شود و خارج از آن قفل است:
                  </p>

                  {todayStorySearchBars.length > 0 ? (
                    <div
                      className={`px-2.5 py-2 border text-[13.5px] sm:text-[14px] leading-relaxed ${
                        isDarkMode
                          ? 'bg-[#192154] border-[#4456b8] text-[#d5deff]'
                          : 'bg-[#eef1fb] border-[#1f2275]/25 text-[#1f2275]'
                      }`}
                    >
                      <span className="font-bold">بازهٔ ثبت‌شده امروز: </span>
                      <span>
                        {todayStorySearchBars
                          .map(
                            (b) =>
                              `${toPersianDigits(b.saatAnjam)} تا ${toPersianDigits(b.saatPayan)}`
                          )
                          .join('، ')}
                      </span>
                      <span> — هم‌اکنون خارج از این بازه هستید؛ برای باز شدن همین الان می‌توانید زمان جدیدی اختصاص دهید.</span>
                    </div>
                  ) : (
                    <p
                      className={`text-[13.5px] sm:text-[14px] leading-relaxed ${
                        isDarkMode ? 'text-[#aab8ea]' : 'text-[#525873]'
                      }`}
                    >
                      مدت زمان پیش‌فرض این کار ۱۵ دقیقه است و زمان شروع پیش‌فرض روی ساعت کنونی قرار دارد تا در صورت نیاز بلافاصله وارد بخش روایت‌ها شوید.
                    </p>
                  )}

                  {/* نمایش کارت تعاملی کار «در طلب و جستجوی روایت» */}
                  <div className="pt-0.5">
                    <CarpetCard
                      vazife={storySearchVazife}
                      mode="task-library"
                      onClickDetails={openStorySearchScheduler}
                      onAddToSchedule={openStorySearchScheduler}
                      isDarkMode={isDarkMode}
                    />
                  </div>

                  {/* دکمه‌های اقدام */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={openStorySearchScheduler}
                      className="flex-1 h-[38px] px-3 text-[15px] sm:text-[16px] font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer transition-all hover:brightness-110 active:scale-[0.98]"
                      style={{ backgroundColor: isDarkMode ? '#3344a6' : '#1f2275' }}
                    >
                      <Clock className="w-4 h-4 shrink-0" />
                      <span className="translate-y-[1px]">
                        {todayStorySearchBars.length > 0
                          ? 'اختصاص زمان برای همین الان'
                          : 'اختصاص زمان در برنامه امروز'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => backHandlerRef.current()}
                      className={`h-[38px] px-3.5 text-[15px] font-bold border cursor-pointer transition-colors ${
                        isDarkMode
                          ? 'border-[#4456b8] text-[#dce3ff] hover:bg-[#1a2252]'
                          : 'border-[#1f2275]/35 text-[#1f2275] hover:bg-[#dbe1f6]/50'
                      }`}
                    >
                      بازگشت
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. FLOATING ADD BUTTON at bottom-left corner of middle section (Zilou Geometric Motif) */}
          {(mainTab === 'goals' ||
            mainTab === 'tasks' ||
            (mainTab === 'stories' && isStorySearchActiveNow) ||
            (mainTab === 'planning' && planningDates.length > 0 && Boolean(selectedDateKey))) && (
            <button
              onClick={() => {
                clearSelection();
                if (mainTab === 'goals') {
                  setEditingHadafForModal(null);
                  setIsGoalModalOpen(true);
                  return;
                }
                if (mainTab === 'stories') {
                  setIsCreateStoryModalOpen(true);
                  return;
                }
                setEditingVazifeForModal(null);
                setEditingBarnameForScheduleModal(null);
                setEditingAmalForScheduleModal(null);
                setFocusScheduleInModal(false);
                if (mainTab === 'tasks') {
                  setCreateInitialSabet(tasksSubTabSabet);
                } else if (mainTab === 'planning') {
                  setCreateInitialSabet(planningSubTabSabet);
                }
                setCreateInitialStartTime(undefined);
                setCreateInitialEndTime(undefined);
                setIsCreateModalOpen(true);
              }}
              className="absolute bottom-3.5 left-3.5 z-30 w-12 h-12 rounded-none overflow-hidden flex items-center justify-center shadow-md hover:shadow-xl hover:scale-105 active:scale-95 transition-all cursor-pointer p-0 bg-transparent"
              title={
                mainTab === 'goals'
                  ? 'ایجاد هدف جدید'
                  : mainTab === 'stories'
                  ? 'ثبت روایت جدید'
                  : mainTab === 'tasks'
                  ? tasksSubTabSabet
                    ? 'ایجاد کار زمان‌دار جدید'
                    : 'ایجاد کار بدون زمان جدید'
                  : planningSubTabSabet
                  ? 'افزودن کار زمان‌دار به برنامه'
                  : 'افزودن عمل بدون زمان به برنامه'
              }
              aria-label="ایجاد یا افزودن"
            >
              {mainTab === 'goals' ? (
                isDarkMode ? (
                  <ZilouGoalAddIcon className="w-12 h-12" isDarkMode={true} />
                ) : (
                  <img
                    src="/assets/aistudio/____79ed55ae.png"
                    alt="ایجاد هدف جدید"
                    draggable={false}
                    className="w-full h-full object-contain scale-[2.621] pointer-events-none select-none"
                  />
                )
              ) : mainTab === 'stories' ? (
                <img
                  src={isDarkMode ? '/assets/ui/v2/add_story_icon_dark.png' : '/assets/ui/v2/add_story_icon.png'}
                  alt="ثبت روایت جدید"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none select-none"
                />
              ) : (
                <ZilouAddIcon className="w-12 h-12" isDarkMode={isDarkMode} />
              )}
            </button>
          )}
          </div>
        </div>

        {/* Global Bottom Navigation Bar */}
        <BottomNav
          currentTab={mainTab}
          onTabChange={(t) => {
            clearSelection();
            clearStatusModalTimer();
            setStoryFilterDropdownMode('none');
            if (mainTab !== t) pushNavSnapshot();
            if (t !== 'tasks') {
              setPendingGapSlot(null);
              setPendingReplacementTarget(null);
            }
            setMainTab(t);
          }}
          isDarkMode={isDarkMode}
        />

        {/* Safe-area bottom spacer for mobile devices */}
        <div
          className={`w-full shrink-0 transition-colors ${
            isDarkMode ? 'bg-[#0b0e24]' : 'bg-white'
          }`}
          style={{ height: 'env(safe-area-inset-bottom, 0px)' }}
        />

        {/* صفحه ایجاد و ویرایش هدف (بارگذاری تنبل فقط در زمان باز شدن) */}
        <Suspense fallback={null}>
          {isGoalModalOpen && (
            <CreateGoalModal
              isOpen={isGoalModalOpen}
              onClose={() => {
                setIsGoalModalOpen(false);
                setEditingHadafForModal(null);
              }}
              onSaveGoal={handleSaveHadaf}
              onUpdateGoal={handleUpdateHadaf}
              onDeleteGoal={handleDeleteHadaf}
              editingHadaf={editingHadafForModal}
              initialHorizon={goalsHorizon === 'all' ? 'long' : goalsHorizon}
              isDarkMode={isDarkMode}
            />
          )}
        </Suspense>

        {/* صفحه ایجاد، ویرایش و زمان‌بندی کار و وظیفه (بارگذاری تنبل فقط در زمان باز شدن) */}
        <Suspense fallback={null}>
          {isCreateModalOpen && (
            <CreateTaskModal
              isOpen={isCreateModalOpen}
              onClose={() => {
                setIsCreateModalOpen(false);
                setEditingVazifeForModal(null);
                setEditingBarnameForScheduleModal(null);
                setEditingAmalForScheduleModal(null);
                setFocusScheduleInModal(false);
                setPendingGapSlot(null);
              }}
              onSaveTask={handleSaveVazife}
              onUpdateTask={handleUpdateVazife}
              onAddExistingToSchedule={handleAddExistingToSchedule}
              onUpdateScheduledBarname={handleUpdateScheduledBarname}
              onUpdateScheduledAmal={handleUpdateScheduledAmal}
              onDeleteTask={handleDeleteVazife}
              editingVazife={editingVazifeForModal}
              editingBarname={editingBarnameForScheduleModal}
              editingAmal={editingAmalForScheduleModal}
              initialFocusSchedule={focusScheduleInModal}
              allBarnameha={barnameha}
              allAmalha={amalha}
              allVazayef={vazayef}
              initialSabet={createInitialSabet}
              initialStartTime={createInitialStartTime}
              initialEndTime={createInitialEndTime}
              activeDateKey={selectedDateKey}
              activeDateTitle={selectedDateTitle}
              planningDates={planningDates}
              lockedReplacementSchedule={
                mainTab === 'tasks' ? pendingReplacementTarget : null
              }
              onAssignReplacement={assignReplacementTask}
              isDarkMode={isDarkMode}
            />
          )}
        </Suspense>

        {/* صفحه نمایش کامل روایت و بخش‌های رسانه‌ای آن */}
        <Suspense fallback={null}>
          {activeStoryForReader && (
            <StoryReaderModal
              story={activeStoryForReader}
              isOpen={!!activeStoryForReader}
              isDarkMode={isDarkMode}
              isBookmarked={bookmarkedStoryIdSet.has(activeStoryForReader.shenaseRevayat)}
              isMyStory={myStoryIdSet.has(activeStoryForReader.shenaseRevayat)}
              isMyIssue={myIssueIdSet.has(activeStoryForReader.shenaseRevayat)}
              isFollowedRavi={followedRaviIdSet.has(activeStoryForReader.shenaseRavi)}
              onToggleBookmark={handleToggleStoryBookmark}
              onToggleMyStory={handleToggleMyStory}
              onToggleMyIssue={handleToggleMyIssue}
              onToggleFollowRavi={handleToggleFollowRavi}
              onClose={() => setActiveStoryForReader(null)}
            />
          )}
        </Suspense>

        {/* پنجره ثبت روایت جدید */}
        <Suspense fallback={null}>
          {isCreateStoryModalOpen && (
            <CreateStoryModal
              isOpen={isCreateStoryModalOpen}
              defaultCategory={storyCategory}
              defaultArseh={selectedStoryArsehs.length === 1 ? selectedStoryArsehs[0] : 'all'}
              isDarkMode={isDarkMode}
              onClose={() => setIsCreateStoryModalOpen(false)}
              onSaveStory={handleSaveNewStory}
            />
          )}
        </Suspense>

        {/* پنجره مدیریت مسجدهای من */}
        <Suspense fallback={null}>
          {isMyMasajedModalOpen && (
            <MyMasajedModal
              isOpen={isMyMasajedModalOpen}
              isDarkMode={isDarkMode}
              myMasajed={myMasajed}
              defaultShahr={currentUser.shahr || 'تهران'}
              defaultOstan={currentUser.ostan || 'تهران'}
              onAddMasjed={handleAddMasjed}
              onRemoveMasjed={handleRemoveMasjed}
              onClose={() => setIsMyMasajedModalOpen(false)}
            />
          )}
        </Suspense>

        {/* صفحه جستجو همسان زیلو داخل قاب برنامه */}
        <Suspense fallback={null}>
          {isSearchOpen && (
            <SearchModal
              isOpen={isSearchOpen}
              onClose={() => setIsSearchOpen(false)}
              ahdaf={ahdaf}
              vazayef={vazayef}
              barnameha={barnameha}
              amalha={amalha}
              isDarkMode={isDarkMode}
              onSelectHadaf={(h) => {
                clearSelection();
                pushNavSnapshot();
                setStoryFilterDropdownMode('none');
                setMainTab('goals');
                setGoalsHorizon(h.ofogh);
                setSelectedArseh('all');
                setHighlightedSearchKey(`goal-${h.shenasehHadaf}`);
              }}
              onSelectVazife={(v) => {
                clearSelection();
                pushNavSnapshot();
                setStoryFilterDropdownMode('none');
                setMainTab('tasks');
                setTasksSubTabSabet(v.sabet);
                setSelectedArseh('all');
                setPendingGapSlot(null);
                setHighlightedSearchKey(`task-${v.shenasehVazife}`);
              }}
              onSelectBarname={(b) => {
                clearSelection();
                pushNavSnapshot();
                setStoryFilterDropdownMode('none');
                setMainTab('planning');
                setPlanningSubTabSabet(true);
                setPlanningRanges((prev) => {
                  const visibleMatch = prev.some(
                    (r) =>
                      r.visible &&
                      diffJalaliKeysDays(r.startKey, b.tarikh) >= 0 &&
                      diffJalaliKeysDays(b.tarikh, r.endKey) >= 0
                  );
                  if (visibleMatch) return prev;
                  const hiddenMatch = prev.some(
                    (r) =>
                      diffJalaliKeysDays(r.startKey, b.tarikh) >= 0 &&
                      diffJalaliKeysDays(b.tarikh, r.endKey) >= 0
                  );
                  if (hiddenMatch) {
                    return prev.map((r) =>
                      diffJalaliKeysDays(r.startKey, b.tarikh) >= 0 &&
                      diffJalaliKeysDays(b.tarikh, r.endKey) >= 0
                        ? { ...r, visible: true }
                        : r
                    );
                  }
                  return upsertPlanningRange(prev, b.tarikh, b.tarikh).ranges;
                });
                setSelectedDateKey(b.tarikh);
                setSelectedDateTitle(jalaliKeyToWeekDayItem(b.tarikh).label || b.tarikhOnvan);
                setHighlightedSearchKey(`barname-${b.shenaseBarname}`);
              }}
              onSelectAmal={(a) => {
                clearSelection();
                pushNavSnapshot();
                setStoryFilterDropdownMode('none');
                setMainTab('planning');
                const isSubTaskLinkedToValidBarname = Boolean(
                  a.shenaseBarnameMortabet &&
                    barnameha.some(
                      (b) => b.shenaseBarname === a.shenaseBarnameMortabet && b.tarikh === a.tarikh
                    )
                );
                setPlanningSubTabSabet(isSubTaskLinkedToValidBarname);
                setPlanningRanges((prev) => {
                  const visibleMatch = prev.some(
                    (r) =>
                      r.visible &&
                      diffJalaliKeysDays(r.startKey, a.tarikh) >= 0 &&
                      diffJalaliKeysDays(a.tarikh, r.endKey) >= 0
                  );
                  if (visibleMatch) return prev;
                  const hiddenMatch = prev.some(
                    (r) =>
                      diffJalaliKeysDays(r.startKey, a.tarikh) >= 0 &&
                      diffJalaliKeysDays(a.tarikh, r.endKey) >= 0
                  );
                  if (hiddenMatch) {
                    return prev.map((r) =>
                      diffJalaliKeysDays(r.startKey, a.tarikh) >= 0 &&
                      diffJalaliKeysDays(a.tarikh, r.endKey) >= 0
                        ? { ...r, visible: true }
                        : r
                    );
                  }
                  return upsertPlanningRange(prev, a.tarikh, a.tarikh).ranges;
                });
                setSelectedDateKey(a.tarikh);
                setSelectedDateTitle(jalaliKeyToWeekDayItem(a.tarikh).label || a.tarikhOnvan);
                setHighlightedSearchKey(`amal-${a.shenaseAmal}`);
              }}
            />
          )}
        </Suspense>

        {/* 1. LONGITUDINAL SIDE LINES: Continuous full length from top to bottom (inset-y-0), 7px width (+2px), z-50 overlay */}
        <div
          className="absolute right-0 inset-y-0 pointer-events-none select-none z-50 transition-colors"
          style={{
            width: '7px',
            backgroundColor: isDarkMode ? COLOR_LINE_DARK : COLOR_LINE,
          }}
          aria-hidden="true"
        />
        <div
          className="absolute left-0 inset-y-0 pointer-events-none select-none z-50 transition-colors"
          style={{
            width: '7px',
            backgroundColor: isDarkMode ? COLOR_LINE_DARK : COLOR_LINE,
          }}
          aria-hidden="true"
        />
      </main>

      {/* پنجره‌های مودال جانبی با بارگذاری تنبل (فقط هنگام باز شدن در حافظه بارگذاری می‌شوند) */}
      <Suspense fallback={null}>
        {statusNoteTarget && (
          <StatusNoteModal
            isOpen={!!statusNoteTarget}
            initialNote={statusNoteTarget.initialNote}
            katibehColor={statusNoteTarget.katibehColor}
            isDarkMode={isDarkMode}
            allowReplacementSelection={Boolean(
              statusNoteTarget.kind === 'barname' && statusNoteBarname?.radShode
            )}
            replacementTask={statusNoteReplacementTask}
            onPickReplacement={(draftNote) => {
              const trimmed = draftNote.trim();
              if (statusNoteTarget.kind === 'barname') {
                setBarnameha((prev) =>
                  prev.map((b) =>
                    b.shenaseBarname === statusNoteTarget.id
                      ? { ...b, tozihatVazeiyat: trimmed.length > 0 ? trimmed : undefined }
                      : b
                  )
                );
              }
              if (statusNoteBarname) {
                clearSelection();
                clearStatusModalTimer();
                setPendingGapSlot(null);
                setPendingReplacementTarget({
                  barnameId: statusNoteBarname.shenaseBarname,
                  dateKey: statusNoteBarname.tarikh,
                  dateTitle: statusNoteBarname.tarikhOnvan,
                  startTime: statusNoteBarname.saatAnjam,
                  endTime: statusNoteBarname.saatPayan,
                });
                setStatusNoteTarget(null);
                pushNavSnapshot();
                setStoryFilterDropdownMode('none');
                setMainTab('tasks');
                setTasksSubTabSabet(true);
              }
            }}
            onClearReplacement={
              statusNoteBarname?.shenasehVazifeJaygozin
                ? () => clearReplacementTask(statusNoteBarname.shenaseBarname)
                : undefined
            }
            onClose={() => setStatusNoteTarget(null)}
            onSave={handleSaveStatusNote}
          />
        )}

        {isInstallModalOpen && (
          <PWAInstallModal
            isOpen={isInstallModalOpen}
            onClose={() => setIsInstallModalOpen(false)}
            onExportSqlite={handleExportSqlite}
            onImportSqlite={handleImportSqlite}
          />
        )}

        {isPlanningRangeModalOpen && (
          <PlanningRangeModal
            isOpen={isPlanningRangeModalOpen}
            onClose={() => setIsPlanningRangeModalOpen(false)}
            savedRanges={planningRanges}
            isDarkMode={isDarkMode}
            onApplyRange={(nextRange) => {
              const { ranges: nextList } = upsertPlanningRange(
                planningRanges,
                nextRange.startKey,
                nextRange.endKey
              );
              setPlanningRanges(nextList);
              const nextStrip = buildVisiblePlanningStrip(nextList, todayKey);
              const firstOfAdded = nextStrip.find((d) => d.key === nextRange.startKey) || nextStrip[0];
              if (firstOfAdded) {
                setSelectedDateKey(firstOfAdded.key);
                setSelectedDateTitle(firstOfAdded.label);
              }
              showToast(
                nextRange.lengthDays === 1
                  ? `بازه برنامه‌ریزی روی ${formatJalaliKeyCompact(nextRange.startKey)} تنظیم شد`
                  : `بازه ${toPersianDigits(nextRange.lengthDays)} روزه از ${formatJalaliKeyCompact(nextRange.startKey)} تا ${formatJalaliKeyCompact(nextRange.endKey)} ثبت شد`
              );
            }}
            onToggleRangeVisibility={(rangeId) => {
              const updated = planningRanges.map((r) =>
                r.id === rangeId ? { ...r, visible: !r.visible } : r
              );
              setPlanningRanges(updated);
              const nextStrip = buildVisiblePlanningStrip(updated, todayKey);
              if (nextStrip.length === 0) {
                setSelectedDateKey('');
                setSelectedDateTitle('');
              } else if (!nextStrip.some((d) => d.key === selectedDateKey)) {
                setSelectedDateKey(nextStrip[0].key);
                setSelectedDateTitle(nextStrip[0].label);
              }
            }}
            onDeleteRange={(rangeId) => {
              const updated = planningRanges.filter((r) => r.id !== rangeId);
              setPlanningRanges(updated);
              const nextStrip =
                updated.length > 0 ? buildVisiblePlanningStrip(updated, todayKey) : [];
              if (nextStrip.length === 0) {
                setSelectedDateKey('');
                setSelectedDateTitle('');
              } else if (!nextStrip.some((d) => d.key === selectedDateKey)) {
                setSelectedDateKey(nextStrip[0].key);
                setSelectedDateTitle(nextStrip[0].label);
              }
            }}
            onJumpToRange={(range) => {
              const updated = range.visible
                ? planningRanges
                : planningRanges.map((r) => (r.id === range.id ? { ...r, visible: true } : r));
              if (!range.visible) setPlanningRanges(updated);
              const strip = buildVisiblePlanningStrip(updated, todayKey);
              const firstDay = strip.find((d) => d.key === range.startKey);
              if (firstDay) {
                setSelectedDateKey(firstDay.key);
                setSelectedDateTitle(firstDay.label);
              }
              setIsPlanningRangeModalOpen(false);
            }}
          />
        )}
      </Suspense>

      {/* پنجره اخطار حذف گروهی کارها و وظائف (به‌همراه برنامه‌ها و زیرمجموعه‌ها) */}
      {pendingBatchTaskDeleteIds && pendingBatchTaskDeleteIds.length > 0 && (() => {
        const idSet = new Set(pendingBatchTaskDeleteIds);
        const linkedBarList = barnameha.filter((b) => idSet.has(b.shenaseVazife));
        const linkedBarIdSet = new Set(linkedBarList.map((b) => b.shenaseBarname));
        const linkedDirectAmalCount = amalha.filter((a) => idSet.has(a.shenaseVazife)).length;
        const linkedSubAmalCount = amalha.filter(
          (a) => a.shenaseBarnameMortabet && linkedBarIdSet.has(a.shenaseBarnameMortabet)
        ).length;
        return (
          <div
            className="fixed inset-0 z-50 bg-[#0b0e24]/60 flex items-center justify-center p-4"
            dir="rtl"
            onClick={() => setPendingBatchTaskDeleteIds(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className={`relative w-full max-w-[350px] p-[2px] font-rooznameh overflow-hidden ${
                isDarkMode
                  ? 'bg-[#111738] text-white'
                  : 'bg-white text-[#1f2275]'
              }`}
              style={{
                boxShadow: `inset 0 0 0 2px ${isDarkMode ? '#5b71e6' : '#1f2275'}, 0 25px 50px -12px rgba(0, 0, 0, 0.25)`,
              }}
            >
              <CarpetCornerBracket position="tr" color="rgba(255,255,255,0.9)" size={10} />
              <CarpetCornerBracket position="tl" color="rgba(255,255,255,0.9)" size={10} />
              <CarpetCornerBracket position="br" color="#9f1239" size={10} />
              <CarpetCornerBracket position="bl" color="#9f1239" size={10} />

              <div className="px-4 py-2.5 text-white flex items-center justify-between gap-2 bg-[#9f1239]">
                <span className="text-[17px] font-bold leading-none translate-y-[1px]">
                  هشدار حذف کارها و وظائف
                </span>
                <button
                  type="button"
                  onClick={() => setPendingBatchTaskDeleteIds(null)}
                  className="w-7 h-7 flex items-center justify-center bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  aria-label="بستن"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 text-[15px] leading-[1.7] text-right">
                <p className="font-bold">
                  آیا از حذف {toPersianDigits(pendingBatchTaskDeleteIds.length)} کار انتخاب‌شده اطمینان دارید؟
                </p>
                <p className="text-[14px] opacity-90">
                  در صورت حذف،{' '}
                  <span className="font-bold text-rose-600 dark:text-rose-300">
                    تمامی برنامه‌های مرتبط با این کارها
                    {linkedBarList.length + linkedDirectAmalCount > 0 &&
                      ` (${toPersianDigits(
                        linkedBarList.length + linkedDirectAmalCount
                      )} برنامه/عمل)`}
                    ، کارهای بدون زمانِ زیرمجموعه برنامه‌های زمان‌دار آن‌ها
                    {linkedSubAmalCount > 0 &&
                      ` (${toPersianDigits(linkedSubAmalCount)} زیرمجموعه)`}
                    {' '}و کلیه داده‌ها و محاسبه‌های مرتبط
                  </span>{' '}
                  برای همیشه حذف خواهند شد.
                </p>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPendingBatchTaskDeleteIds(null)}
                    className={`px-3.5 py-1.5 text-[15px] font-bold border cursor-pointer ${
                      isDarkMode
                        ? 'border-[#4456b8] text-[#dce3ff] hover:bg-[#1a2252]'
                        : 'border-[#1f2275]/30 text-[#1f2275] hover:bg-[#dbe1f6]/50'
                    }`}
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    onClick={confirmBatchDeleteTasks}
                    className="px-4 py-1.5 text-[15px] font-bold text-white bg-[#9f1239] cursor-pointer"
                  >
                    تأیید و حذف کامل
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Offline Banner (only shown when network is offline) */}
      {!isOnline && (
        <div className="fixed bottom-16 left-4 z-50 bg-amber-600 text-white px-3 py-1.5 rounded-lg shadow-lg text-xs font-bold flex items-center gap-1.5 border border-white/20">
          <WifiOff className="w-3.5 h-3.5" />
          <span>حالت آفلاین — ذخیره در SQLite محلی</span>
        </div>
      )}

      {/* Toast Notification (همسان با سبک کتیبه و کارت‌های زیلو) */}
      {toastMessage && (
        <div
          className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] sm:max-w-[390px] w-max px-4 py-2 font-rooznameh font-bold flex items-center gap-2 transition-colors animate-fade-in overflow-hidden ${
            isDarkMode
              ? 'bg-[#111738] text-[#eef2ff]'
              : 'bg-white text-[#1f2275]'
          }`}
          style={{
            boxShadow: `inset 0 0 0 2px ${
              isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP
            }, 0 14px 28px -8px rgba(11, 14, 36, ${isDarkMode ? '0.55' : '0.22'})`,
          }}
          role="status"
          aria-live="polite"
        >
          <CarpetCornerBracket
            position="tr"
            color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
            size={8}
          />
          <CarpetCornerBracket
            position="tl"
            color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
            size={8}
          />
          <CarpetCornerBracket
            position="br"
            color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
            size={8}
          />
          <CarpetCornerBracket
            position="bl"
            color={isDarkMode ? COLOR_DEEP_DARK : COLOR_DEEP}
            size={8}
          />
          <CheckCircle
            className={`w-4 h-4 shrink-0 ${
              isDarkMode ? 'text-[#63cdd1]' : 'text-[#1d6f72]'
            }`}
          />
          <span className="text-[15px] sm:text-[16px] leading-snug translate-y-[1.5px] text-right">
            {toPersianDigits(toastMessage)}
          </span>
        </div>
      )}
    </div>
  );
}
