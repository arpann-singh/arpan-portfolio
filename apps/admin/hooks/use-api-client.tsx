import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { useQueryClient } from '@tanstack/react-query';
import { buildAdminApiClient } from '@/services/api';
import { createMockAdminApiClient } from '@/services/mock-api';
import {
  PortfolioApiError,
  type AdminApiClient,
  type AdminPublicEnv,
} from '@/services/contracts';
import { useFirebaseAuth } from './use-firebase-auth';

const CUSTOM_API_URL_KEY = 'studio.cms.custom_api_url';
export const DEFAULT_LAN_API_URL = 'http://192.168.1.8:5001/portfolio-arpan/us-central1/api';

export type BackendConnectionStatus = 'checking' | 'connected' | 'fallback';

export interface BackendProbeResult {
  url: string;
  ok: boolean;
  status: number | null;
  latencyMs: number;
  service?: string | undefined;
  timestamp?: string | undefined;
  error?: string | undefined;
}

export interface AdminRuntimeContextValue {
  api: AdminApiClient;
  env: AdminPublicEnv;
  connectionStatus: BackendConnectionStatus;
  activeApiUrl: string;
  customApiUrl: string | null;
  lastLatencyMs: number | null;
  lastCheckedAt: string | null;
  lastError: string | null;
  candidateUrls: readonly string[];
  setCustomApiUrl: (url: string | null) => Promise<void>;
  recheckConnection: () => Promise<BackendProbeResult>;
}

const AdminRuntimeContext = createContext<AdminRuntimeContextValue | null>(null);

export async function probeBackendEndpoint(
  baseUrl: string,
  timeoutMs = 2500,
): Promise<BackendProbeResult> {
  const cleanUrl = baseUrl.replace(/\/+$/, '');
  const healthUrl = `${cleanUrl}/health`;
  const startedAt = Date.now();
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetch(healthUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller?.signal,
    });
    const latencyMs = Math.max(1, Date.now() - startedAt);
    if (!response.ok) {
      return {
        url: cleanUrl,
        ok: false,
        status: response.status,
        latencyMs,
        error: `HTTP ${response.status}`,
      };
    }
    const json = (await response.json()) as {
      ok?: boolean;
      status?: string;
      service?: string;
      timestamp?: string;
      data?: {
        status?: string;
        service?: string;
      };
    };
    const isHealthy = Boolean(
      json.ok === true || json.status === 'ok' || json.data?.status === 'ok',
    );
    return {
      url: cleanUrl,
      ok: isHealthy,
      status: response.status,
      latencyMs,
      service: json.service ?? json.data?.service ?? '@studio/functions',
      timestamp: json.timestamp,
    };
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - startedAt);
    const message = err instanceof Error ? err.message : 'Network request failed';
    return {
      url: cleanUrl,
      ok: false,
      status: null,
      latencyMs,
      error: message,
    };
  } finally {
    if (timer) {
      clearTimeout(timer);
    }
  }
}

