export interface Audiobook {
  id: string;
  title: string;
  narrator: string;
  author?: string;
  description: string;
  category: string;
  ageGroup: string;
  duration: string;
  durationSeconds: number;
  audioUrl?: string;
  coverUrl?: string;
  coverGradient?: string;
  coverIcon?: string;
  bgPastel?: string;
  rating: number;
  likes: number;
  isPopular?: boolean;
  isFeatured?: boolean;
  isLullaby?: boolean;
  isNew?: boolean;
  previewNote?: string;
  sampleAudioFreq?: number;
  createdAt?: string;
}

export interface User {
  id: string;
  username: string;
  full_name: string;
  role: 'admin' | 'user';
  avatar?: string;
}

export interface StoragePaths {
  root: string;
  audio: string;
  images: string;
  port: string;
}

export interface SystemLog {
  id: string;
  timestamp: string;
  level: 'info' | 'warn' | 'error' | 'success';
  category: 'storage' | 'audio' | 'auth' | 'database' | 'system';
  message: string;
  details?: any;
}

export interface StorageHealthReport {
  timestamp: string;
  healthy: boolean;
  isWritable: boolean;
  isReadable: boolean;
  integrityMatch: boolean;
  writeLatencyMs: number;
  readLatencyMs: number;
  autoCreatedFolders: string[];
  activePaths: StoragePaths;
  isExternalDrive: boolean;
  freeDiskEstimatedMb?: number;
  totalDiskEstimatedMb?: number;
  checks: {
    name: string;
    passed: boolean;
    message: string;
  }[];
}

export interface StorageStats {
  paths: StoragePaths;
  audioStats: {
    bytes: number;
    mb: string;
    count: number;
  };
  imagesStats: {
    bytes: number;
    mb: string;
    count: number;
  };
  totalStats: {
    bytes: number;
    mb: string;
    count: number;
  };
  databaseSize: {
    bytes: number;
    kb: string;
    mb: string;
  };
  platform: string;
  nodeVersion: string;
  uptimeSeconds: number;
  memoryUsage: {
    rss: number;
    heapTotal: number;
    heapUsed: number;
  };
}

export interface Category {
  id: string;
  title: string;
  icon: string;
  badge: string;
  color: string;
  textColor: string;
  bgLight: string;
}

export interface PlaybackState {
  currentBook: Audiobook | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  sleepTimerMinutes: number | null;
  sleepTimerRemaining: number | null; // in seconds
  ambientSound: 'none' | 'rain' | 'stars' | 'wind';
}
