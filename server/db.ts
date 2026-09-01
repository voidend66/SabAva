import initSqlJs, { Database } from 'sql.js';
import fs from 'fs';
import path from 'path';
import bcrypt from 'bcryptjs';

let dbInstance: Database | null = null;

export function getDbFilePath(): string {
  const customPath = process.env.DB_PATH;
  if (customPath && customPath.trim()) {
    let target = customPath.trim();
    // If user provided a path without an extension (like a folder name), append sabava.sqlite
    if (!target.endsWith('.sqlite') && !target.endsWith('.db') && !path.extname(target)) {
      target = path.join(target, 'sabava.sqlite');
    }
    const targetDir = path.dirname(target);
    try {
      if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
      }
      return target;
    } catch (err) {
      console.warn(`[Sabava DB] Unable to access custom DB directory (${targetDir}), falling back to local storage:`, err);
    }
  }

  const defaultDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  try {
    if (!fs.existsSync(defaultDir)) {
      fs.mkdirSync(defaultDir, { recursive: true });
    }
  } catch (err) {
    console.warn('[Sabava DB] Unable to create default data directory:', err);
  }
  return path.join(defaultDir, 'sabava.sqlite');
}

export async function getDb(): Promise<Database> {
  if (dbInstance) {
    return dbInstance;
  }

  const SQL = await initSqlJs();
  const dbFile = getDbFilePath();

  if (fs.existsSync(dbFile)) {
    try {
      const fileBuffer = fs.readFileSync(dbFile);
      dbInstance = new SQL.Database(fileBuffer);
    } catch (err) {
      console.warn('[Sabava DB] Error reading existing DB file, creating fresh instance:', err);
      dbInstance = new SQL.Database();
    }
  } else {
    // Check local fallback file if exists
    const fallbackFile = path.join(process.cwd(), 'data', 'sabava.sqlite');
    if (fs.existsSync(fallbackFile)) {
      try {
        const fileBuffer = fs.readFileSync(fallbackFile);
        dbInstance = new SQL.Database(fileBuffer);
      } catch {
        dbInstance = new SQL.Database();
      }
    } else {
      dbInstance = new SQL.Database();
    }
  }

  // Initialize Schema
  initSchema(dbInstance);
  saveDb(dbInstance);

  return dbInstance;
}

export function saveDb(db?: Database) {
  const currentDb = db || dbInstance;
  if (!currentDb) return;
  try {
    const data = currentDb.export();
    const buffer = Buffer.from(data);
    const dbFile = getDbFilePath();
    const parentDir = path.dirname(dbFile);

    if (!fs.existsSync(parentDir)) {
      fs.mkdirSync(parentDir, { recursive: true });
    }
    fs.writeFileSync(dbFile, buffer);
  } catch (err) {
    console.warn('[Sabava DB] Could not write to primary database path, saving to safe fallback:', err);
    try {
      const fallbackDir = path.join(process.cwd(), 'data');
      if (!fs.existsSync(fallbackDir)) {
        fs.mkdirSync(fallbackDir, { recursive: true });
      }
      const fallbackFile = path.join(fallbackDir, 'sabava.sqlite');
      const data = currentDb.export();
      fs.writeFileSync(fallbackFile, Buffer.from(data));
    } catch (fallbackErr) {
      console.error('[Sabava DB] Fatal: Failed saving database to fallback location:', fallbackErr);
    }
  }
}

