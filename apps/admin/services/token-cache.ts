import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import type { TokenCache } from '@clerk/expo';

const SECURE_STORE_OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
};

interface WebStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getWebStorage(): WebStorage | null {
  try {
    const g = globalThis as unknown as { localStorage?: WebStorage };
    return g.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * Encrypted Clerk session token cache:
 * - Native Android/iOS: Hardware-backed Android Keystore via expo-secure-store.
 * - Web: Browser localStorage fallback.
 */
export const secureTokenCache: TokenCache = {
  async getToken(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      try {
        const storage = getWebStorage();
        return storage ? storage.getItem(key) : null;
      } catch {
        return null;
      }
    }
    try {
      return await SecureStore.getItemAsync(key, SECURE_STORE_OPTIONS);
    } catch {
      await SecureStore.deleteItemAsync(key, SECURE_STORE_OPTIONS).catch(() => undefined);
      return null;
    }
  },
  async saveToken(key: string, token: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        const storage = getWebStorage();
        if (storage) {
          storage.setItem(key, token);
        }
      } catch {
        // Ignore storage write failure
      }
      return;
    }
    try {
      await SecureStore.setItemAsync(key, token, SECURE_STORE_OPTIONS);
    } catch {
      // Ignore storage write failure on unsupported simulators; Clerk keeps in-memory state.
    }
  },
  async clearToken(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      try {
        const storage = getWebStorage();
        if (storage) {
          storage.removeItem(key);
        }
      } catch {
        // Ignore cleanup failures.
      }
      return;
    }
    try {
      await SecureStore.deleteItemAsync(key, SECURE_STORE_OPTIONS);
    } catch {
      // Ignore cleanup failures.
    }
  },
};
