import { Audiobook, User, StorageStats, StoragePaths, SystemLog, StorageHealthReport } from '../types';

const TOKEN_KEY = 'sabava_auth_token';
const USER_KEY = 'sabava_auth_user';

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): User | null {
  const data = localStorage.getItem(USER_KEY);
  if (!data) return null;
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

export function setAuthSession(token: string, user: User) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

function getAuthHeaders(): HeadersInit {
  const token = getStoredToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// Fetch all audiobooks from SQLite backend
export async function fetchAudiobooks(params?: { category?: string; is_lullaby?: boolean; search?: string }): Promise<Audiobook[]> {
  try {
    const url = new URL('/api/audiobooks', window.location.origin);
    if (params?.category && params.category !== 'all') {
      url.searchParams.append('category', params.category);
    }
    if (params?.is_lullaby) {
      url.searchParams.append('is_lullaby', '1');
    }
    if (params?.search) {
      url.searchParams.append('search', params.search);
    }

    const res = await fetch(url.toString());
    if (!res.ok) throw new Error('Failed to fetch audiobooks');
    const data = await res.json();
    return data.audiobooks || [];
  } catch (err) {
    console.error('API fetch error:', err);
    return [];
  }
}

// Like an audiobook
export async function likeAudiobook(id: string): Promise<number | null> {
  try {
    const res = await fetch(`/api/audiobooks/${id}/like`, {
      method: 'POST',
      headers: { ...getAuthHeaders() }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.likes;
  } catch {
    return null;
  }
}

// Admin APIs
export async function fetchAdminStats(): Promise<{ storage: StorageStats; database: any } | null> {
  try {
    const res = await fetch('/api/admin/stats', {
      headers: { ...getAuthHeaders() }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch (err) {
    console.error('Fetch stats error:', err);
    return null;
  }
}

export async function fetchStorageConfig(): Promise<StoragePaths | null> {
  try {
    const res = await fetch('/api/admin/storage-config', {
      headers: { ...getAuthHeaders() }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.paths;
  } catch {
    return null;
  }
}

export async function saveStorageConfig(paths: Partial<StoragePaths>): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/storage-config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify(paths)
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createAudiobookForm(formData: FormData): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin/audiobooks', {
      method: 'POST',
      headers: {
        ...getAuthHeaders()
      },
      body: formData
    });
    const data = await res.json();
    if (!res.ok) {
      return { success: false, error: data.error || 'خطا در ثبت قصه' };
    }
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err.message || 'خطا در برقراری ارتباط با سرور' };
  }
}

export async function deleteAudiobook(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/audiobooks/${id}`, {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders()
      }
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchUsersList(): Promise<User[]> {
  try {
    const res = await fetch('/api/admin/users', {
      headers: { ...getAuthHeaders() }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.users || [];
  } catch {
    return [];
  }
}

export async function changeUserRole(userId: string, role: 'admin' | 'user'): Promise<boolean> {
  try {
    const res = await fetch(`/api/admin/users/${userId}/role`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify({ role })
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Storage Health Check
export async function runStorageHealthCheck(): Promise<StorageHealthReport | null> {
  try {
    const res = await fetch('/api/admin/storage/health-check', {
      method: 'POST',
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.report || null;
  } catch (err) {
    console.error('Storage health check error:', err);
    return null;
  }
}

export async function fetchStorageHealthReport(): Promise<StorageHealthReport | null> {
  try {
    const res = await fetch('/api/admin/storage/health-check', {
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.report || null;
  } catch {
    return null;
  }
}

// System Logs
export async function fetchSystemLogs(params?: {
  level?: string;
  category?: string;
  search?: string;
  limit?: number;
}): Promise<SystemLog[]> {
  try {
    const url = new URL('/api/admin/logs', window.location.origin);
    if (params?.level && params.level !== 'all') {
      url.searchParams.append('level', params.level);
    }
    if (params?.category && params.category !== 'all') {
      url.searchParams.append('category', params.category);
    }
    if (params?.search) {
      url.searchParams.append('search', params.search);
    }
    if (params?.limit) {
      url.searchParams.append('limit', params.limit.toString());
    }

    const res = await fetch(url.toString(), {
      headers: {
        ...getAuthHeaders()
      }
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data.logs || [];
  } catch (err) {
    console.error('Fetch logs error:', err);
    return [];
  }
}

export async function clearSystemLogs(): Promise<boolean> {
  try {
    const res = await fetch('/api/admin/logs', {
      method: 'DELETE',
      headers: {
        ...getAuthHeaders()
      }
    });
    return res.ok;
  } catch {
    return false;
  }
}

