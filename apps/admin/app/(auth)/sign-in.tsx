import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, Sparkles } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useAdminRuntime } from '@/hooks/use-api-client';
import { useFirebaseAuth } from '@/hooks/use-firebase-auth';
import {
  BodyText,
  CmsButton,
  DisplayHeading,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { FormField, ValidationBanner } from '@/components/ui/FormControls';

function FirebaseSignInCard(): React.JSX.Element {
  const { colors, space } = useCmsTheme();
  const router = useRouter();
  const { signIn, isLoading } = useFirebaseAuth();

  const [email, setEmail] = useState('arpans7@outlook.in');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setErrorBanner('Enter both your administrator email and password.');
      return;
    }
    setErrorBanner(null);
    setSubmitting(true);

    try {
      await signIn(cleanEmail, password);
      router.replace('/(tabs)');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SurfaceCard style={{ gap: space[3] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <MonoLabel color={colors.accent}>FIREBASE AUTHENTICATION</MonoLabel>
        <ShieldCheck size={16} color={colors.accent} />
      </View>

      <SectionTitle style={{ fontSize: 18 }}>Administrator Sign In</SectionTitle>

      {errorBanner ? (
        <ValidationBanner
          title="Sign-In Error"
          message={errorBanner}
          issues={[]}
        />
      ) : null}

      {/* Quick Account Chips */}
      <View style={{ gap: space[1] }}>
        <MonoLabel color={colors.textSecondary} style={{ fontSize: 11 }}>
          REGISTERED ADMIN ACCOUNTS
        </MonoLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          <Pressable
            onPress={() => setEmail('arpans7@outlook.in')}
            style={{
              paddingVertical: 4,
              paddingHorizontal: 8,
              borderRadius: 4,
              backgroundColor: email === 'arpans7@outlook.in' ? colors.accent : colors.surface,
            }}
          >
            <BodyText
              small
              style={{
                color: email === 'arpans7@outlook.in' ? colors.background : colors.textPrimary,
                fontWeight: '600',
              }}
            >
              arpans7@outlook.in
            </BodyText>
          </Pressable>
          <Pressable
            onPress={() => setEmail('admin@arpan.com')}
            style={{
              paddingVertical: 4,
              paddingHorizontal: 8,
              borderRadius: 4,
              backgroundColor: email === 'admin@arpan.com' ? colors.accent : colors.surface,
            }}
          >
            <BodyText
              small
              style={{
                color: email === 'admin@arpan.com' ? colors.background : colors.textPrimary,
                fontWeight: '600',
              }}
            >
              admin@arpan.com
            </BodyText>
          </Pressable>
        </View>
      </View>

      <FormField
        label="Administrator Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        placeholder="you@portfolio.design"
      />

      <View style={{ gap: space[1] }}>
        <FormField
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          placeholder="Enter password"
        />
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-end', marginTop: 4 }}
        >
          {showPassword ? (
            <EyeOff size={14} color={colors.textSecondary} />
          ) : (
            <Eye size={14} color={colors.textSecondary} />
          )}
          <BodyText small style={{ color: colors.textSecondary, fontSize: 12 }}>
            {showPassword ? 'Hide password' : 'Show password'}
          </BodyText>
        </Pressable>
      </View>

      <CmsButton
        label={submitting || isLoading ? 'Signing In…' : 'Sign In with Firebase'}
        loading={submitting || isLoading}
        onPress={() => void handleSignIn()}
        icon={<Lock size={16} color={colors.background} />}
      />
    </SurfaceCard>
  );
}

export default function SignInScreen(): React.JSX.Element {
  const { colors, space } = useCmsTheme();
  const router = useRouter();
  const { env } = useAdminRuntime();
  const { enableDemoBypass } = useFirebaseAuth();
  const isDemo = env.EXPO_PUBLIC_DEV_DEMO_MODE === 'true';

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            padding: space[5],
            gap: space[4],
          }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ gap: space[2] }}>
            <MonoLabel color={colors.accent}>CREATIVE / STUDIO • ANDROID CMS</MonoLabel>
            <DisplayHeading>
              THINK.{'\n'}CURATE.{'\n'}PUBLISH.
            </DisplayHeading>
            <BodyText muted>
              Sign in with your Firebase administrator account or use the instant local preview button
              below to inspect the full admin panel.
            </BodyText>
          </View>

          {/* Firebase Authentication Card */}
          <FirebaseSignInCard />

          {/* Quick UI Inspection / Skip Auth Button */}
          <SurfaceCard
            elevated
            style={{
              gap: space[3],
              borderColor: colors.accent,
              borderWidth: 1,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <MonoLabel color={colors.accent}>LOCAL DEMO / UI INSPECTION</MonoLabel>
              <Sparkles size={16} color={colors.accent} />
            </View>
            <SectionTitle style={{ fontSize: 18 }}>Inspect Studio Admin UI</SectionTitle>
            <BodyText small muted>
              Skip authentication to explore and edit all 5 admin panel tabs (Dashboard, Works,
              Journal, Media, Studio Settings) with live in-memory mock data.
            </BodyText>
            <CmsButton
              label="Skip Auth & Enter Admin Panel (Demo) →"
              icon={<Sparkles size={16} color={colors.background} />}
              onPress={() => {
                enableDemoBypass();
                router.replace('/(tabs)');
              }}
            />
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
