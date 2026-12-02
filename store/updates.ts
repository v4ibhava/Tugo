import * as Updates from 'expo-updates';
import { create } from 'zustand';
import { notifyUpdateAvailable } from '../utils/notifications';

export type AvailableUpdateInfo = {
  id: string;
  version: string;
  createdAt: string | null;
  message: string;
  logs: string[];
};

type UpdateState = {
  checking: boolean;
  downloading: boolean;
  availableUpdate: AvailableUpdateInfo | null;
  dismissedForSession: boolean;
  lastCheckedAt: string | null;
  error: string | null;
  checkForUpdate: (options?: { notify?: boolean; forceShow?: boolean }) => Promise<boolean>;
  downloadAndRestart: () => Promise<void>;
  dismissUpdate: () => void;
};

export const useUpdateStore = create<UpdateState>((set, get) => ({
  checking: false,
  downloading: false,
  availableUpdate: null,
  dismissedForSession: false,
  lastCheckedAt: null,
  error: null,

  checkForUpdate: async (options) => {
    if (!Updates.isEnabled) {
      set({ error: null, lastCheckedAt: new Date().toLocaleTimeString() });
      return false;
    }

    set({ checking: true, error: null });
    try {
      const result = await Updates.checkForUpdateAsync();
      const nowLabel = new Date().toLocaleTimeString();

      if (!result.isAvailable) {
        set({
          checking: false,
          availableUpdate: null,
          lastCheckedAt: nowLabel,
        });
        return false;
      }

      const manifest = result.manifest as
        | {
            id?: string;
            createdAt?: string;
            runtimeVersion?: string;
            metadata?: Record<string, unknown>;
            extra?: { expoClient?: { version?: string } };
          }
        | undefined;
      const metaMessage =
        typeof manifest?.metadata?.message === 'string'
          ? manifest.metadata.message
          : null;
      const version =
        manifest?.extra?.expoClient?.version ??
        manifest?.runtimeVersion ??
        Updates.runtimeVersion ??
        '1.0.0';

      const info: AvailableUpdateInfo = {
        id: manifest?.id ? manifest.id.slice(0, 8) : 'latest',
        version,
        createdAt: manifest?.createdAt
          ? new Date(manifest.createdAt).toLocaleString()
          : null,
        message:
          metaMessage ||
          'Includes the latest improvements, fixes, and UI updates.',
        logs: metaMessage
          ? [metaMessage]
          : [
              'Improved UI polish and stability',
              'Updated daily check-in & streak tracking',
            ],
      };

      const prevId = get().availableUpdate?.id;
      set({
        checking: false,
        availableUpdate: info,
        dismissedForSession: options?.forceShow ? false : get().dismissedForSession,
        lastCheckedAt: nowLabel,
      });

      if (options?.notify && prevId !== info.id) {
        await notifyUpdateAvailable(info.message);
      }

      return true;
    } catch (err) {
      set({
        checking: false,
        error: err instanceof Error ? err.message : 'Failed to check for updates.',
      });
      return false;
    }
  },

  downloadAndRestart: async () => {
    if (!Updates.isEnabled) return;
    set({ downloading: true, error: null });
    try {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
    } catch (err) {
      set({
        downloading: false,
        error: err instanceof Error ? err.message : 'Failed to download update.',
      });
    }
  },

  dismissUpdate: () => set({ dismissedForSession: true }),
}));
