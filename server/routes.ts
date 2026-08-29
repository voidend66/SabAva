import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import fs from 'fs';
import path from 'path';
import { getDb, getDbFilePath, queryAll, queryOne, saveDb } from './db.js';
import { getStoragePaths, getStorageStats, updateStoragePaths, performStorageHealthCheck, uploadMedia } from './storage.js';
import { generateToken, authenticateToken, requireAdmin, requireAuth, AuthenticatedRequest } from './auth.js';
import { logInfo, logWarn, logError, logSuccess, getLogs, clearLogs, exportLogsRaw } from './logger.js';

export const router = express.Router();

// Apply auth middleware globally to parse token if available
router.use(authenticateToken);

/* =========================================================================
   AUTH ROUTES
   ========================================================================= */

// Login
router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      logWarn('auth', 'تلاش ناموفق برای ورود: فیلدهای خالی', { ip: req.ip });
      return res.status(400).json({ error: 'نام کاربری و کلمه عبور الزامی است.' });
    }

    const db = await getDb();
    const user = queryOne<{ id: string; username: string; password_hash: string; full_name: string; role: 'admin' | 'user'; avatar: string }>(
      db,
      'SELECT id, username, password_hash, full_name, role, avatar FROM users WHERE username = ?',
      [username.trim().toLowerCase()]
    );

    if (!user) {
      logWarn('auth', `ورود ناموفق: کاربر پیدا نشد (${username})`, { ip: req.ip });
      return res.status(401).json({ error: 'نام کاربری یا رمز عبور اشتباه است.' });
    }

    const isValid = bcrypt.compareSync(password, user.password_hash);
    if (!isValid) {
      logWarn('auth', `ورود ناموفق: کلمه عبور نادرست برای کاربر (${username})`, { ip: req.ip });
      return res.status(401).json({ error: 'نام کاربری یا رمز عبور اشتباه است.' });
    }

    const authUser = {
      id: user.id,
      username: user.username,
      full_name: user.full_name,
      role: user.role,
      avatar: user.avatar || (user.role === 'admin' ? '👑' : '🌸')
    };

    const token = generateToken(authUser);
    logSuccess('auth', `کاربر ${authUser.full_name} (${authUser.username} - نقش: ${authUser.role}) با موفقیت وارد شد.`);
    res.json({ token, user: authUser });
  } catch (err: any) {
    logError('auth', 'خطای سرور در احراز هویت', { error: err.message });
    res.status(500).json({ error: 'خطای سرور در احراز هویت' });
  }
});

