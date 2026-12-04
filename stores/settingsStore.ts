import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { database, Settings, LicenseState, StorageSnapshot, initializeDatabase, type SettingsKey, DEFAULT_SETTINGS, type DownloadQuality } from '@/models';
import * as FileSystem from 'expo-file-system';
import { useLibraryStore } from './libraryStore';

interface SettingsState {
  // Settings
  downloadQuality: DownloadQuality;
  wifiOnly: boolean;
  cacheLimitMb: number | null;
  autoRemovePlayed: boolean;

  // License
  licenseStatus: 'valid' | 'expiring' | 'expired';
  licenseExpiresAt: number;
  daysRemaining: number;

  // Storage
  storageBreakdown: {
    downloadsBytes: number;
    cacheBytes: number;
    otherBytes: number;
    freeBytes: number;
    bySet: Array<{ id: string; name: string; type: string; sizeBytes: number }>;
  } | null;

  // Loading states
  isLoading: boolean;
  isCalculatingStorage: boolean;

  // Actions
  loadSettings: () => Promise<void>;
  updateSetting: <K extends SettingsKey>(key: K, value: string) => Promise<void>;
  setDownloadQuality: (quality: DownloadQuality) => Promise<void>;
  setWifiOnly: (enabled: boolean) => Promise<void>;
  setCacheLimit: (mb: number | null) => Promise<void>;
  setAutoRemovePlayed: (enabled: boolean) => Promise<void>;

  // License actions
  loadLicense: () => Promise<void>;
  checkLicense: () => Promise<{ valid: boolean; expiresAt: number; daysLeft: number }>;
  renewLicense: () => Promise<void>;

  // Storage actions
  calculateStorage: () => Promise<void>;
  formatBytes: (bytes: number) => string;

  // Reset
  removeAllDownloads: () => Promise<void>;
  resetAll: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  // Initial state
  downloadQuality: 'high',
  wifiOnly: true,
  cacheLimitMb: null,
  autoRemovePlayed: false,
  licenseStatus: 'valid',
  licenseExpiresAt: 0,
  daysRemaining: 30,
  storageBreakdown: null,
  isLoading: true,
  isCalculatingStorage: false,

  // Load all settings
  loadSettings: async () => {
    set({ isLoading: true });
    try {
      await initializeDatabase();

      const settingsCollection = database.get<Settings>('settings');
      const settings = await settingsCollection.query().fetch();

      const settingsMap = new Map(settings.map((s) => [s.key, s.typedValue]));

      set({
        downloadQuality: (settingsMap.get('download_quality') as DownloadQuality) || 'high',
        wifiOnly: settingsMap.get('wifi_only') as boolean ?? true,
        cacheLimitMb: settingsMap.get('cache_limit_mb') as number | null,
        autoRemovePlayed: settingsMap.get('auto_remove_played') as boolean ?? false,
        isLoading: false,
      });

      // Load license
      await get().loadLicense();

      // Calculate storage
      await get().calculateStorage();
    } catch (error) {
      console.error('Failed to load settings:', error);
      set({ isLoading: false });
    }
  },

  // Update a single setting
  updateSetting: async (key, value) => {
    const now = Date.now();
    await database.write(async () => {
      const collection = database.get<Settings>('settings');
      const existing = await collection.query().fetch();
      const record = existing.find((s) => s.key === key);

      if (record) {
        await record.update((r) => {
          r.value = value;
          r.updatedAt = now;
        });
      } else {
        await collection.create((r) => {
          r.key = key;
          r.value = value;
          r.updatedAt = now;
        });
      }
    });

    // Update local state
    const typedValue = key === 'wifi_only' || key === 'auto_remove_played'
      ? value === 'true'
      : key === 'cache_limit_mb'
        ? value ? parseInt(value, 10) : null
        : value;

    set((state) => ({
      ...state,
      [key.replace(/_/g, '')]: typedValue,
    }));
  },

  setDownloadQuality: async (quality) => {
    await get().updateSetting('download_quality', quality);
    set({ downloadQuality: quality });
  },

  setWifiOnly: async (enabled) => {
    await get().updateSetting('wifi_only', String(enabled));
    set({ wifiOnly: enabled });
  },

