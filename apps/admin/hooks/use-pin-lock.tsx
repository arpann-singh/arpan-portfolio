import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const PIN_CODE_KEY = 'studio.cms.pin_code';
const PIN_ENABLED_KEY = 'studio.cms.pin_enabled';
const DEFAULT_PIN = '2026';

async function readStorage(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      const ls = (globalThis as unknown as { localStorage?: { getItem: (k: string) => string | null } })
        .localStorage;
      return ls?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch {
    return null;
  }
}

async function writeStorage(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      const ls = (globalThis as unknown as { localStorage?: { setItem: (k: string, v: string) => void } })
        .localStorage;
      ls?.setItem(key, value);
    } catch {
      // ignore
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch {
    // ignore
  }
}

export interface PinLockContextValue {
  ready: boolean;
  locked: boolean;
  pinEnabled: boolean;
  isDefaultPin: boolean;
  verifyPin: (candidate: string) => boolean;
  lockNow: () => void;
  setPinEnabled: (enabled: boolean) => void;
  updatePin: (nextPin: string) => boolean;
}

const PinLockContext = createContext<PinLockContextValue | null>(null);

export function PinLockProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [ready, setReady] = useState(false);
  const [storedPin, setStoredPin] = useState(DEFAULT_PIN);
  const [pinEnabled, setPinEnabledState] = useState(true);
  const [locked, setLocked] = useState(true);

  useEffect(() => {
    let active = true;
    void (async () => {
      const [savedPin, savedEnabled] = await Promise.all([
        readStorage(PIN_CODE_KEY),
        readStorage(PIN_ENABLED_KEY),
      ]);
      if (!active) return;
      if (savedPin && /^\d{4,6}$/.test(savedPin)) {
        setStoredPin(savedPin);
      }
      const enabled = savedEnabled !== 'false';
      setPinEnabledState(enabled);
      setLocked(enabled);
      setReady(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const verifyPin = useCallback(
    (candidate: string) => {
      if (candidate === storedPin) {
        setLocked(false);
        return true;
      }
      return false;
    },
    [storedPin],
  );

  const lockNow = useCallback(() => {
    if (pinEnabled) {
      setLocked(true);
    }
  }, [pinEnabled]);

  const setPinEnabled = useCallback((enabled: boolean) => {
    setPinEnabledState(enabled);
    if (!enabled) {
      setLocked(false);
    }
    void writeStorage(PIN_ENABLED_KEY, enabled ? 'true' : 'false');
  }, []);

  const updatePin = useCallback((nextPin: string) => {
    if (!/^\d{4,6}$/.test(nextPin)) {
      return false;
    }
    setStoredPin(nextPin);
    void writeStorage(PIN_CODE_KEY, nextPin);
    return true;
  }, []);

  return (
    <PinLockContext.Provider
      value={{
        ready,
        locked,
        pinEnabled,
        isDefaultPin: storedPin === DEFAULT_PIN,
        verifyPin,
        lockNow,
        setPinEnabled,
        updatePin,
      }}
    >
      {children}
    </PinLockContext.Provider>
  );
}

export function usePinLock(): PinLockContextValue {
  const ctx = useContext(PinLockContext);
  if (!ctx) {
    throw new Error('usePinLock must be used inside PinLockProvider');
  }
  return ctx;
}
