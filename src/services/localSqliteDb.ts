// موتور ذخیره‌سازی آفلاین SQLite روی مرورگر/موبایل با sql.js + IndexedDB
// ساختار جداول و ستون‌ها منطبق بر مدل‌سازی معنایی سامانه «حرکت» (XMind Schema) و سازگار با مهاجرت خودکار نسخه‌های قبلی

import initSqlJs, { Database, SqlJsStatic } from 'sql.js';
import {
  Amal,
  Arseh,
  Barname,
  Hadaf,
  Karbar,
  KarbarMasjedItem,
  Revayat,
  Vazife,
} from '../types';
import { PlanningDateRange, PlanningRangeRecord, parseJalaliKey } from '../utils/persianDate';
import {
  ARSEH_CONFIG,
  INITIAL_AHDAF,
  INITIAL_AMALHA,
  INITIAL_BARNAMEHA,
  INITIAL_PLANNING_RANGES,
  INITIAL_USER,
  INITIAL_VAZAYEF,
  ensureSystemTasksInVazayef,
} from '../data/initialData';
import {
  INITIAL_REVAYATHA,
  JENSE_REVAYAT_LABELS,
  STORIES_CATALOG_VERSION,
} from '../data/storiesData';

// ساختار کامل تصویر لحظه‌ای (Snapshot) دیتابیس برای همگام‌سازی و پشتیبان‌گیری
export interface HarekatDbSnapshot {
  ahdaf: Hadaf[];
  vazayef: Vazife[];
  barnameha: Barname[];
  amalha: Amal[];
  currentUser: Karbar;
  theme: 'light' | 'dark';
  planningRanges?: PlanningRangeRecord[];
  myMasajed?: KarbarMasjedItem[];
  followedRaviIds?: string[];
  bookmarkedStoryIds?: string[];
  myStoryIds?: string[];
  myIssueIds?: string[];
  userStories?: Revayat[];
}

// نام پایگاه‌داده و کلید نگهداری فایل باینری SQLite در IndexedDB مرورگر
const IDB_NAME = 'harekat_sqlite_storage';
const IDB_STORE = 'sqlite_files';
const IDB_KEY = 'harekat_main_db';
const DEMO_SEED_META_KEY = 'demo_sample_seed_v2';

// کلیدهای قدیمی localStorage برای مهاجرت یک‌باره کاربران قبلی به SQLite
const LEGACY_KEYS = {
  ahdaf: 'harekat_ahdaf_v2',
  vazayef: 'harekat_vazayef_v2',
  barnameha: 'harekat_barnameha_v2',
  amalha: 'harekat_amalha_v2',
  user: 'harekat_user_v2',
  theme: 'harekat_theme',
  planningRange: 'harekat_planning_range_v2',
  planningRanges: 'harekat_planning_ranges_v2',
};

// محدودیت‌های امنیتی برای وارد کردن فایل پشتیبان .db (حداکثر ۵۰ مگابایت + امضای استاندارد ۱۶ بایتی SQLite 3)
const MAX_SQLITE_FILE_BYTES = 50 * 1024 * 1024;
const SQLITE_MAGIC_HEADER = [
  0x53, 0x51, 0x4c, 0x69, 0x74, 0x65, 0x20, 0x66,
  0x6f, 0x72, 0x6d, 0x61, 0x74, 0x20, 0x33, 0x00,
];

// نگه‌دارنده‌های singleton موتور sql.js، صف نوشتن و تایمر ادغام (Debounce) برای روانی ذخیره
let sqlJsPromise: Promise<SqlJsStatic> | null = null;
let dbInstance: Database | null = null;
let dbInitPromise: Promise<Database> | null = null;
let writeQueue: Promise<void> = Promise.resolve();
let pendingSyncSnapshot: HarekatDbSnapshot | null = null;
let syncDebounceTimer: ReturnType<typeof setTimeout> | null = null;
let lifecycleListenersRegistered = false;

// تجزیه‌گر امن JSON برای جلوگیری از آلودگی پروتوتایپ (__proto__ / constructor / prototype)
export function safeJsonParse<T>(raw: string | null | undefined, fallback: T): T {
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = JSON.parse(raw, (key, value) => {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
        return undefined;
      }
      return value;
    });
    return parsed as T;
  } catch {
    return fallback;
  }
}

// بررسی امضای معتبر فایل SQLite 3 در ۱۶ بایت ابتدایی فایل ورودی
function hasValidSqliteHeader(bytes: Uint8Array): boolean {
  if (bytes.byteLength < SQLITE_MAGIC_HEADER.length) return false;
  for (let i = 0; i < SQLITE_MAGIC_HEADER.length; i += 1) {
    if (bytes[i] !== SQLITE_MAGIC_HEADER[i]) return false;
  }
  return true;
}

// بارگذاری تنبل موتور WebAssembly sql.js (فقط یک‌بار اجرا می‌شود)
function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: () => '/sql-wasm.wasm',
    });
  }
  return sqlJsPromise;
}

// باز کردن اتصال امن به IndexedDB برای خواندن/نوشتن فایل باینری SQLite
function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