// Register
router.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { username, password, full_name } = req.body;
    if (!username || !password || !full_name) {
      return res.status(400).json({ error: 'تمام فیلدها را کامل کنید.' });
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 3) {
      return res.status(400).json({ error: 'نام کاربری باید حداقل ۳ کاراکتر باشد.' });
    }

    const db = await getDb();
    const existing = queryOne(db, 'SELECT id FROM users WHERE username = ?', [cleanUsername]);
    if (existing) {
      logWarn('auth', `ثبت‌نام ناموفق: نام کاربری تکراری (${cleanUsername})`);
      return res.status(400).json({ error: 'این نام کاربری قبلاً ثبت شده است.' });
    }

    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync(password, salt);
    const id = `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();

    db.run(
      'INSERT INTO users (id, username, password_hash, full_name, role, avatar, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, cleanUsername, hash, full_name.trim(), 'user', '🎧', now]
    );
    saveDb(db);

    const authUser = {
      id,
      username: cleanUsername,
      full_name: full_name.trim(),
      role: 'user' as const,
      avatar: '🎧'
    };

    const token = generateToken(authUser);
    logSuccess('auth', `حساب کاربری جدید برای ${authUser.full_name} (${authUser.username}) ایجاد شد.`);
    res.json({ token, user: authUser });
  } catch (err: any) {
    logError('auth', 'خطای سرور در ایجاد حساب کاربری', { error: err.message });
    res.status(500).json({ error: 'خطای سرور در ایجاد حساب کاربری' });
  }
});

// Current User Profile
router.get('/auth/me', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ error: 'شما وارد نشده‌اید' });
  }
  res.json({ user: req.user });
});

/* =========================================================================
   AUDIOBOOKS & STORIES ROUTES
   ========================================================================= */

// List all audiobooks
router.get('/audiobooks', async (req: Request, res: Response) => {
  try {
    const { category, is_lullaby, search } = req.query;
    const db = await getDb();

    let sql = 'SELECT * FROM audiobooks WHERE 1=1';
    const params: any[] = [];

    if (category && category !== 'all') {
      sql += ' AND category = ?';
      params.push(category);
    }

    if (is_lullaby === 'true' || is_lullaby === '1') {
      sql += ' AND is_lullaby = 1';
    }

    if (search && typeof search === 'string') {
      sql += ' AND (title LIKE ? OR narrator LIKE ? OR author LIKE ? OR description LIKE ?)';
      const term = `%${search.trim()}%`;
      params.push(term, term, term, term);
    }

    sql += ' ORDER BY is_featured DESC, created_at DESC';
    const books = queryAll(db, sql, params);

    // Format for frontend
    const formatted = books.map((b: any) => ({
      id: b.id,
      title: b.title,
      narrator: b.narrator,
      author: b.author || '',
      description: b.description || '',
      category: b.category,
      ageGroup: b.age_group,
      duration: b.duration,
      durationSeconds: b.duration_seconds || 300,
      audioUrl: b.audio_url,
      coverUrl: b.cover_url || '/sabava-hero-cropped.png',
      likes: b.likes || 0,
      rating: b.rating || 5.0,
      isFeatured: Boolean(b.is_featured),
      isLullaby: Boolean(b.is_lullaby),
      isNew: Boolean(b.is_new),
      previewNote: b.preview_note || '',
      createdAt: b.created_at
    }));

    res.json({ audiobooks: formatted });
  } catch (err: any) {
    logError('audio', 'خطا در دریافت لیست کتاب‌های صوتی', { error: err.message });
    res.status(500).json({ error: 'خطای سرور در دریافت کتاب‌های صوتی' });
  }
});

// Get single audiobook
router.get('/audiobooks/:id', async (req: Request, res: Response) => {
  try {
    const db = await getDb();
    const b = queryOne(db, 'SELECT * FROM audiobooks WHERE id = ?', [req.params.id]);
    if (!b) {
      return res.status(404).json({ error: 'کتاب صوتی یافت نشد.' });
    }

    res.json({
      id: b.id,
      title: b.title,
      narrator: b.narrator,
      author: b.author || '',
      description: b.description || '',
      category: b.category,
      ageGroup: b.age_group,
      duration: b.duration,
      durationSeconds: b.duration_seconds || 300,
      audioUrl: b.audio_url,
      coverUrl: b.cover_url,
      likes: b.likes,
      rating: b.rating,
      isFeatured: Boolean(b.is_featured),
      isLullaby: Boolean(b.is_lullaby),
      isNew: Boolean(b.is_new),
      previewNote: b.preview_note,
      createdAt: b.created_at
    });
  } catch (err: any) {
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// Like / Favorite an audiobook
router.post('/audiobooks/:id/like', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const id = req.params.id;
    db.run('UPDATE audiobooks SET likes = likes + 1 WHERE id = ?', [id]);
    saveDb(db);

    const updated = queryOne<{ likes: number; title: string }>(db, 'SELECT likes, title FROM audiobooks WHERE id = ?', [id]);
    logInfo('audio', `پسندیدن قصه: ${updated?.title || id} (مجموع پسندها: ${updated?.likes || 1})`);
    res.json({ success: true, likes: updated?.likes || 0 });
  } catch (err: any) {
    res.status(500).json({ error: 'خطای سرور در ثبت پسندیدن' });
  }
});

/* =========================================================================
   ADMIN MANAGEMENT ROUTES (Protected by requireAdmin)
   ========================================================================= */

// Create Audiobook (Admin only)
router.post(
  '/admin/audiobooks',
  requireAdmin,
  uploadMedia.fields([
    { name: 'audio', maxCount: 1 },
    { name: 'cover', maxCount: 1 }
  ]),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] };
      const {
        title,
        narrator,
        author,
        description,
        category,
        ageGroup,
        duration,
        durationSeconds,
        isFeatured,
        isLullaby,
        previewNote,
        audioUrlCustom,
        coverUrlCustom
      } = req.body;

      if (!title || !narrator || !category) {
        return res.status(400).json({ error: 'عنوان قصه، گوینده و دسته‌بندی الزامی هستند.' });
      }

      // Determine Audio URL
      let finalAudioUrl = audioUrlCustom || '';
      if (files?.audio && files.audio[0]) {
        finalAudioUrl = `/api/media/audio/${files.audio[0].filename}`;
      }

      // Determine Cover URL
      let finalCoverUrl = coverUrlCustom || '/sabava-hero-cropped.png';
      if (files?.cover && files.cover[0]) {
        finalCoverUrl = `/api/media/images/${files.cover[0].filename}`;
      }

      const id = `book_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date().toISOString();

      const db = await getDb();
      db.run(
        `INSERT INTO audiobooks (
          id, title, narrator, author, description, category, age_group,
          duration, duration_seconds, audio_url, cover_url, likes, rating,
          is_featured, is_lullaby, is_new, preview_note, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          title.trim(),
          narrator.trim(),
          author ? author.trim() : '',
          description ? description.trim() : '',
          category,
          ageGroup || '۳ تا ۸ سال',
          duration || '۰۵:۰۰',
          parseInt(durationSeconds) || 300,
          finalAudioUrl,
          finalCoverUrl,
          0,
          5.0,
          isFeatured === 'true' || isFeatured === '1' ? 1 : 0,
          isLullaby === 'true' || isLullaby === '1' ? 1 : 0,
          1,
          previewNote ? previewNote.trim() : '',
          now,
          now
        ]
      );

      saveDb(db);
      logSuccess('audio', `قصه جدید «${title.trim()}» توسط مدیر ثبت و در حافظه ذخیره گردید.`, { id, audioUrl: finalAudioUrl });
      res.json({ success: true, id, message: 'قصه صوتی با موفقیت در حافظه سرور ذخیره شد.' });
    } catch (err: any) {
      logError('audio', `خطا در ایجاد قصه صوتی: ${err.message}`);
      res.status(500).json({ error: 'خطای سرور در ایجاد قصه صوتی' });
    }
  }
);

// Delete Audiobook (Admin only)
router.delete('/admin/audiobooks/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const id = req.params.id;
    const db = await getDb();
    const book = queryOne(db, 'SELECT * FROM audiobooks WHERE id = ?', [id]);

    if (!book) {
      return res.status(404).json({ error: 'کتاب صوتی یافت نشد.' });
    }

    // Try deleting physical media files if hosted in storage
    const paths = await getStoragePaths();
    if (book.audio_url && book.audio_url.startsWith('/api/media/audio/')) {
      const filename = path.basename(book.audio_url);
      const filePath = path.join(paths.audio, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
          logInfo('storage', `فایل صوتی قصه از دیسک حذف شد: ${filename}`);
        } catch {}
      }
    }
    if (book.cover_url && book.cover_url.startsWith('/api/media/images/')) {
      const filename = path.basename(book.cover_url);
      const filePath = path.join(paths.images, filename);
      if (fs.existsSync(filePath)) {
        try {
          fs.unlinkSync(filePath);
          logInfo('storage', `تصویر کاور از دیسک حذف شد: ${filename}`);
        } catch {}
      }
    }

    db.run('DELETE FROM audiobooks WHERE id = ?', [id]);
    saveDb(db);
    logSuccess('audio', `قصه «${book.title}» توسط مدیر حذف گردید.`);

    res.json({ success: true, message: 'کتاب صوتی با موفقیت حذف گردید.' });
  } catch (err: any) {
    logError('audio', `خطا در حذف قصه: ${err.message}`);
    res.status(500).json({ error: 'خطای سرور در حذف قصه' });
  }
});

// Admin System & Storage Stats
router.get('/admin/stats', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const stats = await getStorageStats();
    const totalBooks = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM audiobooks');
    const totalUsers = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM users');
    const totalLullabies = queryOne<{ count: number }>(db, 'SELECT COUNT(*) as count FROM audiobooks WHERE is_lullaby = 1');

    res.json({
      success: true,
      storage: stats,
      database: {
        totalBooks: totalBooks?.count || 0,
        totalUsers: totalUsers?.count || 0,
        totalLullabies: totalLullabies?.count || 0,
        dbEngine: 'SQLite (WebAssembly / Pure-Node File-backed)',
        dbPath: getDbFilePath()
      }
    });
  } catch (err: any) {
    logError('system', 'خطا در دریافت آمار سیستم', { error: err.message });
    res.status(500).json({ error: 'خطای سرور در دریافت آمار سیستم' });
  }
});

// Admin Get Storage Config
router.get('/admin/storage-config', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const paths = await getStoragePaths();
    res.json({ success: true, paths });
  } catch (err: any) {
    res.status(500).json({ error: 'خطای سرور در دریافت تنظیمات ذخیره‌سازی' });
  }
});

// Admin Update Storage Config (Auto-creates directories if not exist)
router.post('/admin/storage-config', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { root, audio, images, port } = req.body;
    const result = await updateStoragePaths({ root, audio, images, port });
    res.json({
      success: true,
      paths: result.paths,
      createdFolders: result.createdFolders,
      message: 'تنظیمات مسیر ذخیره‌سازی سرور با موفقیت ثبت و پوشه‌ها اعتبارسنجی شدند.'
    });
  } catch (err: any) {
    logError('storage', `خطا در ذخیره مسیرهای جدید: ${err.message}`);
    res.status(500).json({ error: 'خطا در ثبت مسیرهای جدید روی دیسک' });
  }
});

// Admin Storage Health Check
router.get('/admin/storage/health-check', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const report = await performStorageHealthCheck();
    res.json({ success: true, report });
  } catch (err: any) {
    logError('storage', `خطا در تست سلامت حافظه: ${err.message}`);
    res.status(500).json({ error: 'خطا در انجام تست سلامت ذخیره‌سازی' });
  }
});

router.post('/admin/storage/health-check', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const report = await performStorageHealthCheck();
    res.json({ success: true, report });
  } catch (err: any) {
    logError('storage', `خطا در اجرای تست سلامت: ${err.message}`);
    res.status(500).json({ error: 'خطا در انجام تست سلامت ذخیره‌سازی' });
  }
});

// Admin Logs API
router.get('/admin/logs', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { level, category, search, limit } = req.query;
    const logs = getLogs({
      level: typeof level === 'string' ? level : undefined,
      category: typeof category === 'string' ? category : undefined,
      search: typeof search === 'string' ? search : undefined,
      limit: limit ? parseInt(limit as string) : 200
    });
    res.json({ success: true, logs });
  } catch (err: any) {
    res.status(500).json({ error: 'خطا در دریافت لاگ‌ها' });
  }
});

router.delete('/admin/logs', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    clearLogs();
    res.json({ success: true, message: 'تمام لاگ‌های سیستم با موفقیت پاک شدند.' });
  } catch (err: any) {
    res.status(500).json({ error: 'خطا در پاک‌سازی لاگ‌ها' });
  }
});

router.get('/admin/logs/download', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const content = exportLogsRaw();
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=sabava-logs-${new Date().toISOString().slice(0, 10)}.log`);
    res.send(content);
  } catch (err: any) {
    res.status(500).json({ error: 'خطا در دانلود لاگ‌ها' });
  }
});

