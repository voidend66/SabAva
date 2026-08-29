import React, { useState, useEffect } from 'react';
import { X, Lock, User as UserIcon, LogIn, UserPlus, Sparkles, Shield, AlertCircle } from 'lucide-react';
import { User } from '../types';
import { setAuthSession } from '../utils/api';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = tab === 'login' 
        ? { username, password } 
        : { username, password, full_name: fullName };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'خطا در احراز هویت');
      }

      setAuthSession(data.token, data.user);
      onSuccess(data.user);
      onClose();
    } catch (err: any) {
      setError(err.message || 'خطا در ارتباط با سرور');
    } finally {
      setLoading(false);
    }
  };

  const handleFillAdminDemo = () => {
    setUsername('admin');
    setPassword('admin123');
    setTab('login');
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-md animate-fade-in box-border" dir="rtl">
      <div className="relative w-full max-w-sm sm:max-w-md bg-gradient-to-b from-slate-900 via-purple-950/90 to-slate-950 rounded-2xl sm:rounded-3xl border border-white/20 p-4 sm:p-7 shadow-2xl text-white box-border">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 left-3 sm:top-4 sm:left-4 p-1.5 sm:p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/80 transition-colors"
        >
          <X className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Header */}
        <div className="text-center mb-4 sm:mb-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-2 sm:mb-3 rounded-2xl bg-gradient-to-tr from-pink-500 to-purple-600 p-0.5 shadow-lg shadow-pink-500/30 flex items-center justify-center">
            <div className="w-full h-full bg-slate-900 rounded-[14px] flex items-center justify-center">
              <Shield className="w-6 h-6 sm:w-8 sm:h-8 text-pink-400" />
            </div>
          </div>
          <h2 className="text-lg sm:text-2xl font-black text-white">
            {tab === 'login' ? 'ورود به صباآوا' : 'ثبت‌نام در صباآوا'}
          </h2>
          <p className="text-[10px] sm:text-xs text-purple-200/80 mt-0.5 sm:mt-1">
            سامانه کتاب صوتی و دنیای قصه‌های کودکانه صباآوا
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-white/10 p-1 rounded-2xl mb-6">
          <button
            type="button"
            onClick={() => { setTab('login'); setError(null); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'login' ? 'bg-pink-500 text-white shadow-md' : 'text-white/70 hover:text-white'
            }`}
          >
            <LogIn className="w-4 h-4" />
            ورود (مدیر یا کاربر)
          </button>
          <button
            type="button"
            onClick={() => { setTab('register'); setError(null); }}
            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              tab === 'register' ? 'bg-pink-500 text-white shadow-md' : 'text-white/70 hover:text-white'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            ثبت‌نام جدید
          </button>
        </div>

        {/* Error Notification */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {tab === 'register' && (
            <div>
              <label className="block text-xs font-bold text-white/90 mb-1">نام و نام خانوادگی</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: سارا محمدی"
                  className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-sm text-white placeholder-white/40 transition-all pr-10"
                />
                <Sparkles className="w-4 h-4 text-white/50 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-white/90 mb-1">نام کاربری</label>
            <div className="relative">
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="مثال: admin"
                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-sm text-white placeholder-white/40 transition-all pr-10"
              />
              <UserIcon className="w-4 h-4 text-white/50 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-white/90 mb-1">رمز عبور</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-2.5 rounded-xl bg-white/10 border border-white/15 focus:border-pink-400 focus:outline-none text-sm text-white placeholder-white/40 transition-all pr-10"
              />
              <Lock className="w-4 h-4 text-white/50 absolute right-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 text-white font-black text-sm shadow-lg shadow-pink-500/25 transition-all transform active:scale-98 disabled:opacity-50"
          >
            {loading ? 'در حال پردازش...' : tab === 'login' ? 'ورود به حساب کاربری' : 'تکمیل ثبت‌نام'}
          </button>
        </form>

        {/* Quick Admin Demo Fill Shortcut */}
        {tab === 'login' && (
          <div className="mt-6 pt-4 border-t border-white/10 text-center">
            <button
              type="button"
              onClick={handleFillAdminDemo}
              className="text-xs text-pink-300 hover:text-pink-200 underline decoration-dotted transition-colors"
            >
              👑 ورود سریع با اطلاعات پیش‌فرض مدیر (admin / admin123)
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
