import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { getDb, getDbFilePath, queryOne, saveDb } from './db.js';
import { logInfo, logSuccess, logWarn, logError } from './logger.js';

// Default storage directory on Raspberry Pi or local system
const DEFAULT_STORAGE_ROOT = path.join(process.cwd(), 'storage');

export async function getStoragePaths() {
  const db = await getDb();
  const rootConfig = queryOne<{ value: string }>(db, "SELECT value FROM storage_config WHERE key = 'storage_root'");
  const audioConfig = queryOne<{ value: string }>(db, "SELECT value FROM storage_config WHERE key = 'audio_path'");
  const imagesConfig = queryOne<{ value: string }>(db, "SELECT value FROM storage_config WHERE key = 'images_path'");
  const portConfig = queryOne<{ value: string }>(db, "SELECT value FROM storage_config WHERE key = 'server_port'");

  const root = rootConfig?.value || DEFAULT_STORAGE_ROOT;
  const audio = audioConfig?.value || path.join(root, 'audio');
  const images = imagesConfig?.value || path.join(root, 'images');
  const port = portConfig?.value || '8081';

  // Ensure directories exist (Auto-create if not present)
  try {
    if (!fs.existsSync(root)) {
      fs.mkdirSync(root, { recursive: true });
      logInfo('storage', `پوشه ریشه ذخیره‌سازی به صورت خودکار ساخته شد: ${root}`);
    }
    if (!fs.existsSync(audio)) {
      fs.mkdirSync(audio, { recursive: true });
      logInfo('storage', `پوشه صوت و قصه‌ها به صورت خودکار ساخته شد: ${audio}`);
    }
    if (!fs.existsSync(images)) {
      fs.mkdirSync(images, { recursive: true });
      logInfo('storage', `پوشه تصاویر کاور به صورت خودکار ساخته شد: ${images}`);
    }
  } catch (err: any) {
    logError('storage', `خطا در ایجاد خودکار پوشه‌ها: ${err.message}`, { root, audio, images });
  }

  return { root, audio, images, port };
}

export async function updateStoragePaths(paths: { root?: string; audio?: string; images?: string; port?: string }) {
  const db = await getDb();
  const now = new Date().toISOString();
  const createdFolders: string[] = [];

  if (paths.root && paths.root.trim()) {
    const cleanRoot = paths.root.trim();
    if (!fs.existsSync(cleanRoot)) {
      fs.mkdirSync(cleanRoot, { recursive: true });
      createdFolders.push(cleanRoot);
      logSuccess('storage', `پوشه ریشه هارد اکسترنال ایجاد شد: ${cleanRoot}`);
    }
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES ('storage_root', ?, ?)", [cleanRoot, now]);
    logInfo('storage', `مسیر ریشه ذخیره‌سازی بروزرسانی شد به: ${cleanRoot}`);
  }

  if (paths.audio && paths.audio.trim()) {
    const cleanAudio = paths.audio.trim();
    if (!fs.existsSync(cleanAudio)) {
      fs.mkdirSync(cleanAudio, { recursive: true });
      createdFolders.push(cleanAudio);
      logSuccess('storage', `پوشه فایل‌های صوتی ایجاد شد: ${cleanAudio}`);
    }
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES ('audio_path', ?, ?)", [cleanAudio, now]);
    logInfo('storage', `مسیر ذخیره‌سازی صوت بروزرسانی شد به: ${cleanAudio}`);
  }

  if (paths.images && paths.images.trim()) {
    const cleanImages = paths.images.trim();
    if (!fs.existsSync(cleanImages)) {
      fs.mkdirSync(cleanImages, { recursive: true });
      createdFolders.push(cleanImages);
      logSuccess('storage', `پوشه تصاویر کاور ایجاد شد: ${cleanImages}`);
    }
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES ('images_path', ?, ?)", [cleanImages, now]);
    logInfo('storage', `مسیر تصاویر بروزرسانی شد به: ${cleanImages}`);
  }

  if (paths.port && paths.port.trim()) {
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES ('server_port', ?, ?)", [paths.port.trim(), now]);
    logInfo('system', `پورت شبکه سرور تغییر یافت به: ${paths.port.trim()}`);
  }

  saveDb(db);
  const newPaths = await getStoragePaths();
  return { paths: newPaths, createdFolders };
}

function getDirectorySize(dirPath: string): { totalBytes: number; fileCount: number } {
  let totalBytes = 0;
  let fileCount = 0;

  if (!fs.existsSync(dirPath)) {
    return { totalBytes, fileCount };
  }

  try {
    const items = fs.readdirSync(dirPath);
    for (const item of items) {
      const fullPath = path.join(dirPath, item);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        const sub = getDirectorySize(fullPath);
        totalBytes += sub.totalBytes;
        fileCount += sub.fileCount;
      } else {
        totalBytes += stat.size;
        fileCount++;
      }
    }
  } catch (e) {
    console.error(`Error calculating dir size for ${dirPath}:`, e);
  }

  return { totalBytes, fileCount };
}

