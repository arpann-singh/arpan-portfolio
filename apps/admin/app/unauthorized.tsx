import React from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ShieldAlert, Sparkles } from 'lucide-react-native';
import { useQueryClient } from '@tanstack/react-query';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminSession } from '@/hooks/use-admin-session';
import { adminQueryKeys } from '@/services/api';
import {
  BodyText,
  CmsButton,
  DisplayHeading,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';

export default function UnauthorizedScreen(): React.JSX.Element {
  const { colors, chrome, space } = useCmsTheme();
  const session = useAdminSession();
  const router = useRouter();
  const queryClient = useQueryClient();

  const clerkUserId =
    session.status === 'unauthorized' ? (session.clerkUserId ?? 'user_...') : 'user_...';
  const email =
    session.status === 'unauthorized'
      ? (session.email ?? 'admin@example.com')
      : 'admin@example.com';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ padding: space[5], gap: space[4] }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <ShieldAlert size={22} color={chrome.statusDanger} />
          <MonoLabel color={chrome.statusDanger}>403 • Access Restricted</MonoLabel>
        </View>

        <DisplayHeading>Allowlist Verification Failed</DisplayHeading>

        <BodyText muted>
          Your Firebase identity authenticated, but no active administrator record exists in
          Firestore’s server-controlled admins allowlist. Self-provisioning from client apps is
          disabled by design.
        </BodyText>

        <SurfaceCard style={{ gap: space[2] }}>
          <SectionTitle>Authenticated Identity</SectionTitle>
          <MonoLabel>Firebase User ID: {clerkUserId}</MonoLabel>
          <MonoLabel>Email: {email}</MonoLabel>
          {session.status === 'unauthorized' ? (
            <BodyText small muted>
              Server response: {session.reason}
            </BodyText>
          ) : null}
        </SurfaceCard>

        <SurfaceCard elevated style={{ gap: space[2] }}>
          <MonoLabel color={colors.accent}>Provision Owner Access (Server CLI)</MonoLabel>
          <BodyText small muted>
            Run the Admin SDK provisioning command from your workstation:
          </BodyText>
          <BodyText small style={{ fontWeight: '600' }}>
            pnpm --filter @studio/functions provision:admin -- --clerk-user-id {clerkUserId} --email{' '}
            {email} --role owner
          </BodyText>
        </SurfaceCard>

        <View style={{ gap: space[2] }}>
          <CmsButton
            label="Skip Auth & Enter Admin Panel (Demo) →"
            icon={<Sparkles size={16} color={colors.background} />}
            onPress={() => {
              router.replace('/(tabs)');
            }}
          />
          <CmsButton
            label="Re-Check Administrator Allowlist"
            variant="outline"
            onPress={() => {
              void queryClient.invalidateQueries({ queryKey: adminQueryKeys.session() });
            }}
          />
          <CmsButton
            label="Sign Out"
            variant="ghost"
            onPress={() => {
              if ('signOut' in session && session.signOut) {
                session.signOut();
              }
            }}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
