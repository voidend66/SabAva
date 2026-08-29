import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  HardDrive,
  Music,
  UploadCloud,
  Database as DbIcon,
  Users,
  Settings,
  Plus,
  Trash2,
  CheckCircle,
  AlertCircle,
  Folder,
  Server,
  RefreshCw,
  Clock,
  Volume2,
  FileAudio,
  Image as ImageIcon,
  Cpu,
  ShieldCheck,
  Activity,
  FileText,
  Download,
  Search,
  Check,
  Zap,
  Sliders,
  Sparkles,
  AlertTriangle
} from 'lucide-react';
import { Audiobook, User, StorageStats, StoragePaths, SystemLog, StorageHealthReport } from '../types';
import {
  fetchAdminStats,
  fetchStorageConfig,
  saveStorageConfig,
  createAudiobookForm,
  deleteAudiobook,
  fetchUsersList,
  changeUserRole,
  fetchAudiobooks,
  runStorageHealthCheck,
  fetchStorageHealthReport,
  fetchSystemLogs,
  clearSystemLogs
} from '../utils/api';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onAudiobooksChanged: () => void;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  currentUser,
  onAudiobooksChanged
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'storage' | 'logs' | 'audiobooks' | 'upload' | 'users' | 'server_guide'>('overview');
  const [stats, setStats] = useState<{ storage: StorageStats; database: any } | null>(null);
  const [storageConfig, setStorageConfig] = useState<StoragePaths | null>(null);
  const [audiobooks, setAudiobooks] = useState<Audiobook[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Storage Health Check State
  const [healthReport, setHealthReport] = useState<StorageHealthReport | null>(null);
  const [checkingHealth, setCheckingHealth] = useState(false);

  // Logs State
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logLevelFilter, setLogLevelFilter] = useState<string>('all');
  const [logCategoryFilter, setLogCategoryFilter] = useState<string>('all');
  const [logSearchQuery, setLogSearchQuery] = useState('');
  const [autoRefreshLogs, setAutoRefreshLogs] = useState(true);
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const logsIntervalRef = useRef<any>(null);

  // New Audiobook Upload Form State
  const [newTitle, setNewTitle] = useState('');
  const [newNarrator, setNewNarrator] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newCategory, setNewCategory] = useState('bedtime');
  const [newAgeGroup, setNewAgeGroup] = useState('۳ تا ۷ سال');
  const [newDuration, setNewDuration] = useState('۰۸:۳۰');
  const [newDurationSeconds, setNewDurationSeconds] = useState(510);
  const [newDescription, setNewDescription] = useState('');
  const [newPreviewNote, setNewPreviewNote] = useState('');
  const [newIsFeatured, setNewIsFeatured] = useState(false);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [customAudioUrl, setCustomAudioUrl] = useState('');
  const [customCoverUrl, setCustomCoverUrl] = useState('');
  const [uploading, setUploading] = useState(false);

  // Storage paths edit state
  const [editRoot, setEditRoot] = useState('');
  const [editAudio, setEditAudio] = useState('');
  const [editImages, setEditImages] = useState('');
  const [editPort, setEditPort] = useState('8087');

  useEffect(() => {
    if (isOpen) {
      loadAllData();
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      if (logsIntervalRef.current) {
        clearInterval(logsIntervalRef.current);
      }
    };
  }, [isOpen]);

  // Handle auto-refresh for logs
  useEffect(() => {
    if (isOpen && activeTab === 'logs' && autoRefreshLogs) {
      loadLogs();
      logsIntervalRef.current = setInterval(() => {
        loadLogs(false);
      }, 3000);
    } else {
      if (logsIntervalRef.current) {
        clearInterval(logsIntervalRef.current);
      }
    }
    return () => {
      if (logsIntervalRef.current) {
        clearInterval(logsIntervalRef.current);
      }
    };
  }, [isOpen, activeTab, autoRefreshLogs, logLevelFilter, logCategoryFilter, logSearchQuery]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [statsData, cfgData, booksData, usersData, healthData, logsData] = await Promise.all([
        fetchAdminStats(),
        fetchStorageConfig(),
        fetchAudiobooks(),
        fetchUsersList(),
        fetchStorageHealthReport(),
        fetchSystemLogs({ limit: 100 })
      ]);

      if (statsData) setStats(statsData);
      if (cfgData) {
        setStorageConfig(cfgData);
        setEditRoot(cfgData.root);
        setEditAudio(cfgData.audio);
        setEditImages(cfgData.images);
        setEditPort(cfgData.port || '8087');
      }
      setAudiobooks(booksData);
      setUsers(usersData);
      if (healthData) setHealthReport(healthData);
      if (logsData) setLogs(logsData);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async (showLoading = true) => {
    if (showLoading) setLogsLoading(true);
    try {
      const data = await fetchSystemLogs({
        level: logLevelFilter,
        category: logCategoryFilter,
        search: logSearchQuery,
        limit: 150
      });
      setLogs(data);
    } catch (e) {
      console.error('Error fetching logs:', e);
    } finally {
      if (showLoading) setLogsLoading(false);
    }
  };

  const handleClearLogs = async () => {
    if (!window.confirm('آیا از پاک‌سازی تمام لاگ‌های ذخیره‌شده سیستم اطمینان دارید؟')) return;
    const ok = await clearSystemLogs();
    if (ok) {
      setMsg({ type: 'success', text: 'تمام لاگ‌های سیستم با موفقیت پاک شدند.' });
      loadLogs();
    } else {
      setMsg({ type: 'error', text: 'خطا در پاک‌سازی لاگ‌ها.' });
    }
  };

  const handleRunHealthCheck = async () => {
    setCheckingHealth(true);
    setMsg(null);
    try {
      const report = await runStorageHealthCheck();
      if (report) {
        setHealthReport(report);
        if (report.healthy) {
          setMsg({
            type: 'success',
            text: `تست سلامت حافظه با موفقیت انجام شد: ذخیره‌سازی در هارد اکسترنال تأیید شد (${report.writeLatencyMs}ms سرعت نوشتن).`
          });
        } else {
          setMsg({
            type: 'error',
            text: 'تست سلامت دارای هشدار یا خطاست. لطفاً جزئیات بررسی را در زیر مشاهده کنید.'
          });
        }
        // Also refresh stats
        const newStats = await fetchAdminStats();
        if (newStats) setStats(newStats);
      } else {
        setMsg({ type: 'error', text: 'خطا در انجام تست سلامت ذخیره‌سازی.' });
      }
    } catch (e) {
      setMsg({ type: 'error', text: 'عدم دریافت پاسخ از سرویس تست حافظه.' });
    } finally {
      setCheckingHealth(false);
    }
  };

  const applyPresetPath = (presetRoot: string) => {
    const cleanRoot = presetRoot.trim();
    setEditRoot(cleanRoot);
    setEditAudio(`${cleanRoot}/audio`);
    setEditImages(`${cleanRoot}/images`);
  };

  const handleSaveStorage = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMsg(null);
    const ok = await saveStorageConfig({
      root: editRoot,
      audio: editAudio,
      images: editImages,
      port: editPort
    });
    if (ok) {
      setMsg({
        type: 'success',
        text: 'مسیرهای ذخیره‌سازی روی هارد اکسترنال بروزرسانی و پوشه‌ها در صورت عدم وجود خودکار ایجاد شدند.'
      });
      loadAllData();
    } else {
      setMsg({ type: 'error', text: 'خطا در ثبت مسیر ذخیره‌سازی.' });
    }
    setLoading(false);
  };

  const handleUploadAudiobook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newNarrator.trim()) {
      setMsg({ type: 'error', text: 'لطفاً نام قصه و گوینده را وارد نمایید.' });
      return;
    }

    setUploading(true);
    setMsg(null);

    const formData = new FormData();
    formData.append('title', newTitle);
    formData.append('narrator', newNarrator);
    formData.append('author', newAuthor);
    formData.append('category', newCategory);
    formData.append('ageGroup', newAgeGroup);
    formData.append('duration', newDuration);
    formData.append('durationSeconds', String(newDurationSeconds));
    formData.append('description', newDescription);
    formData.append('previewNote', newPreviewNote);
    formData.append('isFeatured', newIsFeatured ? '1' : '0');

    if (audioFile) {
      formData.append('audio', audioFile);
    } else if (customAudioUrl) {
      formData.append('audioUrlCustom', customAudioUrl);
    }

    if (coverFile) {
      formData.append('cover', coverFile);
    } else if (customCoverUrl) {
      formData.append('coverUrlCustom', customCoverUrl);
    }

    const res = await createAudiobookForm(formData);
    if (res.success) {
      setMsg({ type: 'success', text: 'کتاب صوتی با موفقیت در سیستم ذخیره و در دیتابیس SQLite ثبت شد.' });
      // Reset form
      setNewTitle('');
      setNewNarrator('');
      setNewAuthor('');
      setNewDescription('');
      setNewPreviewNote('');
      setAudioFile(null);
      setCoverFile(null);
      setCustomAudioUrl('');
      setCustomCoverUrl('');
      loadAllData();
      onAudiobooksChanged();
      setActiveTab('audiobooks');
    } else {
      setMsg({ type: 'error', text: res.error || 'خطا در بارگذاری قصه صوتی.' });
    }
    setUploading(false);
  };

  const handleDeleteBook = async (id: string, title: string) => {
    if (!window.confirm(`آیا از حذف قصه «${title}» از حافظه سرور اطمینان دارید؟`)) return;
    setLoading(true);
    const ok = await deleteAudiobook(id);
    if (ok) {
      setMsg({ type: 'success', text: `قصه «${title}» با موفقیت از دیسک و دیتابیس حذف شد.` });
      loadAllData();
      onAudiobooksChanged();
    } else {
      setMsg({ type: 'error', text: 'خطا در حذف قصه صوتی.' });
    }
    setLoading(false);
  };

  const handleToggleRole = async (userId: string, currentRole: 'admin' | 'user') => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin';
    const ok = await changeUserRole(userId, newRole);
    if (ok) {
      setMsg({ type: 'success', text: 'نقش کاربر با موفقیت تغییر یافت.' });
      loadAllData();
    } else {
      setMsg({ type: 'error', text: 'خطا در تغییر نقش کاربر.' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1 sm:p-4 md:p-6 bg-black/85 backdrop-blur-xl animate-fade-in box-border" dir="rtl">
      <div className="relative w-full max-w-6xl h-[94vh] sm:h-[90vh] bg-slate-900/95 border border-white/20 rounded-2xl sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden text-white box-border">
        {/* Header */}
        <div className="px-3 sm:px-6 py-2.5 sm:py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/80">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl sm:rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-lg shadow-pink-500/20 flex-shrink-0">
              <Server className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                <h2 className="text-xs sm:text-base md:text-lg font-black text-white truncate">پنل مدیریت صباآوا</h2>
                <span className="bg-pink-500/20 text-pink-300 border border-pink-500/40 text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full flex-shrink-0">
                  سرور مرکزی
                </span>
                <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full hidden xs:flex items-center gap-1 flex-shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  SQLite متصل
                </span>
                {healthReport?.healthy && (
                  <span className="bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-[9px] sm:text-[10px] font-black px-1.5 sm:px-2 py-0.5 rounded-full hidden sm:flex items-center gap-1 flex-shrink-0">
                    <CheckCircle className="w-2.5 h-2.5" />
                    هارد سالم ({healthReport.writeLatencyMs}ms)
                  </span>
                )}
              </div>
              <p className="text-[10px] sm:text-xs text-white/60 mt-0.5 hidden sm:block truncate">
                مدیریت جامع حافظه، هارد اکسترنال، لاگ‌های سیستمی، سلامت دیسک و قصه‌های صوتی صباآوا
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <button
              onClick={loadAllData}
              disabled={loading}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-white/80 transition-colors"
              title="بروزرسانی اطلاعات"
            >
              <RefreshCw className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-white/10 hover:bg-white/20 text-white/80 transition-colors"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Message Banner */}
        {msg && (
          <div
            className={`px-4 sm:px-6 py-2 text-[11px] sm:text-xs flex items-center justify-between border-b ${
              msg.type === 'success'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-200'
                : 'bg-red-500/20 border-red-500/40 text-red-200'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {msg.type === 'success' ? <CheckCircle className="w-3.5 h-3.5 flex-shrink-0" /> : <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />}
              <span className="truncate">{msg.text}</span>
            </div>
            <button onClick={() => setMsg(null)} className="text-white/60 hover:text-white mr-2">✕</button>
          </div>
        )}

        {/* Content Body with Navigation */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          {/* Navigation Sidebar / Horizontal Tabs on Mobile */}
          <div className="w-full md:w-56 lg:w-64 bg-slate-950/50 border-b md:border-b-0 md:border-l border-white/10 p-1.5 sm:p-2.5 md:p-3 flex md:flex-col gap-1 sm:gap-1.5 overflow-x-auto md:overflow-y-auto scrollbar-none shrink-0">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'overview' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Cpu className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>داشبورد</span>
            </button>

            <button
              onClick={() => setActiveTab('storage')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'storage' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <HardDrive className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>هارد اکسترنال و سلامت حافظه</span>
            </button>

            <button
              onClick={() => setActiveTab('logs')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'logs' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>لاگ‌ها و رویدادهای سیستم</span>
            </button>

            <button
              onClick={() => setActiveTab('audiobooks')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'audiobooks' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Music className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>قصه‌ها ({audiobooks.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('upload')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'upload' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>افزودن قصه</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'users' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>کاربران ({users.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('server_guide')}
              className={`flex-shrink-0 md:w-full px-2.5 sm:px-3.5 py-1.5 md:py-2.5 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold transition-all flex items-center gap-1.5 sm:gap-2.5 whitespace-nowrap ${
                activeTab === 'server_guide' ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md' : 'text-white/70 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Settings className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
              <span>راهنمای استقرار سرور</span>
            </button>
          </div>

          {/* Main Tab Panels */}
          <div className="flex-1 p-3 sm:p-5 md:p-6 overflow-y-auto bg-slate-900/60">
            {/* TAB 1: OVERVIEW */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                {/* Status Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="p-4 rounded-2xl bg-gradient-to-br from-pink-500/20 to-pink-600/10 border border-pink-500/30 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-pink-500/30 flex items-center justify-center text-pink-300">
                      <Music className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xl font-black text-white">{stats?.database?.totalBooks ?? audiobooks.length}</div>
                      <div className="text-xs text-white/70">تعداد کل قصه‌ها</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-purple-500/20 to-purple-600/10 border border-purple-500/30 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-purple-500/30 flex items-center justify-center text-purple-300">
                      <HardDrive className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xl font-black text-white font-mono">{stats?.storage?.totalStats?.mb || '0'} MB</div>
                      <div className="text-xs text-white/70">حجم ذخیره‌سازی محلی</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-emerald-600/10 border border-emerald-500/30 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/30 flex items-center justify-center text-emerald-300">
                      <DbIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xl font-black text-white font-mono">{stats?.storage?.databaseSize?.kb || '0'} KB</div>
                      <div className="text-xs text-white/70">حجم دیتابیس SQLite</div>
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-cyan-600/10 border border-cyan-500/30 flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-cyan-500/30 flex items-center justify-center text-cyan-300">
                      <Activity className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="text-xl font-black text-white">{healthReport?.healthy ? '۱۰۰٪ سالم' : 'آماده تست'}</div>
                      <div className="text-xs text-white/70">وضعیت هارد و ذخیره‌سازی</div>
                    </div>
                  </div>
                </div>

                {/* Storage Health Quick Action Banner */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-950/80 to-purple-950/40 border border-white/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-pink-500/20 flex items-center justify-center text-pink-300 shrink-0">
                      <Activity className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-white">تست اعتبارسنجی و خواندن/نوشتن هارد اکسترنال</h4>
                      <p className="text-[11px] text-white/60">
                        بررسی زنده ایجاد خودکار پوشه‌ها، محاسبه سرعت نوشتن و تطابق چک‌سام SHA-256
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('storage');
                      handleRunHealthCheck();
                    }}
                    disabled={checkingHealth}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-bold text-xs shadow-md flex items-center gap-2 flex-shrink-0"
                  >
                    <Zap className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
                    <span>{checkingHealth ? 'در حال اجرای تست...' : 'اجرای تست سلامت هارد'}</span>
                  </button>
                </div>

                {/* Server Hardware & Environment Card */}
                <div className="p-5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-4">
                  <h3 className="text-sm font-black text-white flex items-center gap-2">
                    <Server className="w-4 h-4 text-pink-400" />
                    مشخصات فنی و پلتفرم اجرایی سرور
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-white/50 block mb-1">مسیر ریشه فعال ذخیره‌سازی</span>
                      <span className="font-mono text-pink-300 font-bold break-all">{storageConfig?.root || './storage'}</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-white/50 block mb-1">سیستم‌عامل و پلتفرم</span>
                      <span className="font-mono text-white font-bold">{stats?.storage.platform} ({stats?.storage.nodeVersion})</span>
                    </div>
                    <div className="p-3 rounded-xl bg-white/5 border border-white/10">
                      <span className="text-white/50 block mb-1">زمان آنلاین بودن (Uptime)</span>
                      <span className="font-mono text-white font-bold">
                        {stats?.storage.uptimeSeconds ? `${Math.floor(stats.storage.uptimeSeconds / 60)} دقیقه` : 'در حال اجرا'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                    <div className="text-xs text-white/70">
                      آدرس دسترسی در شبکه محلی: <code className="bg-black/50 text-pink-300 px-2 py-0.5 rounded font-mono">http://localhost:8087</code>
                    </div>
                    <a
                      href="/api/admin/db/export"
                      download
                      className="px-3.5 py-1.5 rounded-xl bg-purple-500/30 hover:bg-purple-500/50 border border-purple-400/40 text-xs font-bold text-white flex items-center gap-1.5 transition-all"
                    >
                      <DbIcon className="w-3.5 h-3.5" />
                      دانلود فایل پشتیبان SQLite
                    </a>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: STORAGE & EXTERNAL HDD HEALTH CHECK */}
            {activeTab === 'storage' && (
              <div className="space-y-6 max-w-4xl">
                {/* Health Check Interactive Section */}
                <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-slate-950/90 to-purple-950/40 border border-white/15 space-y-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-black text-white flex items-center gap-2">
                        <Activity className="w-4 h-4 text-emerald-400" />
                        تست سلامت و اعتبارسنجی ذخیره‌سازی در هارد اکسترنال
                      </h3>
                      <p className="text-xs text-white/70 mt-1">
                        آزمون بلادرنگ مجوز نوشتن/خواندن، ایجاد خودکار فولدرهای ناموجود و محاسبه هش چک‌سام داده‌ها
                      </p>
                    </div>

                    <button
                      onClick={handleRunHealthCheck}
                      disabled={checkingHealth}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs shadow-lg shadow-emerald-500/20 flex items-center gap-2 transition-all disabled:opacity-50 shrink-0"
                    >
                      <Zap className={`w-4 h-4 ${checkingHealth ? 'animate-spin' : ''}`} />
                      <span>{checkingHealth ? 'در حال اجرای تست دیسک...' : 'شروع تست سلامت حافظه'}</span>
                    </button>
                  </div>

                  {/* Health Results Box */}
                  {healthReport ? (
                    <div className="space-y-3 pt-2">
                      {/* Metric Pills */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                        <div className={`p-2.5 rounded-xl border ${healthReport.healthy ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' : 'bg-red-500/10 border-red-500/30 text-red-300'}`}>
                          <span className="text-[10px] text-white/50 block">وضعیت کلی</span>
                          <span className="font-bold">{healthReport.healthy ? '✅ کاملاً سالم و فعال' : '⚠️ نیاز به بررسی'}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white">
                          <span className="text-[10px] text-white/50 block">سرعت نوشتن (Latency)</span>
                          <span className="font-bold font-mono text-pink-300">{healthReport.writeLatencyMs} ms</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white">
                          <span className="text-[10px] text-white/50 block">تطابق هش (Integrity)</span>
                          <span className="font-bold text-emerald-300">{healthReport.integrityMatch ? '۱۰۰٪ SHA-256' : 'عدم تطابق'}</span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-white">
                          <span className="text-[10px] text-white/50 block">نوع حافظه</span>
                          <span className="font-bold text-cyan-300">{healthReport.isExternalDrive ? 'هارد اکسترنال / USB' : 'حافظه سیستم'}</span>
                        </div>
                      </div>

                      {/* Auto-created folders badge if any */}
                      {healthReport.autoCreatedFolders && healthReport.autoCreatedFolders.length > 0 && (
                        <div className="p-3 rounded-xl bg-purple-500/20 border border-purple-400/40 text-purple-200 text-xs flex items-center gap-2">
                          <Folder className="w-4 h-4 shrink-0 text-purple-300" />
                          <span>
                            پوشه‌های زیر وجود نداشتند و به صورت خودکار در هارد ساخته شدند:
                            {' '}
                            <code className="bg-black/40 px-1.5 py-0.5 rounded font-mono text-[11px] text-pink-300">
                              {healthReport.autoCreatedFolders.join(' ، ')}
                            </code>
                          </span>
                        </div>
                      )}

                      {/* Step by step Checks */}
                      <div className="space-y-1.5 pt-1">
                        <div className="text-xs font-bold text-white/80 mb-1">نتایج بررسی گام‌به‌گام هارد و سیستم‌فایل:</div>
                        {healthReport.checks.map((check, idx) => (
                          <div
                            key={idx}
                            className={`p-2.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                              check.passed
                                ? 'bg-white/5 border-white/10 text-white/90'
                                : 'bg-red-500/15 border-red-500/40 text-red-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {check.passed ? (
                                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                              )}
                              <span className="font-bold text-white shrink-0">{check.name}:</span>
                              <span className="text-white/70 truncate text-[11px]">{check.message}</span>
                            </div>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold shrink-0 ${
                              check.passed ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                            }`}>
                              {check.passed ? 'موفق' : 'خطا'}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl bg-white/5 border border-dashed border-white/10 text-center text-xs text-white/60">
                      برای بررسی سلامت هارد اکسترنال، ایجاد خودکار پوشه‌ها و تست نوشتن و خواندن، دکمه «شروع تست سلامت حافظه» را بزنید.
                    </div>
                  )}
                </div>

                {/* Storage Configuration Form */}
                <form onSubmit={handleSaveStorage} className="p-4 sm:p-5 rounded-2xl bg-slate-950/70 border border-white/10 space-y-4">
                  <div className="border-b border-white/10 pb-3">
                    <h3 className="text-sm font-black text-white flex items-center gap-2">
                      <HardDrive className="w-4 h-4 text-pink-400" />
                      تغییر محل ذخیره‌سازی روی هارد اکسترنال (External HDD / USB)
                    </h3>
                    <p className="text-xs text-white/70 mt-1">
                      می‌توانید مسیر ذخیره قصه‌ها را روی هارد اکسترنال، فلش مموری یا حافظه سرور تغییر دهید. اگر پوشه وجود نداشته باشد، خودکار ساخته خواهد شد.
                    </p>
                  </div>

                  {/* Quick Presets for External Drives */}
                  <div className="space-y-1.5">
                    <span className="text-xs font-bold text-white/70 block">مسیرهای آماده هارد اکسترنال و سیستم (کلیک برای انتخاب سریع):</span>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => applyPresetPath('/media/storage/EXTERNAL_HDD/sabava_data')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-pink-500/30 border border-white/15 text-[11px] font-mono text-pink-300 transition-colors"
                      >
                        /media/storage/EXTERNAL_HDD/sabava_data
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPath('/media/storage/USB_DRIVE/sabava')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-purple-500/30 border border-white/15 text-[11px] font-mono text-purple-300 transition-colors"
                      >
                        /media/storage/USB_DRIVE/sabava
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPath('/mnt/external_storage/sabava')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-cyan-500/30 border border-white/15 text-[11px] font-mono text-cyan-300 transition-colors"
                      >
                        /mnt/external_storage/sabava
                      </button>
                      <button
                        type="button"
                        onClick={() => applyPresetPath(storageConfig?.root || './storage')}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-[11px] font-mono text-white/70 transition-colors"
                      >
                        پیش‌فرض سیستم
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">
                      مسیر ریشه ذخیره‌سازی در هارد (Storage Root) *
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        value={editRoot}
                        onChange={(e) => {
                          setEditRoot(e.target.value);
                          setEditAudio(`${e.target.value.trim()}/audio`);
                          setEditImages(`${e.target.value.trim()}/images`);
                        }}
                        placeholder="/media/storage/EXTERNAL_HDD/sabava_data"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white font-mono pl-10"
                      />
                      <Folder className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                    </div>
                    <span className="text-[10px] text-white/50 mt-1 block">
                      ✨ در صورت عدم وجود این پوشه روی هارد، سرور آن را به صورت خودکار ایجاد خواهد کرد.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-white/80 mb-1">
                        پوشه فایل‌های صوتی (Audio Path) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editAudio}
                        onChange={(e) => setEditAudio(e.target.value)}
                        placeholder="/media/storage/EXTERNAL_HDD/sabava_data/audio"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-white/80 mb-1">
                        پوشه تصاویر کاور (Images Path) *
                      </label>
                      <input
                        type="text"
                        required
                        value={editImages}
                        onChange={(e) => setEditImages(e.target.value)}
                        placeholder="/media/storage/EXTERNAL_HDD/sabava_data/images"
                        className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">
                      پورت سرور (Server Port)
                    </label>
                    <input
                      type="text"
                      required
                      value={editPort}
                      onChange={(e) => setEditPort(e.target.value)}
                      placeholder="8087"
                      className="w-full max-w-xs px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white font-mono text-center"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={loading}
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-black text-xs shadow-md transition-all flex items-center gap-2"
                    >
                      <Check className="w-4 h-4" />
                      <span>ذخیره و اعمال تنظیمات هارد اکسترنال</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* TAB 3: SYSTEM & STORAGE LOGS */}
            {activeTab === 'logs' && (
              <div className="space-y-4 max-w-5xl">
                {/* Logs Toolbar */}
                <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-950/80 border border-white/15 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <FileText className="w-5 h-5 text-pink-400" />
                      <div>
                        <h3 className="text-sm font-black text-white">رویدادها و لاگ‌های کامل سیستم صباآوا</h3>
                        <span className="text-[11px] text-white/60">
                          ثبت بلادرنگ عملیات هارد اکسترنال، استریم صوت، احراز هویت و پایگاه داده
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <label className="flex items-center gap-1.5 bg-white/5 border border-white/10 px-2.5 py-1.5 rounded-xl text-[11px] cursor-pointer text-white/80">
                        <input
                          type="checkbox"
                          checked={autoRefreshLogs}
                          onChange={(e) => setAutoRefreshLogs(e.target.checked)}
                          className="rounded accent-pink-500"
                        />
                        <span className="flex items-center gap-1">
                          <span className={`w-2 h-2 rounded-full ${autoRefreshLogs ? 'bg-emerald-400 animate-pulse' : 'bg-white/30'}`} />
                          بروزرسانی زنده (هر ۳ ثانیه)
                        </span>
                      </label>

                      <button
                        onClick={() => loadLogs()}
                        disabled={logsLoading}
                        className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1 transition-all"
                        title="بروزرسانی دستی"
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
                        <span>بروزرسانی</span>
                      </button>

                      <a
                        href="/api/admin/logs/download"
                        download
                        className="px-2.5 py-1.5 rounded-xl bg-purple-500/25 hover:bg-purple-500/40 border border-purple-400/40 text-purple-200 text-xs font-bold flex items-center gap-1 transition-all"
                        title="دانلود فایل خام لاگ"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>دانلود لاگ‌ها (.log)</span>
                      </a>

                      <button
                        onClick={handleClearLogs}
                        className="px-2.5 py-1.5 rounded-xl bg-red-500/20 hover:bg-red-500/35 border border-red-500/30 text-red-200 text-xs font-bold flex items-center gap-1 transition-all"
                        title="پاک‌سازی تاریخچه لاگ‌ها"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>پاک‌سازی</span>
                      </button>
                    </div>
                  </div>

                  {/* Filters Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                    {/* Search */}
                    <div className="relative">
                      <input
                        type="text"
                        value={logSearchQuery}
                        onChange={(e) => setLogSearchQuery(e.target.value)}
                        placeholder="جستجو در پیام یا جزئیات لاگ..."
                        className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white/5 border border-white/10 focus:border-pink-400 text-xs text-white focus:outline-none"
                      />
                      <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    </div>

                    {/* Level Filter */}
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-white/60 text-[11px] shrink-0">سطح:</span>
                      <select
                        value={logLevelFilter}
                        onChange={(e) => setLogLevelFilter(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-slate-800 border border-white/10 text-xs text-white focus:outline-none"
                      >
                        <option value="all">همه سطوح</option>
                        <option value="success">✅ موفقیت (Success)</option>
                        <option value="info">ℹ️ اطلاعات (Info)</option>
                        <option value="warn">⚠️ هشدار (Warning)</option>
                        <option value="error">❌ خطا (Error)</option>
                      </select>
                    </div>

                    {/* Category Filter */}
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="text-white/60 text-[11px] shrink-0">دسته‌بندی:</span>
                      <select
                        value={logCategoryFilter}
                        onChange={(e) => setLogCategoryFilter(e.target.value)}
                        className="w-full px-2.5 py-1.5 rounded-xl bg-slate-800 border border-white/10 text-xs text-white focus:outline-none"
                      >
                        <option value="all">همه دسته‌ها</option>
                        <option value="storage">💾 ذخیره‌سازی و هارد</option>
                        <option value="audio">🎵 صوت و قصه‌ها</option>
                        <option value="auth">🔐 احراز هویت و کاربران</option>
                        <option value="database">🗄️ پایگاه داده SQLite</option>
                        <option value="system">⚙️ سیستم و سرور</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Log Terminal List */}
                <div className="rounded-2xl bg-black/80 border border-white/15 overflow-hidden font-mono text-xs shadow-inner">
                  <div className="px-4 py-2.5 bg-slate-950/90 border-b border-white/10 flex items-center justify-between text-white/60 text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-yellow-500/80" />
                      <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                      <span className="font-bold text-white/80 mr-2">Sabava Event Monitor</span>
                    </div>
                    <span>تعداد لاگ‌های نمایش داده شده: {logs.length}</span>
                  </div>

                  <div className="max-h-[480px] overflow-y-auto divide-y divide-white/5 p-2 space-y-1">
                    {logs.length === 0 ? (
                      <div className="py-12 text-center text-white/40">
                        {logsLoading ? 'در حال دریافت لاگ‌ها...' : 'هیچ لاگی با فیلتر انتخابی یافت نشد.'}
                      </div>
                    ) : (
                      logs.map((log) => {
                        const isExpanded = expandedLogId === log.id;
                        return (
                          <div
                            key={log.id}
                            className={`p-2 rounded-xl transition-all ${
                              log.level === 'error'
                                ? 'bg-red-500/10 hover:bg-red-500/20 text-red-200'
                                : log.level === 'warn'
                                ? 'bg-yellow-500/10 hover:bg-yellow-500/20 text-yellow-200'
                                : log.level === 'success'
                                ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-200'
                                : 'bg-white/5 hover:bg-white/10 text-white/90'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                {/* Time */}
                                <span className="text-[10px] text-white/40 whitespace-nowrap">
                                  {new Date(log.timestamp).toLocaleTimeString('fa-IR')}
                                </span>

                                {/* Level Badge */}
                                <span
                                  className={`text-[9px] px-1.5 py-0.2 rounded font-black uppercase ${
                                    log.level === 'error'
                                      ? 'bg-red-500/30 text-red-300 border border-red-500/50'
                                      : log.level === 'warn'
                                      ? 'bg-yellow-500/30 text-yellow-300 border border-yellow-500/50'
                                      : log.level === 'success'
                                      ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-500/50'
                                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                  }`}
                                >
                                  {log.level}
                                </span>

                                {/* Category Badge */}
                                <span className="text-[9px] px-1.5 py-0.2 rounded bg-white/10 text-white/70 border border-white/10">
                                  {log.category}
                                </span>

                                {/* Message */}
                                <span className="text-[11px] font-sans font-medium text-white/95 break-all">
                                  {log.message}
                                </span>
                              </div>

                              {log.details && (
                                <button
                                  onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                                  className="text-[10px] text-pink-300 hover:text-pink-200 bg-pink-500/10 px-2 py-0.5 rounded border border-pink-500/30 shrink-0 font-sans"
                                >
                                  {isExpanded ? 'بستن' : 'جزئیات'}
                                </button>
                              )}
                            </div>

                            {/* Collapsible Details */}
                            {isExpanded && log.details && (
                              <pre className="mt-2 p-2.5 rounded-lg bg-black/70 border border-white/10 text-[10px] text-pink-200 overflow-x-auto text-left font-mono" dir="ltr">
                                {JSON.stringify(log.details, null, 2)}
                              </pre>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: AUDIOBOOKS LIST */}
            {activeTab === 'audiobooks' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-white">فهرست کتاب‌های صوتی ثبت شده در SQLite</h3>
                  <button
                    onClick={() => setActiveTab('upload')}
                    className="px-3 py-1.5 rounded-xl bg-pink-500 hover:bg-pink-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
                  >
                    <Plus className="w-4 h-4" />
                    افزودن قصه جدید
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {audiobooks.map((book) => (
                    <div
                      key={book.id}
                      className="p-3.5 rounded-2xl bg-white/5 border border-white/10 hover:border-pink-500/40 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={book.coverUrl || '/sabava-hero-cropped.png'}
                          alt={book.title}
                          className="w-12 h-12 rounded-xl object-cover border border-white/10 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-white truncate">{book.title}</h4>
                          <div className="text-[11px] text-white/60 flex items-center gap-2 mt-0.5">
                            <span>گوینده: {book.narrator}</span>
                            <span>•</span>
                            <span className="font-mono">{book.duration}</span>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <span className="text-[10px] bg-white/10 px-1.5 py-0.2 rounded text-white/80">
                              {book.category}
                            </span>
                            {book.isFeatured && (
                              <span className="text-[9px] bg-pink-500/20 text-pink-300 border border-pink-500/40 px-1.5 py-0.2 rounded font-black">
                                ویژه
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => handleDeleteBook(book.id, book.title)}
                        className="p-2 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-300 transition-colors shrink-0"
                        title="حذف قصه"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: UPLOAD & NEW AUDIOBOOK */}
            {activeTab === 'upload' && (
              <form onSubmit={handleUploadAudiobook} className="space-y-4 max-w-2xl">
                <h3 className="text-sm font-black text-white flex items-center gap-2">
                  <UploadCloud className="w-4 h-4 text-pink-400" />
                  آپلود فایل صوتی و ثبت قصه جدید در سرور صباآوا
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">نام قصه *</label>
                    <input
                      type="text"
                      required
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="مثال: شنگول و منگول"
                      className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">گوینده / راوی *</label>
                    <input
                      type="text"
                      required
                      value={newNarrator}
                      onChange={(e) => setNewNarrator(e.target.value)}
                      placeholder="مثال: مریم صبوری"
                      className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">دسته‌بندی</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white"
                    >
                      <option value="bedtime">قصه‌های خواب و شب</option>
                      <option value="adventure">ماجراجویی</option>
                      <option value="fairy">افسانه‌ای</option>
                      <option value="nature">طبیعت و حیوانات</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">رده سنی</label>
                    <input
                      type="text"
                      value={newAgeGroup}
                      onChange={(e) => setNewAgeGroup(e.target.value)}
                      placeholder="۳ تا ۷ سال"
                      className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-white/80 mb-1">مدت زمان</label>
                    <input
                      type="text"
                      value={newDuration}
                      onChange={(e) => setNewDuration(e.target.value)}
                      placeholder="۰۸:۳۰"
                      className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white font-mono text-center"
                    />
                  </div>
                </div>

                {/* File Uploads */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 rounded-2xl bg-white/5 border border-dashed border-white/20 text-center">
                    <FileAudio className="w-8 h-8 mx-auto text-pink-400 mb-2" />
                    <label className="block text-xs font-bold text-white mb-1">فایل صوتی (MP3/WAV)</label>
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={(e) => setAudioFile(e.target.files ? e.target.files[0] : null)}
                      className="text-xs text-white/70 file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:bg-pink-500 file:text-white"
                    />
                    {audioFile && <p className="text-[11px] text-emerald-300 mt-2 font-mono">انتخاب شد: {audioFile.name}</p>}
                  </div>

                  <div className="p-4 rounded-2xl bg-white/5 border border-dashed border-white/20 text-center">
                    <ImageIcon className="w-8 h-8 mx-auto text-purple-400 mb-2" />
                    <label className="block text-xs font-bold text-white mb-1">تصویر کاور قصه (PNG/JPG)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => setCoverFile(e.target.files ? e.target.files[0] : null)}
                      className="text-xs text-white/70 file:mr-2 file:py-1 file:px-3 file:rounded-full file:border-0 file:text-xs file:bg-purple-500 file:text-white"
                    />
                    {coverFile && <p className="text-[11px] text-emerald-300 mt-2 font-mono">انتخاب شد: {coverFile.name}</p>}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-white/80 mb-1">توضیحات و خلاصه قصه</label>
                  <textarea
                    rows={2}
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    placeholder="خلاصه داستانی که کودک خواهد شنید..."
                    className="w-full px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-xs text-white"
                  />
                </div>

                <div className="flex items-center gap-6">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={newIsFeatured}
                      onChange={(e) => setNewIsFeatured(e.target.checked)}
                      className="rounded accent-pink-500"
                    />
                    <span>نمایش در قصه‌های ویژه صفحه اول</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={uploading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-black text-xs shadow-lg shadow-pink-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <UploadCloud className="w-4 h-4" />
                  {uploading ? 'در حال ذخیره‌سازی روی دیسک سرور...' : 'ذخیره و انتشار قصه در دیتابیس'}
                </button>
              </form>
            )}

            {/* TAB 6: USERS */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <h3 className="text-sm font-black text-white">کاربران ثبت شده در سامانه</h3>
                <div className="divide-y divide-white/10 rounded-2xl bg-white/5 border border-white/10 overflow-hidden">
                  {users.map((u) => (
                    <div key={u.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{u.avatar || '👤'}</span>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <span>{u.full_name}</span>
                            <span className="font-mono text-[11px] text-white/50">(@{u.username})</span>
                          </div>
                          <span className={`text-[10px] px-2 py-0.5 rounded-full mt-1 inline-block ${
                            u.role === 'admin' ? 'bg-pink-500/20 text-pink-300 border border-pink-500/40 font-black' : 'bg-white/10 text-white/70'
                          }`}>
                            {u.role === 'admin' ? '👑 مدیر کل صباآوا' : 'کاربر عادی'}
                          </span>
                        </div>
                      </div>

                      {u.id !== currentUser?.id && (
                        <button
                          onClick={() => handleToggleRole(u.id, u.role)}
                          className="text-xs px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 transition-colors"
                        >
                          {u.role === 'admin' ? 'تغییر به کاربر عادی' : 'ارتقا به مدیر کل'}
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: SERVER SETUP GUIDE */}
            {activeTab === 'server_guide' && (
              <div className="space-y-4 max-w-2xl text-xs text-white/90 leading-relaxed">
                <div className="p-4 rounded-2xl bg-slate-950 border border-white/15 space-y-2">
                  <h4 className="text-sm font-black text-pink-300">مراحل راه‌اندازی و اجرای دائمی سرور با پورت 8087</h4>
                  <p className="text-white/70">
                    برای اجرای دائمی برنامه در پس‌زمینه سرور لینوکس به صورت اتوماتیک در زمان بوت:
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-black/60 font-mono text-[11px] text-pink-200 border border-white/10 space-y-2">
                  <p className="text-white/60"># ۱. نصب پکیج‌ها و بیلد پروژه:</p>
                  <p className="text-emerald-300">npm install</p>
                  <p className="text-emerald-300">npm run build</p>
                  <p className="text-white/60 mt-3"># ۲. مانت کردن هارد اکسترنال USB (در صورت استفاده):</p>
                  <p className="text-cyan-300">sudo mkdir -p /media/storage/EXTERNAL_HDD</p>
                  <p className="text-cyan-300">sudo mount /dev/sda1 /media/storage/EXTERNAL_HDD</p>
                  <p className="text-white/60 mt-3"># ۳. اجرای مستقیم روی پورت 8087:</p>
                  <p className="text-emerald-300">PORT=8087 npm start</p>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2">
                  <h5 className="font-bold text-white">ایجاد سرویس Systemd برای اجرای خودکار در بوت:</h5>
                  <p className="text-white/70 font-mono text-[11px] bg-black/50 p-2.5 rounded-xl border border-white/10">
                    sudo nano /etc/systemd/system/sabava.service
                  </p>
                  <p className="text-[11px] text-white/60">
                    سرویس را با دستورات <code className="text-pink-300">sudo systemctl enable sabava</code> و <code className="text-pink-300">sudo systemctl start sabava</code> فعال کنید.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