// Admin User List
router.get('/admin/users', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const users = queryAll(db, 'SELECT id, username, full_name, role, avatar, created_at FROM users ORDER BY created_at DESC');
    res.json({ users });
  } catch (err: any) {
    res.status(500).json({ error: 'خطای سرور در دریافت کاربران' });
  }
});

// Admin Change User Role
router.post('/admin/users/:id/role', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { role } = req.body;
    if (role !== 'admin' && role !== 'user') {
      return res.status(400).json({ error: 'نقش نامعتبر است' });
    }
    const db = await getDb();
    db.run('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
    saveDb(db);
    logSuccess('auth', `نقش کاربر به ${role} تغییر یافت (شناسه کاربر: ${req.params.id})`);
    res.json({ success: true, message: 'نقش کاربر با موفقیت تغییر یافت.' });
  } catch (err: any) {
    res.status(500).json({ error: 'خطای سرور' });
  }
});

// Admin Export Database Backup
router.get('/admin/db/export', requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    saveDb(db);
    const dbFile = getDbFilePath();
    logInfo('database', 'خروجی فایل پشتیبان دیتابیس دانلود شد.');

    if (fs.existsSync(dbFile)) {
      res.download(dbFile, `sabava-backup-${new Date().toISOString().slice(0, 10)}.sqlite`);
    } else {
      const fallback = path.join(process.cwd(), 'data', 'sabava.sqlite');
      if (fs.existsSync(fallback)) {
        res.download(fallback, `sabava-backup-${new Date().toISOString().slice(0, 10)}.sqlite`);
      } else {
        res.status(404).json({ error: 'فایل دیتابیس یافت نشد.' });
      }
    }
  } catch (err: any) {
    res.status(500).json({ error: 'خطا در دانلود دیتابیس' });
  }
});