  setCacheLimit: async (mb) => {
    await get().updateSetting('cache_limit_mb', mb ? String(mb) : '');
    set({ cacheLimitMb: mb });
  },

  setAutoRemovePlayed: async (enabled) => {
    await get().updateSetting('auto_remove_played', String(enabled));
    set({ autoRemovePlayed: enabled });
  },

  // License
  loadLicense: async () => {
    try {
      const licenseCollection = database.get<LicenseState>('license_state');
      const license = await licenseCollection.find(1);

      set({
        licenseStatus: license.status,
        licenseExpiresAt: license.expiresAt,
        daysRemaining: license.daysRemaining,
      });
    } catch (error) {
      console.error('Failed to load license:', error);
    }
  },

  checkLicense: async () => {
    const licenseCollection = database.get<LicenseState>('license_state');
    const license = await licenseCollection.find(1);

    const now = Date.now();
    const isExpired = now >= license.expiresAt;
    const isExpiring = now >= license.expiresAt - 5 * 24 * 60 * 60 * 1000 && !isExpired;

    let newStatus: 'valid' | 'expiring' | 'expired' = 'valid';
    if (isExpired) newStatus = 'expired';
    else if (isExpiring) newStatus = 'expiring';

    if (newStatus !== license.status) {
      await database.write(async () => {
        await license.update((l) => {
          l.status = newStatus;
          l.updatedAt = now;
        });
      });
    }

    set({
      licenseStatus: newStatus,
      daysRemaining: license.daysRemaining,
    });

    return {
      valid: newStatus !== 'expired',
      expiresAt: license.expiresAt,
      daysLeft: license.daysRemaining,
    };
  },

  renewLicense: async () => {
    const now = Date.now();
    const newExpiresAt = now + 30 * 24 * 60 * 60 * 1000;

    await database.write(async () => {
      const licenseCollection = database.get<LicenseState>('license_state');
      const license = await licenseCollection.find(1);
      await license.update((l) => {
        l.lastVerifiedAt = now;
        l.expiresAt = newExpiresAt;
        l.status = 'valid';
        l.updatedAt = now;
      });

      const settingsCollection = database.get<Settings>('settings');
      const lastCheck = await settingsCollection.query().fetch();
      const lastCheckRecord = lastCheck.find((s) => s.key === 'last_license_check');
      const expiresRecord = lastCheck.find((s) => s.key === 'license_expires_at');

      if (lastCheckRecord) {
        await lastCheckRecord.update((r) => {
          r.value = String(now);
          r.updatedAt = now;
        });
      }
      if (expiresRecord) {
        await expiresRecord.update((r) => {
          r.value = String(newExpiresAt);
          r.updatedAt = now;
        });
      }
    });

    set({
      licenseStatus: 'valid',
      licenseExpiresAt: newExpiresAt,
      daysRemaining: 30,
    });
  },

  // Storage
  calculateStorage: async () => {
    set({ isCalculatingStorage: true });
    try {
      const { tracks } = useLibraryStore.getState();

      let downloadsBytes = 0;
      const bySet: Array<{ id: string; name: string; type: string; sizeBytes: number }> = [];

      // Calculate downloads size
      for (const [setId, setTracks] of tracks.entries()) {
        let setSize = 0;
        const set = useLibraryStore.getState().downloadSets.find((s) => s.id === setId);
        if (!set) continue;

        for (const track of setTracks) {
          if (track.filePath && track.status === 'downloaded') {
            try {
              const info = await FileSystem.getInfoAsync(track.filePath);
              if (info.exists && 'size' in info) {
                setSize += info.size;
              }
            } catch (e) {
              // File might not exist
            }
          }
        }

        if (setSize > 0) {
          downloadsBytes += setSize;
          bySet.push({
            id: setId,
            name: set.name,
            type: set.type,
            sizeBytes: setSize,
          });
        }
      }

      // Get free space
      const freeSpace = await FileSystem.getFreeDiskStorageAsync();
      const totalSpace = await FileSystem.getTotalDiskCapacityAsync?.() || freeSpace * 2;

      const cacheBytes = 0; // TODO: implement cache calculation
      const otherBytes = Math.max(0, totalSpace - freeSpace - downloadsBytes - cacheBytes);

      const breakdown = {
        downloadsBytes,
        cacheBytes,
        otherBytes,
        freeBytes: freeSpace,
        bySet: bySet.sort((a, b) => b.sizeBytes - a.sizeBytes),
      };

      set({ storageBreakdown: breakdown, isCalculatingStorage: false });

      // Save snapshot
      await database.write(async () => {
        const snapshotCollection = database.get<StorageSnapshot>('storage_snapshots');
        await snapshotCollection.create((s) => {
          s.timestamp = Date.now();
          s.downloadsBytes = downloadsBytes;
          s.cacheBytes = cacheBytes;
          s.otherBytes = otherBytes;
          s.freeBytes = freeSpace;
        });
      });
    } catch (error) {
      console.error('Failed to calculate storage:', error);
      set({ isCalculatingStorage: false });
    }
  },

