import fs from 'fs';
import path from 'path';

export type LogLevel = 'info' | 'warn' | 'error' | 'success';
export type LogCategory = 'storage' | 'audio' | 'auth' | 'database' | 'system';

export interface LogEntry {
  id: string;
  timestamp: string;
  level: LogLevel;
  category: LogCategory;
  message: string;
  details?: any;
}

const MAX_LOGS_IN_MEMORY = 1000;
const memoryLogs: LogEntry[] = [];

// Ensure logs directory exists
const LOGS_DIR = path.join(process.cwd(), 'logs');
const LOGS_FILE = path.join(LOGS_DIR, 'sabava_system.log');

try {
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
} catch (e) {
  console.warn('[Sabava Logger] Could not create logs directory:', e);
}

export function addLog(level: LogLevel, category: LogCategory, message: string, details?: any): LogEntry {
  const entry: LogEntry = {
    id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    level,
    category,
    message,
    details
  };

  // Add to memory (newest first)
  memoryLogs.unshift(entry);
  if (memoryLogs.length > MAX_LOGS_IN_MEMORY) {
    memoryLogs.pop();
  }

  // Also print to console
  const prefix = `[Sabava ${category.toUpperCase()}] [${level.toUpperCase()}]`;
  if (level === 'error') {
    console.error(prefix, message, details || '');
  } else if (level === 'warn') {
    console.warn(prefix, message, details || '');
  } else {
    console.log(prefix, message, details || '');
  }

  // Append to disk log file safely
  try {
    const logLine = `[${entry.timestamp}] [${entry.level.toUpperCase()}] [${entry.category.toUpperCase()}] ${entry.message} ${entry.details ? JSON.stringify(entry.details) : ''}\n`;
    fs.appendFileSync(LOGS_FILE, logLine, 'utf8');
  } catch (err) {
    // ignore disk write failure if sandboxed
  }

  return entry;
}

export const logInfo = (category: LogCategory, message: string, details?: any) => addLog('info', category, message, details);
export const logWarn = (category: LogCategory, message: string, details?: any) => addLog('warn', category, message, details);
export const logError = (category: LogCategory, message: string, details?: any) => addLog('error', category, message, details);
export const logSuccess = (category: LogCategory, message: string, details?: any) => addLog('success', category, message, details);

export function getLogs(filter?: { level?: string; category?: string; search?: string; limit?: number }): LogEntry[] {
  let result = [...memoryLogs];

  if (filter?.level && filter.level !== 'all') {
    result = result.filter(l => l.level === filter.level);
  }

  if (filter?.category && filter.category !== 'all') {
    result = result.filter(l => l.category === filter.category);
  }

  if (filter?.search && filter.search.trim()) {
    const term = filter.search.trim().toLowerCase();
    result = result.filter(l =>
      l.message.toLowerCase().includes(term) ||
      (l.details && JSON.stringify(l.details).toLowerCase().includes(term))
    );
  }

  const limit = filter?.limit || 200;
  return result.slice(0, limit);
}

export function clearLogs(): void {
  memoryLogs.length = 0;
  try {
    if (fs.existsSync(LOGS_FILE)) {
      fs.writeFileSync(LOGS_FILE, `[${new Date().toISOString()}] [INFO] [SYSTEM] Logs cleared by administrator\n`, 'utf8');
    }
  } catch {}
  logInfo('system', 'تمام لاگ‌های سیستم توسط مدیر پاک‌سازی گردید.');
}

export function exportLogsRaw(): string {
  try {
    if (fs.existsSync(LOGS_FILE)) {
      return fs.readFileSync(LOGS_FILE, 'utf8');
    }
  } catch {}
  return memoryLogs.map(l => `[${l.timestamp}] [${l.level.toUpperCase()}] [${l.category.toUpperCase()}] ${l.message} ${l.details ? JSON.stringify(l.details) : ''}`).join('\n');
}

// Initial boot log
logSuccess('system', 'سرور صباآوا با موفقیت راه‌اندازی شد.', {
  nodeVersion: process.version,
  platform: process.platform,
  pid: process.pid
});