export async function getStorageStats() {
  const paths = await getStoragePaths();
  const audioStats = getDirectorySize(paths.audio);
  const imagesStats = getDirectorySize(paths.images);
  const totalStats = getDirectorySize(paths.root);

  // Check SQLite DB size
  const dbFile = getDbFilePath();
  let dbSize = 0;
  if (fs.existsSync(dbFile)) {
    try {
      dbSize = fs.statSync(dbFile).size;
    } catch {}
  } else {
    const fallback = path.join(process.cwd(), 'data', 'sabava.sqlite');
    if (fs.existsSync(fallback)) {
      try {
        dbSize = fs.statSync(fallback).size;
      } catch {}
    }
  }

  return {
    paths,
    audioStats: {
      bytes: audioStats.totalBytes,
      mb: (audioStats.totalBytes / (1024 * 1024)).toFixed(2),
      count: audioStats.fileCount
    },
    imagesStats: {
      bytes: imagesStats.totalBytes,
      mb: (imagesStats.totalBytes / (1024 * 1024)).toFixed(2),
      count: imagesStats.fileCount
    },
    totalStats: {
      bytes: totalStats.totalBytes,
      mb: (totalStats.totalBytes / (1024 * 1024)).toFixed(2),
      count: totalStats.fileCount
    },
    databaseSize: {
      bytes: dbSize,
      kb: (dbSize / 1024).toFixed(1),
      mb: (dbSize / (1024 * 1024)).toFixed(2)
    },
    platform: process.platform,
    nodeVersion: process.version,
    uptimeSeconds: Math.floor(process.uptime()),
    memoryUsage: process.memoryUsage()
  };
}

/**
 * Perform Comprehensive Storage Health, Integrity & Write/Read Speed Check
 */