  formatBytes: (bytes) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  },

  // Remove all downloads
  removeAllDownloads: async () => {
    const { tracks } = useLibraryStore.getState();

    await database.write(async () => {
      const trackCollection = database.get<Track>('tracks');
      const setCollection = database.get<Settings>('download_sets');
      const settingsCollection = database.get<Settings>('settings');

      // Delete all track files
      for (const [, setTracks] of tracks.entries()) {
        for (const track of setTracks) {
          if (track.filePath) {
            try {
              await FileSystem.deleteAsync(track.filePath, { idempotent: true });
            } catch (e) {
              console.warn('Failed to delete file:', track.filePath, e);
            }
          }
          const trackRecord = await trackCollection.find(track.id);
          await trackRecord.update((t) => {
            t.status = 'pending';
            t.filePath = undefined;
            t.updatedAt = Date.now();
          });
        }
      }

      // Reset all download sets
      const sets = useLibraryStore.getState().downloadSets;
      for (const set of sets) {
        const setRecord = await setCollection.find(set.id);
        await setRecord.update((s) => {
          s.downloadedCount = 0;
          s.totalSizeBytes = 0;
          s.status = 'idle';
          s.updatedAt = Date.now();
        });
      }
    });

    // Recalculate storage
    await get().calculateStorage();
    useLibraryStore.getState().loadLibrary();
  },

  // Reset everything
  resetAll: async () => {
    await database.unsafeResetDatabase();
    await initializeDatabase();
    set({
      downloadQuality: 'high',
      wifiOnly: true,
      cacheLimitMb: null,
      autoRemovePlayed: false,
      licenseStatus: 'valid',
      licenseExpiresAt: Date.now() + 30 * 24 * 60 * 60 * 1000,
      daysRemaining: 30,
      storageBreakdown: null,
    });
    useLibraryStore.getState().loadLibrary();
  },
}));

// Selectors
export const useSettings = () =>
  useSettingsStore(
    useShallow((state) => ({
      downloadQuality: state.downloadQuality,
      wifiOnly: state.wifiOnly,
      cacheLimitMb: state.cacheLimitMb,
      autoRemovePlayed: state.autoRemovePlayed,
      licenseStatus: state.licenseStatus,
      licenseExpiresAt: state.licenseExpiresAt,
      daysRemaining: state.daysRemaining,
      storageBreakdown: state.storageBreakdown,
      isLoading: state.isLoading,
      isCalculatingStorage: state.isCalculatingStorage,
    }))
  );

export const useSettingsActions = () =>
  useSettingsStore(
    useShallow((state) => ({
      loadSettings: state.loadSettings,
      setDownloadQuality: state.setDownloadQuality,
      setWifiOnly: state.setWifiOnly,
      setCacheLimit: state.setCacheLimit,
      setAutoRemovePlayed: state.setAutoRemovePlayed,
      checkLicense: state.checkLicense,
      renewLicense: state.renewLicense,
      calculateStorage: state.calculateStorage,
      formatBytes: state.formatBytes,
      removeAllDownloads: state.removeAllDownloads,
      resetAll: state.resetAll,
    }))
  );