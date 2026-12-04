import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { schema } from './schema';
import DownloadSet from './DownloadSet';
import Track from './Track';
import Settings from './Settings';
import LicenseState from './LicenseState';
import StorageSnapshot from './StorageSnapshot';
import PlayQueue from './PlayQueue';
import * as FileSystem from 'expo-file-system';

const databaseName = 'spotify_offline_clone.db';

const adapter = new SQLiteAdapter({
  schema,
  dbName: databaseName,
  jsi: true, // Use JSI for better performance
  onSetUpError: (error) => {
    console.error('Database setup error:', error);
  },
});

export const database = new Database({
  adapter,
  modelClasses: [DownloadSet, Track, Settings, LicenseState, StorageSnapshot, PlayQueue],
});

export async function initializeDatabase(): Promise<void> {
  // Ensure database is ready
  try {
    await database.unsafeResetDatabase();
    console.log('Database reset and initialized');
  } catch (error) {
    console.log('Database already exists or error:', error);
  }

  // Initialize default settings
  await initializeDefaultSettings();
}

async function initializeDefaultSettings(): Promise<void> {
  const settingsCollection = database.get<Settings>('settings');
  const existing = await settingsCollection.query().fetch();

  if (existing.length === 0) {
    const deviceId = generateDeviceId();
    const now = Date.now();
    const expiresAt = now + 30 * 24 * 60 * 60 * 1000; // 30 days

    await database.write(async () => {
      // Settings
      await settingsCollection.create((s) => {
        s.key = 'download_quality';
        s.value = 'high';
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'wifi_only';
        s.value = 'true';
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'cache_limit_mb';
        s.value = '';
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'auto_remove_played';
        s.value = 'false';
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'last_license_check';
        s.value = String(now);
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'license_expires_at';
        s.value = String(expiresAt);
        s.updatedAt = now;
      });
      await settingsCollection.create((s) => {
        s.key = 'device_id';
        s.value = deviceId;
        s.updatedAt = now;
      });

      // License State
      const licenseCollection = database.get<LicenseState>('license_state');
      await licenseCollection.create((l) => {
        l.id = 1;
        l.lastVerifiedAt = now;
        l.expiresAt = expiresAt;
        l.deviceId = deviceId;
        l.status = 'valid';
        l.updatedAt = now;
      });
    });

    console.log('Default settings and license initialized');
  }
}

function generateDeviceId(): string {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

export async function resetDatabase(): Promise<void> {
  await database.unsafeResetDatabase();
  await initializeDatabase();
}