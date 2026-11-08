import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminQueryKeys } from '@/services/api';
import { PortfolioApiError, type AdminRecord } from '@/services/contracts';
import { useAdminRuntime } from './use-api-client';
import { useFirebaseAuth } from './use-firebase-auth';

export type AdminGateState =
  | { status: 'loading' }
  | { status: 'signed-out'; signOut?: () => void }
  | {
      status: 'unauthorized';
      clerkUserId: string | null;
      email: string | null;
      reason: string;
      signOut: () => void;
    }
  | { status: 'error'; message: string; retry: () => void; signOut: () => void }
  | {
      status: 'authorized';
      admin: AdminRecord;
      isOwner: boolean;
      refresh: () => void;
      signOut: () => void;
    };

export function useAdminSession(): AdminGateState {
  const { env, api } = useAdminRuntime();
  const { user, isLoading, signOut, isDemoBypass, disableDemoBypass } = useFirebaseAuth();

  const isDemo = env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true' || isDemoBypass;

  const sessionQuery = useQuery({
    queryKey: [...adminQueryKeys.session(), user?.uid ?? 'anonymous'],
    queryFn: () => api.getSession(),
    enabled: Boolean(!isDemo && !isLoading && user?.uid),
    retry: (failureCount, error) => {
      if (error instanceof PortfolioApiError && (error.status === 401 || error.status === 403)) {
        return false;
      }
      return failureCount < 1;
    },
    staleTime: 60_000,
  });

  const demoSession = useMemo<AdminGateState>(
    () => ({
      status: 'authorized',
      admin: {
        id: 'demo-admin',
        email: 'demo@creativestudio.local',
        displayName: 'Creative Director (Demo)',
        role: 'owner',
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastSeenAt: new Date().toISOString(),
      },
      isOwner: true,
      refresh: () => {},
      signOut: () => {
        disableDemoBypass();
        void signOut();
      },
    }),
    [disableDemoBypass, signOut],
  );

  if (isDemo) {
    return demoSession;
  }

  if (isLoading) {
    return { status: 'loading' };
  }

  if (!user) {
    return { status: 'signed-out', signOut: () => void signOut() };
  }

  if (sessionQuery.isPending) {
    return { status: 'loading' };
  }

  if (sessionQuery.isError) {
    const err = sessionQuery.error;
    if (err instanceof PortfolioApiError && (err.status === 403 || err.status === 401)) {
      return {
        status: 'unauthorized',
        clerkUserId: user.uid,
        email: user.email,
        reason: err.message,
        signOut: () => {
          void signOut();
        },
      };
    }
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to verify administrator session.',
      retry: () => {
        void sessionQuery.refetch();
      },
      signOut: () => {
        void signOut();
      },
    };
  }

  const admin = sessionQuery.data.admin;
  return {
    status: 'authorized',
    admin,
    isOwner: admin.role === 'owner',
    refresh: () => {
      void sessionQuery.refetch();
    },
    signOut: () => {
      void signOut();
    },
  };
}