// خواندن بایت‌های ذخیره‌شده دیتابیس SQLite از IndexedDB با بستن خودکار هندل اتصال
async function readDbBytesFromIdb(): Promise<Uint8Array | null> {
  let idb: IDBDatabase | null = null;
  try {
    idb = await openIdb();
    return await new Promise((resolve, reject) => {
      const tx = idb!.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (val instanceof Uint8Array) resolve(val);
        else if (val instanceof ArrayBuffer) resolve(new Uint8Array(val));
        else resolve(null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  } finally {
    idb?.close();
  }
}

// نوشتن بایت‌های به‌روزشده دیتابیس SQLite در IndexedDB با بستن امن اتصال
async function writeDbBytesToIdb(bytes: Uint8Array): Promise<void> {
  let idb: IDBDatabase | null = null;
  try {
    idb = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = idb!.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(bytes, IDB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || req.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB transaction aborted'));
    });
  } catch (err) {
    console.error('Failed to persist SQLite DB to IndexedDB:', err);
  } finally {
    idb?.close();
  }
}

function getTableColumns(db: Database, tableName: string): Set<string> {
  const cols = new Set<string>();
  const res = db.exec(`PRAGMA table_info(${tableName})`);
  if (res[0]) {
    for (const row of res[0].values) {
      cols.add(String(row[1]));
    }
  }
  return cols;
}

function tableExists(db: Database, tableName: string): boolean {
  const res = db.exec(
    `SELECT name FROM sqlite_master WHERE type='table' AND lower(name) = lower('${tableName}') LIMIT 1`
  );
  return Boolean(res[0]?.values?.[0]?.[0]);
}

function createXmindSchemaTables(db: Database): void {
  db.run(`
    CREATE TABLE IF NOT EXISTS Karbar (
      ShenaseKarbar TEXT PRIMARY KEY,
      Nam TEXT NOT NULL,
      NamKhanevadegi TEXT NOT NULL,
      ShomareKarbar TEXT,
      TarikhTavalod TEXT,
      RamzObor TEXT,
      Email TEXT,
      JensiatKarbar TEXT,
      NamayeKarbar TEXT,
      Masjed TEXT,
      Shahr TEXT,
      Ostan TEXT,
      ZamanEijad TEXT,
      TarikhEijad TEXT,
      SaatEijad TEXT,
      ZamanTaghir TEXT,
      TarikhTaghir TEXT,
      SaatTaghir TEXT
    );

    CREATE TABLE IF NOT EXISTS ArsehayeZendegi (
      ShenaseArse INTEGER PRIMARY KEY,
      OnvanArse TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Ahdaf (
      ShenaseHadaf TEXT PRIMARY KEY,
      ShenaseKarbar TEXT NOT NULL,
      ShenaseArse INTEGER NOT NULL,
      OnvanHadaf TEXT NOT NULL,
      TozihatHadaf TEXT,
      Ofogh TEXT NOT NULL,
      NamayeKar TEXT NOT NULL,
      Ahammiat INTEGER NOT NULL DEFAULT 3,
      MeghdarPishraft INTEGER NOT NULL DEFAULT 0,
      ShakhesSanjesh TEXT,
      Mohlat TEXT,
      ZamanResidanTitr TEXT,
      ZamanResidanTarikh TEXT,
      BarchasbJson TEXT,
      TahaqoqYafte INTEGER NOT NULL DEFAULT 0,
      ZamanEijad TEXT NOT NULL,
      TarikhEijad TEXT,
      SaatEijad TEXT,
      ZamanTaghir TEXT,
      TarikhTaghir TEXT,
      SaatTaghir TEXT,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS KarhayeZamanDar (
      ShenaseKarKZD TEXT PRIMARY KEY,
      ShenaseKarbar TEXT NOT NULL,
      ShenaseArse INTEGER NOT NULL,
      OnvanKar TEXT NOT NULL,
      TozihatKar TEXT,
      NamayeKar TEXT NOT NULL,
      MizanZamanEjra INTEGER,
      Makan TEXT,
      TekrarPaziri TEXT,
      Shekastani INTEGER NOT NULL DEFAULT 0,
      Zarorat INTEGER,
      Ahammiat INTEGER,
      AyamHafteJson TEXT,
      ZamanEijad TEXT NOT NULL,
      TarikhEijad TEXT,
      SaatEijad TEXT,
      ZamanTaghir TEXT,
      TarikhTaghir TEXT,
      SaatTaghir TEXT,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS KarhayeBedoneZaman (
      ShenaseKarKBZ TEXT PRIMARY KEY,
      ShenaseKarbar TEXT NOT NULL,
      ShenaseArse INTEGER NOT NULL,
      OnvanKar TEXT NOT NULL,
      TozihatKar TEXT,
      NamayeKar TEXT NOT NULL,
      Makan TEXT,
      TekrarPaziri TEXT,
      Zarorat INTEGER,
      Ahammiat INTEGER,
      AyamHafteJson TEXT,
      ZamanEijad TEXT NOT NULL,
      TarikhEijad TEXT,
      SaatEijad TEXT,
      ZamanTaghir TEXT,
      TarikhTaghir TEXT,
      SaatTaghir TEXT,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS BarchasbKarKZD (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      ShenaseKarKZD TEXT NOT NULL,
      Barchasb TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS BarchasbKarKBZ (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      ShenaseKarKBZ TEXT NOT NULL,
      Barchasb TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS BarnameKZD (
      ShenaseBarnameKZD TEXT PRIMARY KEY,
      ShenaseKarKZD TEXT NOT NULL,
      MizanZamanEjraBarname INTEGER NOT NULL,
      ZamanAnjam INTEGER,
      TarikhAnjam TEXT NOT NULL,
      TarikhOnvan TEXT NOT NULL,
      SaatShoro TEXT NOT NULL,
      SaatPayan TEXT NOT NULL,
      Vazeiyat INTEGER NOT NULL DEFAULT 0,
      RadShode INTEGER NOT NULL DEFAULT 0,
      TozihatVazeiyat TEXT,
      ShenaseKarJaygozin TEXT,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS BarnameKBZ (
      ShenaseBarnameKBZ TEXT PRIMARY KEY,
      ShenaseKarKBZ TEXT NOT NULL,
      TarikhAnjam TEXT NOT NULL,
      TarikhOnvan TEXT NOT NULL,
      Vazeiyat INTEGER NOT NULL DEFAULT 0,
      RadShode INTEGER NOT NULL DEFAULT 0,
      Tozihat TEXT,
      TozihatVazeiyat TEXT,
      ZamanAnjam INTEGER,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS BarnameKBZBarnameKZD (
      ShenaseBarnameKBZ TEXT PRIMARY KEY,
      ShenaseBarnameKZD TEXT NOT NULL,
      ShenaseKarKBZ TEXT NOT NULL,
      TarikhAnjam TEXT NOT NULL,
      TarikhOnvan TEXT NOT NULL,
      Vazeiyat INTEGER NOT NULL DEFAULT 0,
      RadShode INTEGER NOT NULL DEFAULT 0,
      Tozihat TEXT,
      TozihatVazeiyat TEXT,
      ZamanAnjam INTEGER,
      SortOrder INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS BazehayeBarnameriziKarbaran (
      Id TEXT PRIMARY KEY,
      ShenaseKarbar TEXT NOT NULL,
      TarikhShoroBarnamerizi TEXT NOT NULL,
      TedadRoz INTEGER NOT NULL,
      TarikhPayanDadanBeBarname TEXT NOT NULL,
      Visible INTEGER NOT NULL DEFAULT 1,
      CreatedAt TEXT,
      MizanMovaffaghiat INTEGER
    );

    CREATE TABLE IF NOT EXISTS KarbariShabakeMasajed (
      ShenaseKarbari TEXT PRIMARY KEY,
      NamMasjed TEXT NOT NULL,
      SathKarbari TEXT NOT NULL,
      SathKarbariBalaDasti TEXT,
      ShenaseKarbariBalaDasti TEXT,
      NamayeKarbari TEXT,
      SehatSanji TEXT
    );

    CREATE TABLE IF NOT EXISTS KarbarMasajed (
      Id TEXT PRIMARY KEY,
      ShenaseKarbar TEXT NOT NULL,
      MasjedKarbar TEXT NOT NULL,
      Bakhsh TEXT,
      Ostan TEXT,
      SehatSanji TEXT
    );

    CREATE TABLE IF NOT EXISTS KarbarRavabet (
      ShenaseKarbar TEXT NOT NULL,
      ShenaseKarbarMontakhab TEXT NOT NULL,
      Nesbat TEXT NOT NULL,
      PRIMARY KEY (ShenaseKarbar, ShenaseKarbarMontakhab, Nesbat)
    );

    CREATE TABLE IF NOT EXISTS Revayatha (
      ShenaseRevayat TEXT PRIMARY KEY,
      ShenaseRavi TEXT NOT NULL,
      Category TEXT NOT NULL,
      TemplateRatio TEXT NOT NULL,
      OnvanRevayat TEXT NOT NULL,
      ZirOnvanRevayat TEXT,
      CoverImage TEXT,
      RaviName TEXT NOT NULL,
      RaviType TEXT NOT NULL,
      RaviAvatar TEXT,
      ZamanShenidanRevayat INTEGER NOT NULL DEFAULT 0,
      EntesharOmomi INTEGER NOT NULL DEFAULT 1,
      ArsehAsli INTEGER NOT NULL DEFAULT 0,
      RecommendedById TEXT,
      RecommendedByName TEXT,
      RecommendedByAvatar TEXT,
      ZamanEijad TEXT,
      TarikhEijad TEXT,
      SaatEijad TEXT,
      PayloadJson TEXT
    );

    CREATE TABLE IF NOT EXISTS ArsehayeRevayat (
      ShenaseRevayat TEXT NOT NULL,
      ShenaseArse INTEGER NOT NULL,
      PRIMARY KEY (ShenaseRevayat, ShenaseArse)
    );

    CREATE TABLE IF NOT EXISTS AnvaeJenseRevayat (
      ShenaseJense TEXT PRIMARY KEY,
      OnvanJense TEXT NOT NULL,
      TozihatJense TEXT
    );

    CREATE TABLE IF NOT EXISTS JenseRevayat (
      ShenaseRevayat TEXT NOT NULL,
      ShenaseJense TEXT NOT NULL,
      PRIMARY KEY (ShenaseRevayat, ShenaseJense)
    );

    CREATE TABLE IF NOT EXISTS BarchasbRevayat (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      ShenaseRevayat TEXT NOT NULL,
      Barchasb TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS KarhayeRevayat (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      ShenaseRevayat TEXT NOT NULL,
      OnvanKar TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS NiazmandihayeRevayat (
      Id TEXT PRIMARY KEY,
      ShenaseRevayat TEXT NOT NULL,
      OnvanNiaz TEXT NOT NULL,
      TozihatNiaz TEXT,
      DastebandiNiaz TEXT NOT NULL,
      ShomareTartibChinesh INTEGER NOT NULL DEFAULT 1,
      ShomareNiaz INTEGER
    );

    CREATE TABLE IF NOT EXISTS RavianDigar (
      Id INTEGER PRIMARY KEY AUTOINCREMENT,
      ShenaseRevayat TEXT NOT NULL,
      ShenaseRaviDigar TEXT NOT NULL,
      Nam TEXT NOT NULL,
      ShomareTartib INTEGER NOT NULL DEFAULT 1,
      VazeiatDarkhast TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS MasalehayeMan (
      ShenaseKarbar TEXT NOT NULL,
      ShenaseRevayat TEXT NOT NULL,
      PRIMARY KEY (ShenaseKarbar, ShenaseRevayat)
    );

    CREATE TABLE IF NOT EXISTS RevayathayeMan (
      ShenaseKarbar TEXT NOT NULL,
      ShenaseRevayat TEXT NOT NULL,
      PRIMARY KEY (ShenaseKarbar, ShenaseRevayat)
    );

    CREATE TABLE IF NOT EXISTS RevayathayeNeshanShode (
      ShenaseKarbar TEXT NOT NULL,
      ShenaseRevayat TEXT NOT NULL,
      PRIMARY KEY (ShenaseKarbar, ShenaseRevayat)
    );

    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY,
      value TEXT
    );
  `);
}

function seedStaticReferenceTables(db: Database): void {
  const stmtArse = db.prepare(
    `INSERT OR REPLACE INTO ArsehayeZendegi (ShenaseArse, OnvanArse) VALUES (?, ?)`
  );
  ARSEH_CONFIG.forEach((a) => {
    stmtArse.run([a.id, a.titleFa]);
  });
  stmtArse.free();

  const stmtJense = db.prepare(
    `INSERT OR REPLACE INTO AnvaeJenseRevayat (ShenaseJense, OnvanJense, TozihatJense) VALUES (?, ?, ?)`
  );
  Object.entries(JENSE_REVAYAT_LABELS).forEach(([id, info]) => {
    stmtJense.run([id, info.label, info.description]);
  });
  stmtJense.free();

  const verRes = db.exec(`SELECT value FROM app_meta WHERE key = 'stories_catalog_version' LIMIT 1`);
  const storedCatalogVersion = String(verRes[0]?.values?.[0]?.[0] ?? '');
  const countRev = db.exec(`SELECT COUNT(*) FROM Revayatha`);
  const isEmptyRev = Number(countRev[0]?.values?.[0]?.[0] ?? 0) === 0;

  if (isEmptyRev || storedCatalogVersion !== STORIES_CATALOG_VERSION) {
    const validIds = INITIAL_REVAYATHA.map((r) => r.shenaseRevayat);
    if (!isEmptyRev && validIds.length > 0) {
      const placeholders = validIds.map(() => '?').join(', ');
      db.run(
        `DELETE FROM Revayatha
         WHERE ShenaseRevayat NOT IN (${placeholders})
           AND ShenaseRevayat NOT LIKE 'rev-user-%'
           AND ShenaseRevayat NOT IN (SELECT ShenaseRevayat FROM RevayathayeMan)
           AND ShenaseRevayat NOT IN (SELECT ShenaseRevayat FROM RevayathayeNeshanShode)`,
        validIds
      );
    }
    upsertRevayathaRows(db, INITIAL_REVAYATHA);
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('stories_catalog_version', ?)`, [
      STORIES_CATALOG_VERSION,
    ]);
  }
}

function upsertRevayathaRows(db: Database, list: Revayat[]): void {
  const stmtRev = db.prepare(`
    INSERT OR REPLACE INTO Revayatha (
      ShenaseRevayat, ShenaseRavi, Category, TemplateRatio, OnvanRevayat, ZirOnvanRevayat,
      CoverImage, RaviName, RaviType, RaviAvatar, ZamanShenidanRevayat, EntesharOmomi,
      ArsehAsli, RecommendedById, RecommendedByName, RecommendedByAvatar,
      ZamanEijad, TarikhEijad, SaatEijad, PayloadJson
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtArseRev = db.prepare(
    `INSERT OR REPLACE INTO ArsehayeRevayat (ShenaseRevayat, ShenaseArse) VALUES (?, ?)`
  );
  const stmtJenseRev = db.prepare(
    `INSERT OR REPLACE INTO JenseRevayat (ShenaseRevayat, ShenaseJense) VALUES (?, ?)`
  );
  const stmtTagRev = db.prepare(
    `INSERT INTO BarchasbRevayat (ShenaseRevayat, Barchasb) VALUES (?, ?)`
  );
  const stmtKarRev = db.prepare(
    `INSERT INTO KarhayeRevayat (ShenaseRevayat, OnvanKar) VALUES (?, ?)`
  );
  const stmtNiazRev = db.prepare(`
    INSERT OR REPLACE INTO NiazmandihayeRevayat (
      Id, ShenaseRevayat, OnvanNiaz, TozihatNiaz, DastebandiNiaz, ShomareTartibChinesh, ShomareNiaz
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const stmtRaviDigar = db.prepare(`
    INSERT INTO RavianDigar (
      ShenaseRevayat, ShenaseRaviDigar, Nam, ShomareTartib, VazeiatDarkhast
    ) VALUES (?, ?, ?, ?, ?)
  `);

  for (const r of list) {
    stmtRev.run([
      r.shenaseRevayat,
      r.shenaseRavi,
      r.category,
      r.templateRatio,
      r.onvanRevayat,
      r.zirOnvanRevayat ?? null,
      r.coverImage ?? null,
      r.raviName,
      r.raviType,
      r.raviAvatar ?? null,
      r.zamanShenidanRevayat ?? 0,
      r.entesharOmomi ? 1 : 0,
      r.arseh,
      r.recommendedById ?? null,
      r.recommendedByName ?? null,
      r.recommendedByAvatar ?? null,
      r.tarikhEijad ?? null,
      r.tarikhEijad ?? null,
      r.saatEijad ?? null,
      JSON.stringify(r),
    ]);

    db.run(`DELETE FROM ArsehayeRevayat WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    r.arsehHa.forEach((aId) => stmtArseRev.run([r.shenaseRevayat, aId]));

    db.run(`DELETE FROM JenseRevayat WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    stmtJenseRev.run([r.shenaseRevayat, r.jenseRevayat]);

    db.run(`DELETE FROM BarchasbRevayat WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    (r.barchasbHa || []).forEach((tag) => stmtTagRev.run([r.shenaseRevayat, tag]));

    db.run(`DELETE FROM KarhayeRevayat WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    (r.relatedTaskTitles || []).forEach((t) => stmtKarRev.run([r.shenaseRevayat, t]));

    db.run(`DELETE FROM NiazmandihayeRevayat WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    (r.niazmandiHa || []).forEach((n) =>
      stmtNiazRev.run([
        n.id,
        r.shenaseRevayat,
        n.onvanNiaz,
        n.tozihatNiaz ?? null,
        n.dastebandiNiaz,
        n.shomareTartibChinesh ?? 1,
        n.shomareNiaz ?? null,
      ])
    );

    db.run(`DELETE FROM RavianDigar WHERE ShenaseRevayat = ?`, [r.shenaseRevayat]);
    (r.ravianDigar || []).forEach((rd) =>
      stmtRaviDigar.run([
        r.shenaseRevayat,
        rd.shenaseRaviDigar,
        rd.nam,
        rd.shomareTartib,
        rd.vazeiatDarkhast,
      ])
    );
  }

  stmtRev.free();
  stmtArseRev.free();
  stmtJenseRev.free();
  stmtTagRev.free();
  stmtKarRev.free();
  stmtNiazRev.free();
  stmtRaviDigar.free();
}

// مهاجرت بدون افت داده از جداول قدیمی (ahdaf/vazayef/barnameha/amalha/karbar) به ساختار XMind
function migrateLegacyTablesIfPresent(db: Database): void {
  const hasLegacyAhdaf =
    tableExists(db, 'ahdaf') && getTableColumns(db, 'ahdaf').has('shenaseh_hadaf');
  const hasLegacyKarbar =
    tableExists(db, 'karbar') && getTableColumns(db, 'karbar').has('shenase_karbar');
  const hasLegacyVazayef = tableExists(db, 'vazayef');
  const hasLegacyBarnameha = tableExists(db, 'barnameha');
  const hasLegacyAmalha = tableExists(db, 'amalha');

  if (
    !hasLegacyAhdaf &&
    !hasLegacyKarbar &&
    !hasLegacyVazayef &&
    !hasLegacyBarnameha &&
    !hasLegacyAmalha
  ) {
    return;
  }

  const parseJsonArr = (val: unknown): string[] | undefined => {
    if (typeof val !== 'string' || !val) return undefined;
    const parsed = safeJsonParse<unknown>(val, null);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : undefined;
  };

  let legacyUser: Karbar = INITIAL_USER;
  if (hasLegacyKarbar) {
    const resU = db.exec(
      `SELECT shenase_karbar, nam, nam_khanevadegi, shomare_tamas, jensiyat, masjed, shahr, ostan FROM karbar LIMIT 1`
    );
    if (resU[0]?.values?.[0]) {
      const r = resU[0].values[0];
      legacyUser = {
        shenaseKarbar: String(r[0]),
        nam: String(r[1]),
        namKhanevadegi: String(r[2]),
        shomareTamas: r[3] != null ? String(r[3]) : undefined,
        jensiyat: r[4] != null ? (String(r[4]) as Karbar['jensiyat']) : undefined,
        masjed: r[5] != null ? String(r[5]) : undefined,
        shahr: r[6] != null ? String(r[6]) : undefined,
        ostan: r[7] != null ? String(r[7]) : undefined,
      };
    }
  }

  const legacyAhdaf: Hadaf[] = [];
  if (hasLegacyAhdaf) {
    const aCols = getTableColumns(db, 'ahdaf');
    const selectTarikh = aCols.has('tarikh_hadaf') ? 'tarikh_hadaf' : 'NULL';
    const resH = db.exec(`
      SELECT shenaseh_hadaf, onvan, tozihat, ofogh, arseh_kar, namaye_kar,
             ahammiat, meghdar_pishraft, shakhes_sanjesh, mohlat, ${selectTarikh},
             barchasb_json, tahaqoq_yafte, zaman_eijad
      FROM ahdaf ORDER BY sort_order ASC
    `);
    if (resH[0]) {
      for (const r of resH[0].values) {
        legacyAhdaf.push({
          shenasehHadaf: String(r[0]),
          onvan: String(r[1]),
          tozihat: r[2] != null ? String(r[2]) : undefined,
          ofogh: String(r[3]) as Hadaf['ofogh'],
          arsehKar: Number(r[4]) as Arseh,
          namayeKar: String(r[5]) as Hadaf['namayeKar'],
          ahammiat: Number(r[6]),
          meghdarPishraft: Number(r[7] ?? 0),
          shakhesSanjesh: r[8] != null ? String(r[8]) : undefined,
          mohlat: r[9] != null ? String(r[9]) : undefined,
          tarikhHadaf: r[10] != null ? String(r[10]) : undefined,
          barchasb: parseJsonArr(r[11]),
          tahaqoqYafte: Boolean(r[12]),
          zamanEijad: String(r[13]),
        });
      }
    }
  }

  const legacyVazayef: Vazife[] = [];
  if (hasLegacyVazayef) {
    const resV = db.exec(`
      SELECT shenaseh_vazife, onvan, tozihat, mizan_zaman_ejra, makan, namaye_kar,
             arseh_kar, barchasb_json, shekastani, sabet, ahammiat, zarorat,
             tekrar, ayam_hafte_json, zaman_eijad
      FROM vazayef ORDER BY sort_order ASC
    `);
    if (resV[0]) {
      for (const r of resV[0].values) {
        legacyVazayef.push({
          shenasehVazife: String(r[0]),
          onvan: String(r[1]),
          tozihat: r[2] != null ? String(r[2]) : undefined,
          mizanZamanEjra: r[3] != null ? Number(r[3]) : undefined,
          makan: r[4] != null ? String(r[4]) : undefined,
          namayeKar: String(r[5]) as Vazife['namayeKar'],
          arsehKar: Number(r[6]) as Arseh,
          barchasb: parseJsonArr(r[7]),
          shekastani: Boolean(r[8]),
          sabet: Boolean(r[9]),
          ahammiat: r[10] != null && Number(r[10]) >= 1 ? Number(r[10]) : undefined,
          zarorat: r[11] != null && Number(r[11]) >= 1 ? Number(r[11]) : undefined,
          tekrar: r[12] != null ? (String(r[12]) as Vazife['tekrar']) : undefined,
          ayamHafte: parseJsonArr(r[13]),
          zamanEijad: String(r[14]),
        });
      }
    }
  }

  const legacyBarnameha: Barname[] = [];
  if (hasLegacyBarnameha) {
    const resB = db.exec(`
      SELECT shenase_barname, shenase_vazife, tarikh, tarikh_onvan, saat_anjam,
             saat_payan, mizan_zaman_ejra, anjam_shode, rad_shode, zaman_sarf_shode,
             tozihat_vazeiyat, shenaseh_vazife_jaygozin
      FROM barnameha ORDER BY sort_order ASC
    `);
    if (resB[0]) {
      for (const r of resB[0].values) {
        legacyBarnameha.push({
          shenaseBarname: String(r[0]),
          shenaseVazife: String(r[1]),
          tarikh: String(r[2]),
          tarikhOnvan: String(r[3]),
          saatAnjam: String(r[4]),
          saatPayan: String(r[5]),
          mizanZamanEjra: Number(r[6]),
          anjamShode: Boolean(r[7]),
          radShode: Boolean(r[8]),
          zamanSarfShode: r[9] != null ? Number(r[9]) : undefined,
          tozihatVazeiyat: r[10] != null ? String(r[10]) : undefined,
          shenasehVazifeJaygozin: r[11] != null ? String(r[11]) : undefined,
        });
      }
    }
  }

  const legacyAmalha: Amal[] = [];
  if (hasLegacyAmalha) {
    const amCols = getTableColumns(db, 'amalha');
    const selectRad = amCols.has('rad_shode') ? 'rad_shode' : '0';
    const resA = db.exec(`
      SELECT shenase_amal, shenase_vazife, shenase_barname_mortabet, tarikh,
             tarikh_onvan, anjam_shode, ${selectRad}, tozihat, tozihat_vazeiyat, zaman_sarf_shode
      FROM amalha ORDER BY sort_order ASC
    `);
    if (resA[0]) {
      for (const r of resA[0].values) {
        legacyAmalha.push({
          shenaseAmal: String(r[0]),
          shenaseVazife: String(r[1]),
          shenaseBarnameMortabet: r[2] != null ? String(r[2]) : undefined,
          tarikh: String(r[3]),
          tarikhOnvan: String(r[4]),
          anjamShode: Boolean(r[5]),
          radShode: Boolean(r[6]),
          tozihat: r[7] != null ? String(r[7]) : undefined,
          tozihatVazeiyat: r[8] != null ? String(r[8]) : undefined,
          zamanSarfShode: r[9] != null ? Number(r[9]) : undefined,
        });
      }
    }
  }

  let legacyTheme: 'light' | 'dark' = 'dark';
  let legacyRanges: PlanningRangeRecord[] = [];
  if (tableExists(db, 'app_meta')) {
    const resT = db.exec(`SELECT value FROM app_meta WHERE key = 'theme' LIMIT 1`);
    if (resT[0]?.values?.[0]?.[0] === 'light') legacyTheme = 'light';
    const resPr = db.exec(`SELECT value FROM app_meta WHERE key = 'planning_ranges' LIMIT 1`);
    if (resPr[0]?.values?.[0]?.[0]) {
      const parsed = safeJsonParse<unknown>(String(resPr[0].values[0][0]), null);
      if (Array.isArray(parsed)) legacyRanges = sanitizePlanningRanges(parsed);
    }
  }

  db.run(`
    DROP TABLE IF EXISTS ahdaf;
    DROP TABLE IF EXISTS vazayef;
    DROP TABLE IF EXISTS barnameha;
    DROP TABLE IF EXISTS amalha;
    DROP TABLE IF EXISTS karbar;
  `);

  createXmindSchemaTables(db);
  seedStaticReferenceTables(db);
  writeSnapshotToSqlite(db, {
    ahdaf: legacyAhdaf,
    vazayef: ensureSystemTasksInVazayef(legacyVazayef),
    barnameha: legacyBarnameha,
    amalha: legacyAmalha,
    currentUser: legacyUser,
    theme: legacyTheme,
    planningRanges: legacyRanges,
  });
}

// اطمینان از وجود تمام جداول، ستون‌های مدل معنایی XMind و مهاجرت ایمن داده‌های قبلی
function ensureSchema(db: Database): void {
  migrateLegacyTablesIfPresent(db);
  createXmindSchemaTables(db);
  seedStaticReferenceTables(db);

  // بذرگذاری یک‌باره اهداف اولیه برای دیتابیس‌های خالی
  const seeded = db.exec(`SELECT value FROM app_meta WHERE key = 'ahdaf_seeded' LIMIT 1`);
  const alreadySeeded = Boolean(seeded[0] && seeded[0].values[0]);
  if (!alreadySeeded) {
    const countRes = db.exec(`SELECT COUNT(*) FROM Ahdaf`);
    const existingCount = Number(countRes[0]?.values?.[0]?.[0] ?? 0);
    if (existingCount === 0) {
      const legacyAhdaf = readLegacyAhdafList();
      const stmtHadaf = db.prepare(`
        INSERT OR IGNORE INTO Ahdaf (
          ShenaseHadaf, ShenaseKarbar, ShenaseArse, OnvanHadaf, TozihatHadaf, Ofogh,
          NamayeKar, Ahammiat, MeghdarPishraft, ShakhesSanjesh, Mohlat, ZamanResidanTitr,
          ZamanResidanTarikh, BarchasbJson, TahaqoqYafte, ZamanEijad, SortOrder
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      legacyAhdaf.forEach((h, idx) => {
        stmtHadaf.run([
          h.shenasehHadaf,
          INITIAL_USER.shenaseKarbar,
          h.arsehKar,
          h.onvan,
          h.tozihat ?? null,
          h.ofogh,
          h.namayeKar,
          h.ahammiat ?? 3,
          h.meghdarPishraft ?? 0,
          h.shakhesSanjesh ?? null,
          h.mohlat ?? null,
          h.mohlat ?? null,
          h.tarikhHadaf ?? null,
          h.barchasb ? JSON.stringify(h.barchasb) : null,
          h.tahaqoqYafte ? 1 : 0,
          h.zamanEijad,
          idx,
        ]);
      });
      stmtHadaf.free();
    }
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('ahdaf_seeded', '1')`);
  }
}

// خواندن ایمن لیست اهداف قدیمی از localStorage در زمان مهاجرت اولیه
function readLegacyAhdafList(): Hadaf[] {
  try {
    const raw = localStorage.getItem(LEGACY_KEYS.ahdaf);
    const parsed = safeJsonParse<unknown>(raw, null);
    if (Array.isArray(parsed)) return parsed as Hadaf[];
  } catch {
    // نادیده گرفتن خطای دسترسی به localStorage
  }
  return INITIAL_AHDAF;
}

// خواندن تمام داده‌های legacy از localStorage هنگام اولین راه‌اندازی SQLite
function readLegacyLocalStorageSnapshot(): HarekatDbSnapshot {
  const safeParseStorage = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return fallback;
      const parsed = safeJsonParse<unknown>(raw, fallback);
      if (Array.isArray(fallback) && !Array.isArray(parsed)) return fallback;
      if (parsed === null || typeof parsed !== typeof fallback) return fallback;
      return parsed as T;
    } catch {
      return fallback;
    }
  };

  let theme: 'light' | 'dark' = 'dark';
  try {
    if (localStorage.getItem(LEGACY_KEYS.theme) === 'light') {
      theme = 'light';
    }
  } catch {
    // نادیده گرفتن خطای حافظه
  }

  let planningRanges: PlanningRangeRecord[] = [];
  try {
    const rawList = localStorage.getItem(LEGACY_KEYS.planningRanges);
    if (rawList) {
      const parsed = safeJsonParse<unknown>(rawList, null);
      if (Array.isArray(parsed)) planningRanges = sanitizePlanningRanges(parsed);
    } else {
      const rawPr = localStorage.getItem(LEGACY_KEYS.planningRange);
      if (rawPr) {
        const single = safeJsonParse<PlanningDateRange | null>(rawPr, null);
        if (single?.startKey && single?.endKey) {
          planningRanges = sanitizePlanningRanges([
            {
              ...single,
              id: 'pr-migrated',
              visible: true,
              createdAt: new Date().toISOString(),
            },
          ]);
        }
      }
    }
  } catch {
    // نادیده گرفتن خطای خواندن بازه‌ها
  }

  return {
    ahdaf: safeParseStorage<Hadaf[]>(LEGACY_KEYS.ahdaf, INITIAL_AHDAF),
    vazayef: safeParseStorage<Vazife[]>(LEGACY_KEYS.vazayef, INITIAL_VAZAYEF),
    barnameha: safeParseStorage<Barname[]>(LEGACY_KEYS.barnameha, INITIAL_BARNAMEHA),
    amalha: safeParseStorage<Amal[]>(LEGACY_KEYS.amalha, INITIAL_AMALHA),
    currentUser: safeParseStorage<Karbar>(LEGACY_KEYS.user, INITIAL_USER),
    theme,
    planningRanges: planningRanges.length > 0 ? planningRanges : INITIAL_PLANNING_RANGES,
  };
}

// اعتبارسنجی و پاک‌سازی لیست بازه‌های برنامه‌ریزی برای جلوگیری از داده‌های خراب یا نامعتبر
function sanitizePlanningRanges(rawList: unknown[]): PlanningRangeRecord[] {
  const valid: PlanningRangeRecord[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<PlanningRangeRecord>;
    if (typeof rec.startKey !== 'string' || typeof rec.endKey !== 'string') continue;
    if (!parseJalaliKey(rec.startKey) || !parseJalaliKey(rec.endKey)) continue;
    valid.push({
      id: typeof rec.id === 'string' && rec.id ? rec.id : `pr-${valid.length + 1}`,
      startKey: rec.startKey,
      endKey: rec.endKey,
      lengthDays:
        typeof rec.lengthDays === 'number' && Number.isFinite(rec.lengthDays)
          ? Math.max(1, Math.min(60, Math.round(rec.lengthDays)))
          : 1,
      visible: typeof rec.visible === 'boolean' ? rec.visible : true,
      createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : new Date().toISOString(),
    });
  }
  return valid;
}

// ذخیره یکپارچه کل snapshot درون یک تراکنش اتمیک SQLite (منطبق بر جداول معنایی XMind)
function writeSnapshotToSqlite(db: Database, snapshot: HarekatDbSnapshot): void {
  ensureSchema(db);
  const ownerId = snapshot.currentUser.shenaseKarbar || INITIAL_USER.shenaseKarbar;

  db.run('BEGIN TRANSACTION');
  try {
    // ۱. ثبت اطلاعات کاربر در جدول Karbar
    db.run('DELETE FROM Karbar');
    const stmtUser = db.prepare(`
      INSERT INTO Karbar (
        ShenaseKarbar, Nam, NamKhanevadegi, ShomareKarbar, TarikhTavalod,
        Email, JensiatKarbar, NamayeKarbar, Masjed, Shahr, Ostan
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const u = snapshot.currentUser;
    stmtUser.run([
      u.shenaseKarbar,
      u.nam,
      u.namKhanevadegi,
      u.shomareTamas ?? null,
      u.tarikhTavalod ?? null,
      u.email ?? null,
      u.jensiyat ?? null,
      u.namayeKarbar ?? null,
      u.masjed ?? null,
      u.shahr ?? null,
      u.ostan ?? null,
    ]);
    stmtUser.free();

    // ۲. ثبت اهداف در جدول Ahdaf
    db.run('DELETE FROM Ahdaf');
    const stmtHadaf = db.prepare(`
      INSERT INTO Ahdaf (
        ShenaseHadaf, ShenaseKarbar, ShenaseArse, OnvanHadaf, TozihatHadaf, Ofogh,
        NamayeKar, Ahammiat, MeghdarPishraft, ShakhesSanjesh, Mohlat, ZamanResidanTitr,
        ZamanResidanTarikh, BarchasbJson, TahaqoqYafte, ZamanEijad, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    snapshot.ahdaf.forEach((h, idx) => {
      stmtHadaf.run([
        h.shenasehHadaf,
        ownerId,
        h.arsehKar,
        h.onvan,
        h.tozihat ?? null,
        h.ofogh,
        h.namayeKar,
        h.ahammiat ?? 3,
        Math.max(0, Math.min(100, Math.round(h.meghdarPishraft ?? 0))),
        h.shakhesSanjesh ?? null,
        h.mohlat ?? null,
        h.mohlat ?? null,
        h.tarikhHadaf ?? null,
        h.barchasb ? JSON.stringify(h.barchasb) : null,
        h.tahaqoqYafte ? 1 : 0,
        h.zamanEijad,
        idx,
      ]);
    });
    stmtHadaf.free();

    // ۳. تفکیک کارها و وظائف به دو جدول KarhayeZamanDar (KZD) و KarhayeBedoneZaman (KBZ) + جداول برچسب‌ها
    db.run('DELETE FROM KarhayeZamanDar');
    db.run('DELETE FROM KarhayeBedoneZaman');
    db.run('DELETE FROM BarchasbKarKZD');
    db.run('DELETE FROM BarchasbKarKBZ');

    const stmtKzd = db.prepare(`
      INSERT INTO KarhayeZamanDar (
        ShenaseKarKZD, ShenaseKarbar, ShenaseArse, OnvanKar, TozihatKar, NamayeKar,
        MizanZamanEjra, Makan, TekrarPaziri, Shekastani, Zarorat, Ahammiat,
        AyamHafteJson, ZamanEijad, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const stmtKbz = db.prepare(`
      INSERT INTO KarhayeBedoneZaman (
        ShenaseKarKBZ, ShenaseKarbar, ShenaseArse, OnvanKar, TozihatKar, NamayeKar,
        Makan, TekrarPaziri, Zarorat, Ahammiat, AyamHafteJson, ZamanEijad, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const stmtTagKzd = db.prepare(
      `INSERT INTO BarchasbKarKZD (ShenaseKarKZD, Barchasb) VALUES (?, ?)`
    );
    const stmtTagKbz = db.prepare(
      `INSERT INTO BarchasbKarKBZ (ShenaseKarKBZ, Barchasb) VALUES (?, ?)`
    );

    snapshot.vazayef.forEach((v, idx) => {
      if (v.sabet) {
        stmtKzd.run([
          v.shenasehVazife,
          ownerId,
          v.arsehKar,
          v.onvan,
          v.tozihat ?? null,
          v.namayeKar,
          v.mizanZamanEjra ?? null,
          v.makan ?? null,
          v.tekrar ?? null,
          v.shekastani ? 1 : 0,
          v.zarorat ?? 0,
          v.ahammiat ?? 0,
          v.ayamHafte ? JSON.stringify(v.ayamHafte) : null,
          v.zamanEijad,
          idx,
        ]);
        (v.barchasb || []).forEach((tag) => stmtTagKzd.run([v.shenasehVazife, tag]));
      } else {
        stmtKbz.run([
          v.shenasehVazife,
          ownerId,
          v.arsehKar,
          v.onvan,
          v.tozihat ?? null,
          v.namayeKar,
          v.makan ?? null,
          v.tekrar ?? null,
          v.zarorat ?? 0,
          v.ahammiat ?? 0,
          v.ayamHafte ? JSON.stringify(v.ayamHafte) : null,
          v.zamanEijad,
          idx,
        ]);
        (v.barchasb || []).forEach((tag) => stmtTagKbz.run([v.shenasehVazife, tag]));
      }
    });
    stmtKzd.free();
    stmtKbz.free();
    stmtTagKzd.free();
    stmtTagKbz.free();

    // ۴. ثبت برنامه‌های زمان‌دار در جدول BarnameKZD
    db.run('DELETE FROM BarnameKZD');
    const stmtBarname = db.prepare(`
      INSERT INTO BarnameKZD (
        ShenaseBarnameKZD, ShenaseKarKZD, MizanZamanEjraBarname, ZamanAnjam,
        TarikhAnjam, TarikhOnvan, SaatShoro, SaatPayan, Vazeiyat, RadShode,
        TozihatVazeiyat, ShenaseKarJaygozin, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    snapshot.barnameha.forEach((b, idx) => {
      stmtBarname.run([
        b.shenaseBarname,
        b.shenaseVazife,
        b.mizanZamanEjra,
        b.zamanSarfShode ?? null,
        b.tarikh,
        b.tarikhOnvan,
        b.saatAnjam,
        b.saatPayan,
        b.anjamShode ? 1 : 0,
        b.radShode ? 1 : 0,
        b.tozihatVazeiyat ?? null,
        b.shenasehVazifeJaygozin ?? null,
        idx,
      ]);
    });
    stmtBarname.free();

    // ۵. تفکیک اعمال بدون زمان به BarnameKBZ (مستقل) و BarnameKBZBarnameKZD (زیرمجموعه برنامه زمان‌دار)
    db.run('DELETE FROM BarnameKBZ');
    db.run('DELETE FROM BarnameKBZBarnameKZD');
    const stmtAmal = db.prepare(`
      INSERT INTO BarnameKBZ (
        ShenaseBarnameKBZ, ShenaseKarKBZ, TarikhAnjam, TarikhOnvan,
        Vazeiyat, RadShode, Tozihat, TozihatVazeiyat, ZamanAnjam, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const stmtSubAmal = db.prepare(`
      INSERT INTO BarnameKBZBarnameKZD (
        ShenaseBarnameKBZ, ShenaseBarnameKZD, ShenaseKarKBZ, TarikhAnjam, TarikhOnvan,
        Vazeiyat, RadShode, Tozihat, TozihatVazeiyat, ZamanAnjam, SortOrder
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    snapshot.amalha.forEach((a, idx) => {
      if (a.shenaseBarnameMortabet) {
        stmtSubAmal.run([
          a.shenaseAmal,
          a.shenaseBarnameMortabet,
          a.shenaseVazife,
          a.tarikh,
          a.tarikhOnvan,
          a.anjamShode ? 1 : 0,
          a.radShode ? 1 : 0,
          a.tozihat ?? null,
          a.tozihatVazeiyat ?? null,
          a.zamanSarfShode ?? null,
          idx,
        ]);
      } else {
        stmtAmal.run([
          a.shenaseAmal,
          a.shenaseVazife,
          a.tarikh,
          a.tarikhOnvan,
          a.anjamShode ? 1 : 0,
          a.radShode ? 1 : 0,
          a.tozihat ?? null,
          a.tozihatVazeiyat ?? null,
          a.zamanSarfShode ?? null,
          idx,
        ]);
      }
    });
    stmtAmal.free();
    stmtSubAmal.free();

    // ۶. ثبت بازه‌های برنامه‌ریزی در جدول BazehayeBarnameriziKarbaran + app_meta
    db.run('DELETE FROM BazehayeBarnameriziKarbaran');
    const stmtBaze = db.prepare(`
      INSERT INTO BazehayeBarnameriziKarbaran (
        Id, ShenaseKarbar, TarikhShoroBarnamerizi, TedadRoz,
        TarikhPayanDadanBeBarname, Visible, CreatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    (snapshot.planningRanges || []).forEach((pr) => {
      stmtBaze.run([
        pr.id,
        ownerId,
        pr.startKey,
        pr.lengthDays,
        pr.endKey,
        pr.visible ? 1 : 0,
        pr.createdAt,
      ]);
    });
    stmtBaze.free();

    // ۷. همگام‌سازی مسجدهای من (KarbarMasajed) و روابط/نشان‌های روایت‌ها در صورت ارسال
    if (snapshot.myMasajed !== undefined) {
      db.run('DELETE FROM KarbarMasajed');
      const stmtMasjed = db.prepare(`
        INSERT INTO KarbarMasajed (
          Id, ShenaseKarbar, MasjedKarbar, Bakhsh, Ostan, SehatSanji
        ) VALUES (?, ?, ?, ?, ?, ?)
      `);
      snapshot.myMasajed.forEach((m) => {
        stmtMasjed.run([
          m.id,
          ownerId,
          m.namMasjed,
          m.bakhsh ?? null,
          m.ostan ?? null,
          m.sehatSanji ?? 'approved',
        ]);
      });
      stmtMasjed.free();
    }

    if (snapshot.followedRaviIds !== undefined) {
      db.run(`DELETE FROM KarbarRavabet WHERE ShenaseKarbar = ? AND Nesbat = 'follower'`, [ownerId]);
      const stmtRel = db.prepare(`
        INSERT OR IGNORE INTO KarbarRavabet (ShenaseKarbar, ShenaseKarbarMontakhab, Nesbat)
        VALUES (?, ?, 'follower')
      `);
      snapshot.followedRaviIds.forEach((id) => stmtRel.run([ownerId, id]));
      stmtRel.free();
    }

    if (snapshot.bookmarkedStoryIds !== undefined) {
      db.run(`DELETE FROM RevayathayeNeshanShode WHERE ShenaseKarbar = ?`, [ownerId]);
      const stmtBm = db.prepare(
        `INSERT OR IGNORE INTO RevayathayeNeshanShode (ShenaseKarbar, ShenaseRevayat) VALUES (?, ?)`
      );
      snapshot.bookmarkedStoryIds.forEach((id) => stmtBm.run([ownerId, id]));
      stmtBm.free();
    }

    if (snapshot.myStoryIds !== undefined) {
      db.run(`DELETE FROM RevayathayeMan WHERE ShenaseKarbar = ?`, [ownerId]);
      const stmtMs = db.prepare(
        `INSERT OR IGNORE INTO RevayathayeMan (ShenaseKarbar, ShenaseRevayat) VALUES (?, ?)`
      );
      snapshot.myStoryIds.forEach((id) => stmtMs.run([ownerId, id]));
      stmtMs.free();
    }

    if (snapshot.myIssueIds !== undefined) {
      db.run(`DELETE FROM MasalehayeMan WHERE ShenaseKarbar = ?`, [ownerId]);
      const stmtMi = db.prepare(
        `INSERT OR IGNORE INTO MasalehayeMan (ShenaseKarbar, ShenaseRevayat) VALUES (?, ?)`
      );
      snapshot.myIssueIds.forEach((id) => stmtMi.run([ownerId, id]));
      stmtMi.free();
    }

    if (snapshot.userStories !== undefined && snapshot.userStories.length > 0) {
      upsertRevayathaRows(db, snapshot.userStories);
    }

    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('theme', ?)`, [
      snapshot.theme,
    ]);
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('planning_ranges', ?)`, [
      JSON.stringify(snapshot.planningRanges || []),
    ]);
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('ahdaf_seeded', '1')`);
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES ('schema_version', '3_xmind')`);
    db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, '1')`, [
      DEMO_SEED_META_KEY,
    ]);

    db.run('COMMIT');
  } catch (err) {
    db.run('ROLLBACK');
    throw err;
  }
}

// خواندن و اعتبارسنجی کامل داده‌ها از دیتابیس SQLite (ساختار XMind) و تبدیل به ساختار تایپ‌شده برنامه
function readSnapshotFromSqlite(db: Database): HarekatDbSnapshot {
  ensureSchema(db);

  const parseJsonArray = (val: unknown): string[] | undefined => {
    if (typeof val !== 'string' || !val) return undefined;
    const parsed = safeJsonParse<unknown>(val, null);
    if (!Array.isArray(parsed)) return undefined;
    return parsed.filter((item): item is string => typeof item === 'string');
  };

  const clampArseh = (rawVal: unknown): Arseh => {
    const n = Number(rawVal);
    return Number.isInteger(n) && n >= 0 && n <= 7 ? (n as Arseh) : Arseh.Moghadamati;
  };

  const normalizeHorizon = (rawVal: unknown): Hadaf['ofogh'] => {
    const s = String(rawVal);
    return s === 'long' || s === 'mid' || s === 'short' ? s : 'long';
  };

  // ۱. خواندن پروفایل کاربر از جدول Karbar
  let currentUser: Karbar = INITIAL_USER;
  const resU = db.exec(`
    SELECT ShenaseKarbar, Nam, NamKhanevadegi, ShomareKarbar, JensiatKarbar,
           Masjed, Shahr, Ostan, NamayeKarbar, TarikhTavalod, Email
    FROM Karbar LIMIT 1
  `);
  if (resU[0] && resU[0].values[0]) {
    const r = resU[0].values[0];
    currentUser = {
      shenaseKarbar: String(r[0]),
      nam: String(r[1]),
      namKhanevadegi: String(r[2]),
      shomareTamas: r[3] != null ? String(r[3]) : undefined,
      jensiyat: r[4] != null ? (String(r[4]) as Karbar['jensiyat']) : undefined,
      masjed: r[5] != null ? String(r[5]) : undefined,
      shahr: r[6] != null ? String(r[6]) : undefined,
      ostan: r[7] != null ? String(r[7]) : undefined,
      namayeKarbar: r[8] != null ? String(r[8]) : undefined,
      tarikhTavalod: r[9] != null ? String(r[9]) : undefined,
      email: r[10] != null ? String(r[10]) : undefined,
    };
  }

  // ۲. خواندن اهداف از جدول Ahdaf
  const ahdaf: Hadaf[] = [];
  const resH = db.exec(`
    SELECT ShenaseHadaf, OnvanHadaf, TozihatHadaf, Ofogh, ShenaseArse, NamayeKar,
           Ahammiat, MeghdarPishraft, ShakhesSanjesh, Mohlat, ZamanResidanTarikh,
           BarchasbJson, TahaqoqYafte, ZamanEijad
    FROM Ahdaf ORDER BY SortOrder ASC
  `);
  if (resH[0]) {
    for (const r of resH[0].values) {
      const rawProgress = Number(r[7] ?? 0);
      const safeProgress = Number.isFinite(rawProgress)
        ? Math.max(0, Math.min(100, Math.round(rawProgress)))
        : 0;
      ahdaf.push({
        shenasehHadaf: String(r[0]),
        onvan: String(r[1]),
        tozihat: r[2] != null ? String(r[2]) : undefined,
        ofogh: normalizeHorizon(r[3]),
        arsehKar: clampArseh(r[4]),
        namayeKar: String(r[5]) as Hadaf['namayeKar'],
        ahammiat: Number(r[6]),
        meghdarPishraft: safeProgress,
        shakhesSanjesh: r[8] != null ? String(r[8]) : undefined,
        mohlat: r[9] != null ? String(r[9]) : undefined,
        tarikhHadaf: r[10] != null ? String(r[10]) : undefined,
        barchasb: parseJsonArray(r[11]),
        tahaqoqYafte: Boolean(r[12]),
        zamanEijad: String(r[13]),
      });
    }
  }

  // ۳. خواندن برچسب‌های کارهای زمان‌دار و بدون زمان
  const kzdTagsMap = new Map<string, string[]>();
  const resTagKzd = db.exec(`SELECT ShenaseKarKZD, Barchasb FROM BarchasbKarKZD ORDER BY Id ASC`);
  if (resTagKzd[0]) {
    for (const r of resTagKzd[0].values) {
      const kId = String(r[0]);
      const arr = kzdTagsMap.get(kId) || [];
      arr.push(String(r[1]));
      kzdTagsMap.set(kId, arr);
    }
  }

  const kbzTagsMap = new Map<string, string[]>();
  const resTagKbz = db.exec(`SELECT ShenaseKarKBZ, Barchasb FROM BarchasbKarKBZ ORDER BY Id ASC`);
  if (resTagKbz[0]) {
    for (const r of resTagKbz[0].values) {
      const kId = String(r[0]);
      const arr = kbzTagsMap.get(kId) || [];
      arr.push(String(r[1]));
      kbzTagsMap.set(kId, arr);
    }
  }

  // ۴. ترکیب مجدد کارها و وظائف با حفظ ترتیب اصلی SortOrder
  const vazayefSortable: { sortOrder: number; item: Vazife }[] = [];
  const resKzd = db.exec(`
    SELECT ShenaseKarKZD, OnvanKar, TozihatKar, MizanZamanEjra, Makan, NamayeKar,
           ShenaseArse, Shekastani, Ahammiat, Zarorat, TekrarPaziri, AyamHafteJson, ZamanEijad, SortOrder
    FROM KarhayeZamanDar ORDER BY SortOrder ASC
  `);
  if (resKzd[0]) {
    for (const r of resKzd[0].values) {
      const id = String(r[0]);
      const tags = kzdTagsMap.get(id);
      vazayefSortable.push({
        sortOrder: Number(r[13] ?? 0),
        item: {
          shenasehVazife: id,
          onvan: String(r[1]),
          tozihat: r[2] != null ? String(r[2]) : undefined,
          mizanZamanEjra: r[3] != null ? Number(r[3]) : undefined,
          makan: r[4] != null ? String(r[4]) : undefined,
          namayeKar: String(r[5]) as Vazife['namayeKar'],
          arsehKar: clampArseh(r[6]),
          barchasb: tags && tags.length > 0 ? tags : undefined,
          shekastani: Boolean(r[7]),
          sabet: true,
          ahammiat: r[8] != null && Number(r[8]) >= 1 ? Number(r[8]) : undefined,
          zarorat: r[9] != null && Number(r[9]) >= 1 ? Number(r[9]) : undefined,
          tekrar: r[10] != null ? (String(r[10]) as Vazife['tekrar']) : undefined,
          ayamHafte: parseJsonArray(r[11]),
          zamanEijad: String(r[12]),
        },
      });
    }
  }

  const resKbz = db.exec(`
    SELECT ShenaseKarKBZ, OnvanKar, TozihatKar, Makan, NamayeKar,
           ShenaseArse, Ahammiat, Zarorat, TekrarPaziri, AyamHafteJson, ZamanEijad, SortOrder
    FROM KarhayeBedoneZaman ORDER BY SortOrder ASC
  `);
  if (resKbz[0]) {
    for (const r of resKbz[0].values) {
      const id = String(r[0]);
      const tags = kbzTagsMap.get(id);
      vazayefSortable.push({
        sortOrder: Number(r[11] ?? 0),
        item: {
          shenasehVazife: id,
          onvan: String(r[1]),
          tozihat: r[2] != null ? String(r[2]) : undefined,
          makan: r[3] != null ? String(r[3]) : undefined,
          namayeKar: String(r[4]) as Vazife['namayeKar'],
          arsehKar: clampArseh(r[5]),
          barchasb: tags && tags.length > 0 ? tags : undefined,
          shekastani: false,
          sabet: false,
          ahammiat: r[6] != null && Number(r[6]) >= 1 ? Number(r[6]) : undefined,
          zarorat: r[7] != null && Number(r[7]) >= 1 ? Number(r[7]) : undefined,
          tekrar: r[8] != null ? (String(r[8]) as Vazife['tekrar']) : undefined,
          ayamHafte: parseJsonArray(r[9]),
          zamanEijad: String(r[10]),
        },
      });
    }
  }

  vazayefSortable.sort((a, b) => a.sortOrder - b.sortOrder);
  const vazayef = vazayefSortable.map((entry) => entry.item);

  // ۵. خواندن برنامه‌های زمان‌دار از جدول BarnameKZD
  const barnameha: Barname[] = [];
  const resB = db.exec(`
    SELECT ShenaseBarnameKZD, ShenaseKarKZD, TarikhAnjam, TarikhOnvan, SaatShoro,
           SaatPayan, MizanZamanEjraBarname, Vazeiyat, RadShode, ZamanAnjam,
           TozihatVazeiyat, ShenaseKarJaygozin
    FROM BarnameKZD ORDER BY SortOrder ASC
  `);
  if (resB[0]) {
    for (const r of resB[0].values) {
      barnameha.push({
        shenaseBarname: String(r[0]),
        shenaseVazife: String(r[1]),
        tarikh: String(r[2]),
        tarikhOnvan: String(r[3]),
        saatAnjam: String(r[4]),
        saatPayan: String(r[5]),
        mizanZamanEjra: Number(r[6]),
        anjamShode: Boolean(r[7]),
        radShode: Boolean(r[8]),
        zamanSarfShode: r[9] != null ? Number(r[9]) : undefined,
        tozihatVazeiyat: r[10] != null ? String(r[10]) : undefined,
        shenasehVazifeJaygozin: r[11] != null ? String(r[11]) : undefined,
      });
    }
  }

  // ۶. ترکیب مجدد اعمال بدون زمان از دو جدول BarnameKBZ و BarnameKBZBarnameKZD
  const amalSortable: { sortOrder: number; item: Amal }[] = [];
  const resA = db.exec(`
    SELECT ShenaseBarnameKBZ, ShenaseKarKBZ, TarikhAnjam, TarikhOnvan,
           Vazeiyat, RadShode, Tozihat, TozihatVazeiyat, ZamanAnjam, SortOrder
    FROM BarnameKBZ ORDER BY SortOrder ASC
  `);
  if (resA[0]) {
    for (const r of resA[0].values) {
      amalSortable.push({
        sortOrder: Number(r[9] ?? 0),
        item: {
          shenaseAmal: String(r[0]),
          shenaseVazife: String(r[1]),
          tarikh: String(r[2]),
          tarikhOnvan: String(r[3]),
          anjamShode: Boolean(r[4]),
          radShode: Boolean(r[5]),
          tozihat: r[6] != null ? String(r[6]) : undefined,
          tozihatVazeiyat: r[7] != null ? String(r[7]) : undefined,
          zamanSarfShode: r[8] != null ? Number(r[8]) : undefined,
        },
      });
    }
  }

  const resSubA = db.exec(`
    SELECT ShenaseBarnameKBZ, ShenaseKarKBZ, ShenaseBarnameKZD, TarikhAnjam, TarikhOnvan,
           Vazeiyat, RadShode, Tozihat, TozihatVazeiyat, ZamanAnjam, SortOrder
    FROM BarnameKBZBarnameKZD ORDER BY SortOrder ASC
  `);
  if (resSubA[0]) {
    for (const r of resSubA[0].values) {
      amalSortable.push({
        sortOrder: Number(r[10] ?? 0),
        item: {
          shenaseAmal: String(r[0]),
          shenaseVazife: String(r[1]),
          shenaseBarnameMortabet: String(r[2]),
          tarikh: String(r[3]),
          tarikhOnvan: String(r[4]),
          anjamShode: Boolean(r[5]),
          radShode: Boolean(r[6]),
          tozihat: r[7] != null ? String(r[7]) : undefined,
          tozihatVazeiyat: r[8] != null ? String(r[8]) : undefined,
          zamanSarfShode: r[9] != null ? Number(r[9]) : undefined,
        },
      });
    }
  }

  amalSortable.sort((a, b) => a.sortOrder - b.sortOrder);
  const amalha = amalSortable.map((entry) => entry.item);

  // ۷. خواندن مسجدهای کاربر از جدول KarbarMasajed
  const myMasajed: KarbarMasjedItem[] = [];
  const resM = db.exec(
    `SELECT Id, MasjedKarbar, Bakhsh, Ostan, SehatSanji FROM KarbarMasajed`
  );
  if (resM[0]) {
    for (const r of resM[0].values) {
      myMasajed.push({
        id: String(r[0]),
        namMasjed: String(r[1]),
        bakhsh: r[2] != null ? String(r[2]) : undefined,
        ostan: r[3] != null ? String(r[3]) : undefined,
        sehatSanji: (r[4] != null ? String(r[4]) : 'approved') as KarbarMasjedItem['sehatSanji'],
      });
    }
  }

  // ۸. خواندن وضعیت تم (روشن یا شب — پیش‌فرض شب)
  let theme: 'light' | 'dark' = 'dark';
  const resT = db.exec(`SELECT value FROM app_meta WHERE key = 'theme' LIMIT 1`);
  if (resT[0] && resT[0].values[0] && String(resT[0].values[0][0]) === 'light') {
    theme = 'light';
  }

  // ۹. خواندن بازه‌های برنامه‌ریزی از BazehayeBarnameriziKarbaran (با پشتیبانی app_meta)
  let planningRanges: PlanningRangeRecord[] = [];
  const resBaze = db.exec(`
    SELECT Id, TarikhShoroBarnamerizi, TedadRoz, TarikhPayanDadanBeBarname, Visible, CreatedAt
    FROM BazehayeBarnameriziKarbaran
  `);
  if (resBaze[0] && resBaze[0].values.length > 0) {
    planningRanges = sanitizePlanningRanges(
      resBaze[0].values.map((r) => ({
        id: String(r[0]),
        startKey: String(r[1]),
        lengthDays: Number(r[2]),
        endKey: String(r[3]),
        visible: Boolean(r[4]),
        createdAt: r[5] != null ? String(r[5]) : new Date().toISOString(),
      }))
    );
  } else {
    const resPrList = db.exec(`SELECT value FROM app_meta WHERE key = 'planning_ranges' LIMIT 1`);
    if (resPrList[0] && resPrList[0].values[0] && resPrList[0].values[0][0]) {
      const parsed = safeJsonParse<unknown>(String(resPrList[0].values[0][0]), null);
      if (Array.isArray(parsed)) {
        planningRanges = sanitizePlanningRanges(parsed);
      }
    }
  }

  return {
    ahdaf,
    vazayef: ensureSystemTasksInVazayef(vazayef),
    barnameha,
    amalha,
    currentUser,
    theme,
    planningRanges,
    myMasajed: myMasajed.length > 0 ? myMasajed : undefined,
  };
}

// دریافت نمونه فعال دیتابیس SQLite (یا بازیابی از IndexedDB یا ایجاد اولیه و مهاجرت)
async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      const SQL = await getSqlJs();
      const storedBytes = await readDbBytesFromIdb();
      let db: Database;

      if (storedBytes && storedBytes.byteLength > 0 && hasValidSqliteHeader(storedBytes)) {
        db = new SQL.Database(storedBytes);
        ensureSchema(db);
        const seedRes = db.exec(
          `SELECT value FROM app_meta WHERE key = '${DEMO_SEED_META_KEY}' LIMIT 1`
        );
        const isDemoSeedApplied = String(seedRes[0]?.values?.[0]?.[0] ?? '') === '1';
        if (!isDemoSeedApplied) {
          const existingSnap = readSnapshotFromSqlite(db);
          const hasOnlyDemoOrEmpty =
            existingSnap.ahdaf.every((h) => h.shenasehHadaf.startsWith('h-demo-')) &&
            existingSnap.vazayef.every((v) => v.shenasehVazife.startsWith('v-demo-')) &&
            existingSnap.barnameha.every((b) => b.shenaseBarname.startsWith('b-demo-')) &&
            existingSnap.amalha.every((a) => a.shenaseAmal.startsWith('a-demo-'));
          if (hasOnlyDemoOrEmpty) {
            writeSnapshotToSqlite(db, {
              ...existingSnap,
              ahdaf: INITIAL_AHDAF,
              vazayef: INITIAL_VAZAYEF,
              barnameha: INITIAL_BARNAMEHA,
              amalha: INITIAL_AMALHA,
              planningRanges:
                existingSnap.planningRanges &&
                existingSnap.planningRanges.some((r) => !r.id.startsWith('pr-demo-'))
                  ? existingSnap.planningRanges
                  : INITIAL_PLANNING_RANGES,
            });
          } else {
            db.run(`INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, '1')`, [
              DEMO_SEED_META_KEY,
            ]);
          }
          await writeDbBytesToIdb(db.export());
        } else {
          // ذخیره فرمت مهاجرت‌شده به جداول XMind در IndexedDB
          await writeDbBytesToIdb(db.export());
        }
      } else {
        db = new SQL.Database();
        const initialSnapshot = readLegacyLocalStorageSnapshot();
        writeSnapshotToSqlite(db, initialSnapshot);
        await writeDbBytesToIdb(db.export());
      }

      dbInstance = db;
      return db;
    })();
  }
  return dbInitPromise;
}

// اجرای فوری نوشتن معوق‌شده درون صف ترتیبی IndexedDB (تضمین حفظ داده پیش از بسته شدن صفحه)
export function flushPendingSqliteSync(): Promise<void> {
  if (syncDebounceTimer !== null) {
    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = null;
  }
  if (!pendingSyncSnapshot) {
    return writeQueue;
  }
  const snapshotToWrite = pendingSyncSnapshot;
  pendingSyncSnapshot = null;

  writeQueue = writeQueue.then(async () => {
    try {
      const db = await getDb();
      writeSnapshotToSqlite(db, snapshotToWrite);
      const exported = db.export();
      await writeDbBytesToIdb(exported);
    } catch (err) {
      console.error('SQLite sync error:', err);
    }
  });
  return writeQueue;
}

// ثبت شنونده‌های بسته شدن یا مخفی شدن صفحه تا آخرین تغییرات بی‌درنگ در IndexedDB نوشته شوند
function ensureLifecycleFlushListeners(): void {
  if (lifecycleListenersRegistered || typeof window === 'undefined') return;
  lifecycleListenersRegistered = true;

  window.addEventListener('pagehide', () => {
    void flushPendingSqliteSync();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void flushPendingSqliteSync();
    }
  });
}

// بازیابی کامل داده‌های ذخیره شده در ابتدای اجرای برنامه
export async function hydrateFromLocalSqlite(): Promise<HarekatDbSnapshot> {
  ensureLifecycleFlushListeners();
  const db = await getDb();
  return readSnapshotFromSqlite(db);
}

// زمان‌بندی هوشمند همگام‌سازی وضعیت برنامه به SQLite (با ادغام تغییرات متوالی ۱۸۰ میلی‌ثانیه‌ای)
export function syncSnapshotToSqlite(snapshot: HarekatDbSnapshot): Promise<void> {
  ensureLifecycleFlushListeners();
  pendingSyncSnapshot = snapshot;

  if (syncDebounceTimer !== null) {
    clearTimeout(syncDebounceTimer);
  }

  return new Promise((resolve) => {
    syncDebounceTimer = setTimeout(() => {
      syncDebounceTimer = null;
      void flushPendingSqliteSync().finally(resolve);
    }, 180);
  });
}

// خروجی گرفتن فایل باینری استاندارد .db برای پشتیبان‌گیری کاربر
export async function exportSqliteDatabaseBlob(): Promise<Blob> {
  await flushPendingSqliteSync();
  const db = await getDb();
  const bytes = db.export();
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  return new Blob([buffer], { type: 'application/x-sqlite3' });
}

// بازیابی امن از فایل پشتیبان .db با کنترل حجم، امضای هدر و سلامت ساختار جداول پیش از جایگزینی
export async function importSqliteDatabaseFile(file: File): Promise<HarekatDbSnapshot> {
  if (!file || file.size <= 0) {
    throw new Error('فایل انتخاب‌شده خالی است.');
  }
  if (file.size > MAX_SQLITE_FILE_BYTES) {
    throw new Error('حجم فایل دیتابیس بیش از سقف مجاز ۵۰ مگابایت است.');
  }

  const arrayBuf = await file.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  if (!hasValidSqliteHeader(bytes)) {
    throw new Error('فرمت فایل انتخاب‌شده یک دیتابیس معتبر SQLite 3 نیست.');
  }

  const SQL = await getSqlJs();
  let candidateDb: Database | null = null;
  try {
    candidateDb = new SQL.Database(bytes);
    ensureSchema(candidateDb);
    const snapshot = readSnapshotFromSqlite(candidateDb);

    // پاک‌سازی صف انتظار قبلی و جایگزینی امن نمونه فعال با دیتابیس بازیابی‌شده
    if (syncDebounceTimer !== null) {
      clearTimeout(syncDebounceTimer);
      syncDebounceTimer = null;
    }
    pendingSyncSnapshot = null;

    if (dbInstance) {
      dbInstance.close();
    }
    dbInstance = candidateDb;
    dbInitPromise = Promise.resolve(candidateDb);
    await writeDbBytesToIdb(candidateDb.export());
    return snapshot;
  } catch (err) {
    // بستن دیتابیس موقت در صورت بروز خطا تا حافظه نشت نکند و دیتابیس فعلی دست‌نخورده بماند
    if (candidateDb && candidateDb !== dbInstance) {
      try {
        candidateDb.close();
      } catch {
        // نادیده گرفتن خطای بستن
      }
    }
    throw err;
  }
}