export function AdminRuntimeProvider({
  env,
  children,
}: {
  env: AdminPublicEnv;
  children: React.ReactNode;
}): React.JSX.Element {
  const { getIdToken, isDemoBypass } = useFirebaseAuth();
  const queryClient = useQueryClient();

  const sameOriginBridgeUrl = useMemo(() => {
    const win = (globalThis as { window?: { location?: { origin?: string } } }).window;
    if (Platform.OS === 'web' && win?.location?.origin) {
      return `${win.location.origin}/api/studio-bridge`;
    }
    return null;
  }, []);

  const [customApiUrl, setCustomApiUrlState] = useState<string | null>(null);
  const initialPrimaryUrl = useMemo(() => {
    if (sameOriginBridgeUrl) {
      return sameOriginBridgeUrl;
    }
    const raw = env.EXPO_PUBLIC_API_BASE_URL.replace(/\/+$/, '');
    if (raw.includes('localhost') || raw.includes('127.0.0.1')) {
      return DEFAULT_LAN_API_URL;
    }
    return raw;
  }, [env.EXPO_PUBLIC_API_BASE_URL, sameOriginBridgeUrl]);
  const [activeApiUrl, setActiveApiUrl] = useState<string>(initialPrimaryUrl);
  const [connectionStatus, setConnectionStatus] = useState<BackendConnectionStatus>('checking');
  const [lastLatencyMs, setLastLatencyMs] = useState<number | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [lastError, setLastError] = useState<string | null>(null);

  const activeApiUrlRef = useRef(activeApiUrl);
  activeApiUrlRef.current = activeApiUrl;

  const candidateUrls = useMemo(() => {
    const list: string[] = [];
    const addUnique = (raw: string | null | undefined) => {
      const trimmed = raw?.trim().replace(/\/+$/, '');
      if (trimmed && !list.includes(trimmed)) {
        list.push(trimmed);
      }
    };
    addUnique(customApiUrl);
    addUnique(sameOriginBridgeUrl);
    addUnique(DEFAULT_LAN_API_URL);
    addUnique('http://localhost:5001/portfolio-arpan/us-central1/api');
    addUnique(env.EXPO_PUBLIC_API_BASE_URL);
    return list;
  }, [customApiUrl, env.EXPO_PUBLIC_API_BASE_URL, sameOriginBridgeUrl]);

  const resolveToken = useCallback(async (): Promise<string | null> => {
    const token = await getIdToken();
    if (token) return token;
    if (isDemoBypass || env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true') {
      return 'demo-admin-token';
    }
    return null;
  }, [env.EXPO_PUBLIC_DEV_DEMO_MODE, getIdToken, isDemoBypass]);

  const recheckConnection = useCallback(async (): Promise<BackendProbeResult> => {
    setConnectionStatus((prev) => (prev === 'connected' ? 'connected' : 'checking'));
    let lastProbe: BackendProbeResult = {
      url: activeApiUrlRef.current,
      ok: false,
      status: null,
      latencyMs: 0,
      error: 'No candidate URLs configured',
    };

    for (const candidate of candidateUrls) {
      const probe = await probeBackendEndpoint(candidate);
      lastProbe = probe;
      if (probe.ok) {
        const changedUrl = activeApiUrlRef.current !== probe.url;
        activeApiUrlRef.current = probe.url;
        setActiveApiUrl(probe.url);
        setConnectionStatus('connected');
        setLastLatencyMs(probe.latencyMs);
        setLastCheckedAt(new Date().toISOString());
        setLastError(null);
        if (changedUrl) {
          void queryClient.invalidateQueries();
        }
        return probe;
      }
    }

    setConnectionStatus('fallback');
    setLastLatencyMs(lastProbe.latencyMs);
    setLastCheckedAt(new Date().toISOString());
    setLastError(lastProbe.error ?? 'Backend unreachable');
    return lastProbe;
  }, [candidateUrls, queryClient]);

  useEffect(() => {
    let mounted = true;
    SecureStore.getItemAsync(CUSTOM_API_URL_KEY)
      .then((saved) => {
        if (!mounted) return;
        if (saved && saved.trim().length > 0) {
          const clean = saved.trim().replace(/\/+$/, '');
          if (clean.includes('localhost') || clean.includes('127.0.0.1')) {
            void SecureStore.deleteItemAsync(CUSTOM_API_URL_KEY).catch(() => {});
            activeApiUrlRef.current = DEFAULT_LAN_API_URL;
            setActiveApiUrl(DEFAULT_LAN_API_URL);
          } else {
            setCustomApiUrlState(clean);
            activeApiUrlRef.current = clean;
            setActiveApiUrl(clean);
          }
        }
      })
      .catch(() => {
        // ignore storage errors
      })
      .finally(() => {
        if (mounted) {
          void recheckConnection();
        }
      });
    return () => {
      mounted = false;
    };
  }, [recheckConnection]);

  const setCustomApiUrl = useCallback(
    async (nextUrl: string | null) => {
      const clean = nextUrl?.trim().replace(/\/+$/, '') || null;
      try {
        if (clean) {
          await SecureStore.setItemAsync(CUSTOM_API_URL_KEY, clean);
        } else {
          await SecureStore.deleteItemAsync(CUSTOM_API_URL_KEY);
        }
      } catch {
        // ignore storage errors
      }
      setCustomApiUrlState(clean);
      const target = clean ?? env.EXPO_PUBLIC_API_BASE_URL.replace(/\/+$/, '');
      activeApiUrlRef.current = target;
      setActiveApiUrl(target);
      const probe = await probeBackendEndpoint(target);
      if (probe.ok) {
        setConnectionStatus('connected');
        setLastLatencyMs(probe.latencyMs);
        setLastCheckedAt(new Date().toISOString());
        setLastError(null);
        void queryClient.invalidateQueries();
      } else {
        await recheckConnection();
      }
    },
    [env.EXPO_PUBLIC_API_BASE_URL, queryClient, recheckConnection],
  );

  const mockApi = useMemo(() => createMockAdminApiClient(), []);

  const api = useMemo<AdminApiClient>(() => {
    const allowFallback = env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true';

    const exec = async <T,>(run: (client: AdminApiClient) => Promise<T>): Promise<T> => {
      const startedAt = Date.now();
      const primaryClient = buildAdminApiClient(activeApiUrlRef.current, resolveToken);

      try {
        const result = await run(primaryClient);
        setConnectionStatus('connected');
        setLastLatencyMs(Math.max(1, Date.now() - startedAt));
        setLastCheckedAt(new Date().toISOString());
        setLastError(null);
        return result;
      } catch (err) {
        if (err instanceof PortfolioApiError) {
          setConnectionStatus('connected');
          setLastCheckedAt(new Date().toISOString());
          throw err;
        }

        for (const candidate of candidateUrls) {
          if (candidate === activeApiUrlRef.current) continue;
          const probe = await probeBackendEndpoint(candidate, 1800);
          if (probe.ok) {
            activeApiUrlRef.current = candidate;
            setActiveApiUrl(candidate);
            const backupClient = buildAdminApiClient(candidate, resolveToken);
            const result = await run(backupClient);
            setConnectionStatus('connected');
            setLastLatencyMs(probe.latencyMs);
            setLastCheckedAt(new Date().toISOString());
            setLastError(null);
            return result;
          }
        }

        const msg = err instanceof Error ? err.message : 'Backend unreachable';
        setConnectionStatus('fallback');
        setLastCheckedAt(new Date().toISOString());
        setLastError(msg);

        if (allowFallback) {
          return run(mockApi);
        }
        throw err;
      }
    };

    return {
      getSession: () => exec((c) => c.getSession()),
      getDashboard: () => exec((c) => c.getDashboard()),
      collection: (collection) => ({
        list: (query) => exec((c) => c.collection(collection).list(query)),
        get: (id) => exec((c) => c.collection(collection).get(id)),
        create: (payload) => exec((c) => c.collection(collection).create(payload)),
        updateDraft: (id, payload) => exec((c) => c.collection(collection).updateDraft(id, payload)),
        publish: (id, payload) => exec((c) => c.collection(collection).publish(id, payload)),
        unpublish: (id) => exec((c) => c.collection(collection).unpublish(id)),
        archive: (id) => exec((c) => c.collection(collection).archive(id)),
        restore: (id) => exec((c) => c.collection(collection).restore(id)),
        remove: (id) => exec((c) => c.collection(collection).remove(id)),
        reorder: (payload) => exec((c) => c.collection(collection).reorder(payload)),
        listRevisions: (id) => exec((c) => c.collection(collection).listRevisions(id)),
        revertToRevision: (id, payload) =>
          exec((c) => c.collection(collection).revertToRevision(id, payload)),
      }),
      singleton: (key) => ({
        get: () => exec((c) => c.singleton(key).get()),
        updateDraft: (payload) => exec((c) => c.singleton(key).updateDraft(payload)),
        publish: (payload) => exec((c) => c.singleton(key).publish(payload)),
        listRevisions: () => exec((c) => c.singleton(key).listRevisions()),
        revertToRevision: (payload) => exec((c) => c.singleton(key).revertToRevision(payload)),
      }),
      media: {
        getCapabilities: () => exec((c) => c.media.getCapabilities()),
        list: (query) => exec((c) => c.media.list(query)),
        upload: (formData) => exec((c) => c.media.upload(formData)),
        updateMetadata: (id, payload) => exec((c) => c.media.updateMetadata(id, payload)),
        remove: (id) => exec((c) => c.media.remove(id)),
      },
      contactMessages: {
        list: (query) => exec((c) => c.contactMessages.list(query)),
        updateStatus: (id, payload) => exec((c) => c.contactMessages.updateStatus(id, payload)),
        remove: (id) => exec((c) => c.contactMessages.remove(id)),
      },
      createPreviewLink: (payload) => exec((c) => c.createPreviewLink(payload)),
    };
  }, [candidateUrls, env.EXPO_PUBLIC_DEV_DEMO_MODE, mockApi, resolveToken]);

  const value = useMemo<AdminRuntimeContextValue>(
    () => ({
      api,
      env,
      connectionStatus,
      activeApiUrl,
      customApiUrl,
      lastLatencyMs,
      lastCheckedAt,
      lastError,
      candidateUrls,
      setCustomApiUrl,
      recheckConnection,
    }),
    [
      activeApiUrl,
      api,
      candidateUrls,
      connectionStatus,
      customApiUrl,
      env,
      lastCheckedAt,
      lastError,
      lastLatencyMs,
      recheckConnection,
      setCustomApiUrl,
    ],
  );

  return <AdminRuntimeContext.Provider value={value}>{children}</AdminRuntimeContext.Provider>;
}

export function useAdminRuntime(): AdminRuntimeContextValue {
  const ctx = useContext(AdminRuntimeContext);
  if (!ctx) {
    throw new Error('useAdminRuntime must be used inside <AdminRuntimeProvider>.');
  }
  return ctx;
}