export async function performStorageHealthCheck() {
  const paths = await getStoragePaths();
  const checks: { name: string; passed: boolean; message: string }[] = [];
  const autoCreatedFolders: string[] = [];
  let isWritable = false;
  let isReadable = false;
  let integrityMatch = false;
  let writeLatencyMs = 0;
  let readLatencyMs = 0;

  logInfo('storage', 'آغاز تست سلامت، صحت‌سنجی و بررسی دیسک ذخیره‌سازی...');

  // 1. Check & Auto-create Root Directory
  try {
    if (!fs.existsSync(paths.root)) {
      fs.mkdirSync(paths.root, { recursive: true });
      autoCreatedFolders.push(paths.root);
      checks.push({
        name: 'پوشه ریشه ذخیره‌سازی (Root)',
        passed: true,
        message: `پوشه ریشه وجود نداشت و به صورت خودکار ایجاد گردید (${paths.root})`
      });
      logSuccess('storage', `پوشه ریشه ذخیره‌سازی ساخته شد: ${paths.root}`);
    } else {
      checks.push({
        name: 'پوشه ریشه ذخیره‌سازی (Root)',
        passed: true,
        message: `مسیر ریشه در دسترس است (${paths.root})`
      });
    }
  } catch (err: any) {
    checks.push({
      name: 'پوشه ریشه ذخیره‌سازی (Root)',
      passed: false,
      message: `عدم دسترسی به مسیر ریشه: ${err.message}`
    });
    logError('storage', `خطا در دسترسی به مسیر ریشه: ${err.message}`);
  }

  // 2. Check & Auto-create Audio Directory
  try {
    if (!fs.existsSync(paths.audio)) {
      fs.mkdirSync(paths.audio, { recursive: true });
      autoCreatedFolders.push(paths.audio);
      checks.push({
        name: 'پوشه فایل‌های صوتی (Audio)',
        passed: true,
        message: `پوشه صوتی وجود نداشت و ساخته شد (${paths.audio})`
      });
      logSuccess('storage', `پوشه صوتی ساخته شد: ${paths.audio}`);
    } else {
      checks.push({
        name: 'پوشه فایل‌های صوتی (Audio)',
        passed: true,
        message: `پوشه فایل‌های صوتی آماده و فعال است (${paths.audio})`
      });
    }
  } catch (err: any) {
    checks.push({
      name: 'پوشه فایل‌های صوتی (Audio)',
      passed: false,
      message: `خطا در ایجاد یا دسترسی به پوشه صوتی: ${err.message}`
    });
  }

  // 3. Check & Auto-create Images Directory
  try {
    if (!fs.existsSync(paths.images)) {
      fs.mkdirSync(paths.images, { recursive: true });
      autoCreatedFolders.push(paths.images);
      checks.push({
        name: 'پوشه تصاویر کاور (Images)',
        passed: true,
        message: `پوشه تصاویر وجود نداشت و ساخته شد (${paths.images})`
      });
      logSuccess('storage', `پوشه تصاویر ساخته شد: ${paths.images}`);
    } else {
      checks.push({
        name: 'پوشه تصاویر کاور (Images)',
        passed: true,
        message: `پوشه تصاویر آماده و فعال است (${paths.images})`
      });
    }
  } catch (err: any) {
    checks.push({
      name: 'پوشه تصاویر کاور (Images)',
      passed: false,
      message: `خطا در پوشه تصاویر: ${err.message}`
    });
  }

  // 4. Real-time Write, Read, Hash Integrity & Latency Test
  const testFileName = `.sabava_health_test_${Date.now()}.dat`;
  const testFilePath = path.join(paths.root, testFileName);
  const testPayload = crypto.randomBytes(64 * 1024); // 64 KB test chunk
  const expectedHash = crypto.createHash('sha256').update(testPayload).digest('hex');

  try {
    // Write test
    const writeStart = performance.now();
    fs.writeFileSync(testFilePath, testPayload);
    writeLatencyMs = Math.round((performance.now() - writeStart) * 100) / 100;
    isWritable = true;

    checks.push({
      name: 'تست نوشتن بلادرنگ در هارد',
      passed: true,
      message: `فایل تستی با موفقیت روی دیسک نوشته شد (سرعت ثبت: ${writeLatencyMs} میلی‌ثانیه)`
    });

    // Read test
    const readStart = performance.now();
    const readBuffer = fs.readFileSync(testFilePath);
    readLatencyMs = Math.round((performance.now() - readStart) * 100) / 100;
    isReadable = true;

    // Integrity Check
    const actualHash = crypto.createHash('sha256').update(readBuffer).digest('hex');
    if (actualHash === expectedHash) {
      integrityMatch = true;
      checks.push({
        name: 'تست صحت داده‌ها (SHA-256 Checksum)',
        passed: true,
        message: `تمام ۶۴ کیلوبایت بدون خطا و با هش یکسان خوانده شد (تأخیر خواندن: ${readLatencyMs} میلی‌ثانیه)`
      });
    } else {
      checks.push({
        name: 'تست صحت داده‌ها (SHA-256 Checksum)',
        passed: false,
        message: 'عدم تطابق هش فایل پس از خواندن! احتمال آسیب حافظه یا سکتور خراب.'
      });
      logError('storage', 'عدم تطابق چک‌سام فایل تستی در دیسک!');
    }

    // Cleanup test file
    try {
      fs.unlinkSync(testFilePath);
    } catch {}

  } catch (err: any) {
    isWritable = false;
    isReadable = false;
    checks.push({
      name: 'مجوز نوشتن/خواندن در مسیر هارد',
      passed: false,
      message: `خطای نوشتن روی دیسک: ${err.message}`
    });
    logError('storage', `خطای تست نوشتن روی دیسک: ${err.message}`);
  }

  // 5. External Drive Mount Detection
  const isExternal =
    paths.root.startsWith('/media') ||
    paths.root.startsWith('/mnt') ||
    paths.root.startsWith('/Volumes') ||
    /^[D-Z]:/i.test(paths.root);

  checks.push({
    name: 'تشخیص اتصال هارد اکسترنال (USB/HDD)',
    passed: true,
    message: isExternal
      ? `مسیر در پوشه هارد اکسترنال یا مانت خارجی قرار دارد (${paths.root})`
      : `مسیر در حافظه استاندارد سیستم قرار دارد (${paths.root})`
  });

  // 6. Database Health Check
  const dbFile = getDbFilePath();
  const dbExists = fs.existsSync(dbFile);
  checks.push({
    name: 'ارتباط پایگاه داده SQLite',
    passed: dbExists,
    message: dbExists
      ? `دیتابیس SQLite در مسیر دیسک متصل و همگام است (${dbFile})`
      : `فایل دیتابیس در مسیر پیش‌فرض حافظه موقت اجرا می‌شود`
  });

  const healthy = checks.every(c => c.passed);

  if (healthy) {
    logSuccess('storage', 'تست سلامت حافظه با موفقیت ۱۰۰٪ و بدون خطا سپری شد.', {
      writeLatencyMs,
      readLatencyMs,
      integrityMatch,
      isExternal
    });
  } else {
    logWarn('storage', 'تست سلامت حافظه با هشدارهایی همراه بود.', { checks });
  }

  return {
    timestamp: new Date().toISOString(),
    healthy,
    isWritable,
    isReadable,
    integrityMatch,
    writeLatencyMs,
    readLatencyMs,
    autoCreatedFolders,
    activePaths: paths,
    isExternalDrive: isExternal,
    checks
  };
}

// Multer Disk Storage Configuration
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const paths = await getStoragePaths();
    if (file.fieldname === 'audio' || file.mimetype.startsWith('audio/')) {
      cb(null, paths.audio);
    } else {
      cb(null, paths.images);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const cleanName = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9_\u0600-\u06FF]/g, '_');
    cb(null, `${cleanName}_${uniqueSuffix}${ext}`);
  }
});

export const uploadMedia = multer({
  storage,
  limits: {
    fileSize: 150 * 1024 * 1024 // 150MB max per audio file
  }
});
