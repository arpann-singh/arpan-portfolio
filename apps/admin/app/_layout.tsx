import React, { useEffect, useState } from 'react';
import { LogBox, ScrollView, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Slot, Stack, useRouter, useSegments } from 'expo-router';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { CmsThemeProvider, useCmsTheme } from '@/hooks/use-cms-theme';
import { PinLockProvider, usePinLock } from '@/hooks/use-pin-lock';
import { AdminRuntimeProvider } from '@/hooks/use-api-client';
import { useAdminSession } from '@/hooks/use-admin-session';
import { FirebaseAuthProvider } from '@/hooks/use-firebase-auth';
import { PinLockScreen } from '@/components/ui/PinLockScreen';

LogBox.ignoreLogs([
  "The action 'ROUTE_NAMES_CHANGED'",
  'ROUTE_NAMES_CHANGED',
]);
import { resolveAdminEnv } from '@/services/env';
import {
  BodyText,
  CmsButton,
  DisplayHeading,
  LoadingScreen,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';

function EnvironmentDiagnosticsScreen({ problems }: { problems: readonly string[] }) {
  const { colors, chrome, space } = useCmsTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: space[5], gap: space[4] }}>
        <MonoLabel color={chrome.statusWarning}>Configuration Required</MonoLabel>
        <DisplayHeading>Studio CMS Environment</DisplayHeading>
        <BodyText muted>
          Provide the public client environment variables in apps/admin/.env.local before launching
          the mobile CMS. Never put server secrets in EXPO_PUBLIC_* variables.
        </BodyText>

        <SurfaceCard style={{ gap: space[2] }}>
          <SectionTitle>Missing or Invalid Keys</SectionTitle>
          {problems.map((problem, idx) => (
            <BodyText key={idx} small style={{ color: chrome.statusDanger }}>
              • {problem}
            </BodyText>
          ))}
        </SurfaceCard>

        <SurfaceCard elevated style={{ gap: space[2] }}>
          <MonoLabel color={colors.accent}>Required EXPO_PUBLIC_* Keys</MonoLabel>
          <BodyText small muted>
            • EXPO_PUBLIC_APP_ENV=development{'\n'}• EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
            {'\n'}• EXPO_PUBLIC_API_BASE_URL=https://...{'\n'}• EXPO_PUBLIC_WEBSITE_URL=https://...
          </BodyText>
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

function AuthSessionGate(): React.JSX.Element {
  const session = useAdminSession();
  const segments = useSegments();
  const router = useRouter();
  const { colors, space } = useCmsTheme();

  const rootSegment = segments[0];

  useEffect(() => {
    if (session.status === 'signed-out' && rootSegment !== '(auth)') {
      router.replace('/(auth)/sign-in');
      return;
    }
    if (session.status === 'unauthorized' && rootSegment !== 'unauthorized') {
      router.replace('/unauthorized');
      return;
    }
    if (
      session.status === 'authorized' &&
      (rootSegment === '(auth)' || rootSegment === 'unauthorized' || !rootSegment)
    ) {
      router.replace('/(tabs)');
    }
  }, [session.status, rootSegment, router]);

  if (session.status === 'loading') {
    return <LoadingScreen label="Verifying studio session…" />;
  }

  if (session.status === 'error') {
    return (
      <SafeAreaView
        style={{
          flex: 1,
          backgroundColor: colors.background,
          justifyContent: 'center',
          padding: space[5],
        }}
      >
        <SurfaceCard style={{ gap: space[3] }}>
          <MonoLabel color={colors.accentSecondary}>Backend Unreachable</MonoLabel>
          <SectionTitle>Session Verification Failed</SectionTitle>
          <BodyText small muted>
            {session.message}
          </BodyText>
          <CmsButton label="Retry Connection" onPress={session.retry} />
          <CmsButton
            label="Sign Out"
            variant="outline"
            onPress={() => {
              if ('signOut' in session && session.signOut) {
                session.signOut();
              }
            }}
          />
        </SurfaceCard>
      </SafeAreaView>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="unauthorized" options={{ headerShown: false }} />
    </Stack>
  );
}

function ThemedShell(): React.JSX.Element {
  const { resolvedMode } = useCmsTheme();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: 1,
            refetchOnReconnect: true,
          },
        },
      }),
  );

  const envState = resolveAdminEnv();

  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style={resolvedMode === 'dark' ? 'light' : 'dark'} />
      {!envState.ok ? (
        <EnvironmentDiagnosticsScreen problems={envState.problems} />
      ) : (
        <FirebaseAuthProvider>
          <AdminRuntimeProvider env={envState.env}>
            <PinGateWrapper />
          </AdminRuntimeProvider>
        </FirebaseAuthProvider>
      )}
    </QueryClientProvider>
  );
}

function PinGateWrapper(): React.JSX.Element {
  const { ready, locked } = usePinLock();
  if (!ready) {
    return <LoadingScreen label="Checking Studio PIN…" />;
  }
  if (locked) {
    return <PinLockScreen />;
  }
  return <AuthSessionGate />;
}

export default function RootLayout(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <CmsThemeProvider>
        <PinLockProvider>
          <ThemedShell />
        </PinLockProvider>
      </CmsThemeProvider>
    </SafeAreaProvider>
  );
}
