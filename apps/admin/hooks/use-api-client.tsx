import React, { createContext, useContext, useMemo } from 'react';
import { buildAdminApiClient } from '@/services/api';
import { createMockAdminApiClient } from '@/services/mock-api';
import type { AdminApiClient, AdminPublicEnv } from '@/services/contracts';

export interface AdminRuntimeContextValue {
  api: AdminApiClient;
  env: AdminPublicEnv;
}

const AdminRuntimeContext = createContext<AdminRuntimeContextValue | null>(null);

function DemoRuntimeProvider({
  env,
  children,
}: {
  env: AdminPublicEnv;
  children: React.ReactNode;
}): React.JSX.Element {
  const api = useMemo(() => createMockAdminApiClient(), []);
  const value = useMemo<AdminRuntimeContextValue>(() => ({ api, env }), [api, env]);
  return <AdminRuntimeContext.Provider value={value}>{children}</AdminRuntimeContext.Provider>;
}

import { useFirebaseAuth } from './use-firebase-auth';

function LiveRuntimeProvider({
  env,
  children,
}: {
  env: AdminPublicEnv;
  children: React.ReactNode;
}): React.JSX.Element {
  const { getIdToken, isDemoBypass } = useFirebaseAuth();

  const api = useMemo(
    () =>
      buildAdminApiClient(env.EXPO_PUBLIC_API_BASE_URL, async () => {
        const token = await getIdToken();
        if (token) return token;
        if (isDemoBypass || env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true') {
          return 'demo-admin-token';
        }
        return null;
      }),
    [env.EXPO_PUBLIC_API_BASE_URL, env.EXPO_PUBLIC_DEV_DEMO_MODE, getIdToken, isDemoBypass],
  );

  const value = useMemo<AdminRuntimeContextValue>(() => ({ api, env }), [api, env]);

  return <AdminRuntimeContext.Provider value={value}>{children}</AdminRuntimeContext.Provider>;
}

export function AdminRuntimeProvider(props: {
  env: AdminPublicEnv;
  children: React.ReactNode;
}): React.JSX.Element {
  if (props.env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true') {
    return <DemoRuntimeProvider {...props} />;
  }
  return <LiveRuntimeProvider {...props} />;
}

export function useAdminRuntime(): AdminRuntimeContextValue {
  const ctx = useContext(AdminRuntimeContext);
  if (!ctx) {
    throw new Error('useAdminRuntime must be used inside <AdminRuntimeProvider>.');
  }
  return ctx;
}
