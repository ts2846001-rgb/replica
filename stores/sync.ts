'use client';

import { createContext, useContext, useEffect, ReactNode } from 'react';
import * as TaskManager from 'expo-task-manager';
import * as BackgroundFetch from 'expo-background-fetch';
import * as Notifications from 'expo-notifications';
import { useSettingsStore } from './settingsStore';
import { useLibraryStore } from './libraryStore';

// Background task names
export const LICENSE_RENEWAL_TASK = 'license-renewal';
export const STORAGE_CLEANUP_TASK = 'storage-cleanup';
export const STORAGE_SNAPSHOT_TASK = 'storage-snapshot';

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowBanner: true,
  }),
});

interface SyncContextValue {
  registerTasks: () => Promise<void>;
  unregisterTasks: () => Promise<void>;
}

const SyncContext = createContext<SyncContextValue | null>(null);

export function SyncProvider({ children }: { children: ReactNode }) {
  const { checkLicense, renewLicense, calculateStorage, removeAllDownloads } = useSettingsStore();
  const { startDownload } = useLibraryStore();

  const registerTasks = async () => {
    // License renewal check (runs periodically)
    await BackgroundFetch.registerTaskAsync(LICENSE_RENEWAL_TASK, {
      minimumInterval: 15 * 60, // 15 minutes (minimum allowed)
      stopOnTerminate: false,
      startOnBoot: true,
    });

    // Storage cleanup (daily)
    await BackgroundFetch.registerTaskAsync(STORAGE_CLEANUP_TASK, {
      minimumInterval: 60 * 60 * 24, // 24 hours
      stopOnTerminate: false,
      startOnBoot: true,
    });

    // Storage snapshot (daily)
    await BackgroundFetch.registerTaskAsync(STORAGE_SNAPSHOT_TASK, {
      minimumInterval: 60 * 60 * 24,
      stopOnTerminate: false,
      startOnBoot: true,
    });

    // Define task handlers
    TaskManager.defineTask(LICENSE_RENEWAL_TASK, async () => {
      try {
        const { valid, daysLeft } = await checkLicense();

        if (!valid) {
          // License expired - notify user
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'Offline License Expired',
              body: 'Connect to internet to renew your offline license and continue listening.',
              data: { type: 'license_expired' },
            },
            trigger: null,
          });
        } else if (daysLeft <= 5 && daysLeft > 0) {
          // License expiring soon
          await Notifications.scheduleNotificationAsync({
            content: {
              title: 'License Expiring Soon',
              body: `Your offline license expires in ${daysLeft} day${daysLeft !== 1 ? 's' : ''}. Go online to renew.`,
              data: { type: 'license_expiring', daysLeft },
            },
            trigger: null,
          });
        }

        return BackgroundFetch.BackgroundFetchResult.NewData;
      } catch (error) {
        console.error('License renewal task failed:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
      }
    });

    TaskManager.defineTask(STORAGE_CLEANUP_TASK, async () => {
      try {
        // Auto-remove played podcasts if enabled
        const { autoRemovePlayed } = useSettingsStore.getState();
        if (autoRemovePlayed) {
          // TODO: Implement podcast auto-removal
        }
        return BackgroundFetch.BackgroundFetchResult.NewData;
      } catch (error) {
        console.error('Storage cleanup task failed:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
      }
    });

    TaskManager.defineTask(STORAGE_SNAPSHOT_TASK, async () => {
      try {
        await calculateStorage();
        return BackgroundFetch.BackgroundFetchResult.NewData;
      } catch (error) {
        console.error('Storage snapshot task failed:', error);
        return BackgroundFetch.BackgroundFetchResult.Failed;
      }
    });

    console.log('Background tasks registered');
  };

  const unregisterTasks = async () => {
    await BackgroundFetch.unregisterTaskAsync(LICENSE_RENEWAL_TASK);
    await BackgroundFetch.unregisterTaskAsync(STORAGE_CLEANUP_TASK);
    await BackgroundFetch.unregisterTaskAsync(STORAGE_SNAPSHOT_TASK);
    console.log('Background tasks unregistered');
  };

  // Register tasks on mount
  useEffect(() => {
    registerTasks();

    return () => {
      unregisterTasks();
    };
  }, []);

  // Handle notification responses
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener((response) => {
      const data = response.notification.request.content.data;
      if (data?.type === 'license_expired' || data?.type === 'license_expiring') {
        // Navigate to settings or trigger license renewal
        renewLicense();
      }
    });

    return () => subscription.remove();
  }, [renewLicense]);

  return (
    <SyncContext.Provider value={{ registerTasks, unregisterTasks }}>
      {children}
    </SyncContext.Provider>
  );
}

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) {
    throw new Error('useSync must be used within a SyncProvider');
  }
  return context;
}

// Helper to trigger license check manually (e.g., on app foreground)
export async function triggerLicenseCheck(): Promise<void> {
  const { checkLicense } = useSettingsStore.getState();
  await checkLicense();
}

// Helper to schedule a one-time notification
export async function scheduleNotification(
  title: string,
  body: string,
  trigger?: Notifications.NotificationTriggerInput,
  data?: Record<string, any>
): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    content: { title, body, data },
    trigger: trigger || null,
  });
}