/* =========================================================================
   MEDIA SERVING ROUTES (Audio Streaming with Range Header & Images)
   ========================================================================= */

// Audio streaming with HTTP Range support
router.get('/media/audio/:filename', async (req: Request, res: Response) => {
  try {
    const paths = await getStoragePaths();
    const filename = path.basename(req.params.filename);
    const filePath = path.join(paths.audio, filename);

    if (!fs.existsSync(filePath)) {
      logWarn('audio', `درخواست فایل صوتی ناموجود: ${filename}`);
      return res.status(404).json({ error: 'فایل صوتی یافت نشد.' });
    }

    const stat = fs.statSync(filePath);
    const fileSize = stat.size;
    const range = req.headers.range;

    const ext = path.extname(filename).toLowerCase();
    const contentType = ext === '.mp3' ? 'audio/mpeg' : ext === '.wav' ? 'audio/wav' : ext === '.ogg' ? 'audio/ogg' : 'audio/mp4';

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(filePath, { start, end });
      const head = {
        'Content-Range': `bytes ${start}-${end}/${fileSize}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunksize,
        'Content-Type': contentType,
      };
      res.writeHead(206, head);
      file.pipe(res);
    } else {
      const head = {
        'Content-Length': fileSize,
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
      };
      res.writeHead(200, head);
      fs.createReadStream(filePath).pipe(res);
    }
  } catch (err: any) {
    logError('audio', `خطای استریم فایل صوتی: ${err.message}`);
    res.status(500).send('Audio streaming error');
  }
});

// Image serving
router.get('/media/images/:filename', async (req: Request, res: Response) => {
  try {
    const paths = await getStoragePaths();
    const filename = path.basename(req.params.filename);
    const filePath = path.join(paths.images, filename);

    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'تصویر یافت نشد.' });
    }

    res.sendFile(filePath);
  } catch (err: any) {
    logError('storage', `خطای دریافت تصویر کاور: ${err.message}`);
    res.status(500).send('Image fetch error');
  }
});