function initSchema(db: Database) {
  // Users table
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      avatar TEXT,
      created_at TEXT NOT NULL
    );
  `);

  // Audiobooks table
  db.run(`
    CREATE TABLE IF NOT EXISTS audiobooks (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      narrator TEXT NOT NULL,
      author TEXT DEFAULT '',
      description TEXT DEFAULT '',
      category TEXT NOT NULL,
      age_group TEXT NOT NULL,
      duration TEXT NOT NULL,
      duration_seconds INTEGER DEFAULT 0,
      audio_url TEXT NOT NULL,
      cover_url TEXT NOT NULL,
      likes INTEGER DEFAULT 0,
      rating REAL DEFAULT 5.0,
      is_featured INTEGER DEFAULT 0,
      is_lullaby INTEGER DEFAULT 0,
      is_new INTEGER DEFAULT 1,
      preview_note TEXT DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Storage Settings table
  db.run(`
    CREATE TABLE IF NOT EXISTS storage_config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  // Favorites table
  db.run(`
    CREATE TABLE IF NOT EXISTS favorites (
      user_id TEXT NOT NULL,
      audiobook_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      PRIMARY KEY (user_id, audiobook_id)
    );
  `);

  // Insert Default Storage Config if not exists
  const checkStorage = db.exec("SELECT COUNT(*) as count FROM storage_config WHERE key = 'audio_path'");
  if (!checkStorage.length || !checkStorage[0].values[0] || (checkStorage[0].values[0][0] as number) === 0) {
    const now = new Date().toISOString();
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES (?, ?, ?)", [
      'storage_root',
      path.join(process.cwd(), 'storage'),
      now
    ]);
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES (?, ?, ?)", [
      'audio_path',
      path.join(process.cwd(), 'storage', 'audio'),
      now
    ]);
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES (?, ?, ?)", [
      'images_path',
      path.join(process.cwd(), 'storage', 'images'),
      now
    ]);
    db.run("INSERT OR REPLACE INTO storage_config (key, value, updated_at) VALUES (?, ?, ?)", [
      'server_port',
      '8081',
      now
    ]);
  } else {
    // If it was previously set to 8087, update default to 8081
    db.run("UPDATE storage_config SET value = '8081' WHERE key = 'server_port' AND value = '8087'");
  }

  // Insert Default Admin if no admin exists
  const checkAdmin = db.exec("SELECT COUNT(*) as count FROM users WHERE role = 'admin'");
  if (!checkAdmin.length || !checkAdmin[0].values[0] || (checkAdmin[0].values[0][0] as number) === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('admin123', salt);
    const now = new Date().toISOString();
    db.run(
      "INSERT INTO users (id, username, password_hash, full_name, role, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      ['usr_admin_1', 'admin', hash, 'مدیر صباآوا', 'admin', '👑', now]
    );
  }

  // Seed initial high quality audiobooks if table empty
  const checkBooks = db.exec("SELECT COUNT(*) as count FROM audiobooks");
  if (!checkBooks.length || !checkBooks[0].values[0] || (checkBooks[0].values[0][0] as number) === 0) {
    seedInitialBooks(db);
  }
}

function seedInitialBooks(db: Database) {
  const now = new Date().toISOString();
  const initialBooks = [
    {
      id: 'book_1',
      title: 'خرگوش باهوش و جنگل آرزوها',
      narrator: 'مریم صبوری',
      author: 'افسانه شعبان‌نژاد',
      description: 'داستانی شیرین و آموزنده درباره خرگوش مهربانی که با هوش و همدلی به حیوانات جنگل کمک می‌کند.',
      category: 'bedtime',
      age_group: '۳ تا ۷ سال',
      duration: '۰۸:۴۵',
      duration_seconds: 525,
      audio_url: '/samples/sample_story_1.mp3',
      cover_url: '/sabava-hero-cropped.png',
      likes: 142,
      rating: 4.9,
      is_featured: 1,
      is_lullaby: 0,
      is_new: 1,
      preview_note: 'مناسب برای آرامش شب و قبل از خواب',
    },
    {
      id: 'book_2',
      title: 'سفر شبانه به کهکشان ستاره‌های خندان',
      narrator: 'سمیرا شفیعی',
      author: 'زهرا موسوی',
      description: 'موسیقی و کلامی دلنشین درباره ماجرای سفر به کهکشان ستاره‌های مهربان.',
      category: 'bedtime',
      age_group: '۳ تا ۷ سال',
      duration: '۱۲:۳۰',
      duration_seconds: 750,
      audio_url: '/samples/sample_lullaby_1.mp3',
      cover_url: '/sabava-hero-cropped.png',
      likes: 218,
      rating: 5.0,
      is_featured: 1,
      is_lullaby: 0,
      is_new: 1,
      preview_note: 'همراه با صدای طبیعت و فرکانس آرامش',
    },
    {
      id: 'book_3',
      title: 'ماجراهای فیل کوچولو و ابرهای پنبه‌ای',
      narrator: 'علی شجاعی',
      author: 'ناصر کشاورز',
      description: 'سفری هیجان‌انگیز به آسمان هفتم همراه با فیلی که آرزوی پرواز داشت.',
      category: 'adventure',
      age_group: '۵ تا ۹ سال',
      duration: '۱۵:۱۰',
      duration_seconds: 910,
      audio_url: '/samples/sample_story_2.mp3',
      cover_url: '/sabava-hero-cropped.png',
      likes: 96,
      rating: 4.8,
      is_featured: 0,
      is_lullaby: 0,
      is_new: 1,
      preview_note: 'تقویت قوه تخیل و خلاقیت کودکان',
    },
    {
      id: 'book_4',
      title: 'قصه شیرین شاهزاده و پروانه طلایی',
      narrator: 'ندا پارسا',
      author: 'شکوه قاسم‌نیا',
      description: 'افسانه‌ای باستانی درباره مهربانی با حیوانات و نجات باغ شکوفه‌ها.',
      category: 'fairy',
      age_group: '۶ تا ۱۰ سال',
      duration: '۱۱:۲۰',
      duration_seconds: 680,
      audio_url: '/samples/sample_story_3.mp3',
      cover_url: '/sabava-hero-cropped.png',
      likes: 175,
      rating: 4.9,
      is_featured: 1,
      is_lullaby: 0,
      is_new: 0,
      preview_note: 'روایتی پر از جلوه‌های صوتی گوش‌نواز',
    }
  ];

  for (const b of initialBooks) {
    db.run(
      `INSERT INTO audiobooks (
        id, title, narrator, author, description, category, age_group,
        duration, duration_seconds, audio_url, cover_url, likes, rating,
        is_featured, is_lullaby, is_new, preview_note, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        b.id, b.title, b.narrator, b.author, b.description, b.category, b.age_group,
        b.duration, b.duration_seconds, b.audio_url, b.cover_url, b.likes, b.rating,
        b.is_featured, b.is_lullaby, b.is_new, b.preview_note, now, now
      ]
    );
  }
}

export function queryAll<T = any>(db: Database, sql: string, params: any[] = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const results: T[] = [];
  while (stmt.step()) {
    results.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return results;
}

export function queryOne<T = any>(db: Database, sql: string, params: any[] = []): T | null {
  const results = queryAll<T>(db, sql, params);
  return results.length > 0 ? results[0] : null;
}
