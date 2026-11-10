import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Eye, EyeOff, Lock, ShieldCheck, Sparkles } from 'lucide-react-native';
import { useCmsTheme } from '@/hooks/use-cms-theme';
import { useFirebaseAuth } from '@/hooks/use-firebase-auth';
import {
  BodyText,
  Chip,
  CmsButton,
  DisplayHeading,
  IconTile,
  MonoLabel,
  SectionTitle,
  SurfaceCard,
} from '@/components/ui/CmsPrimitives';
import { FormField, ValidationBanner } from '@/components/ui/FormControls';

const ADMIN_ACCOUNTS = ['arpans7@outlook.in', 'admin@arpan.com'] as const;

function FirebaseSignInCard(): React.JSX.Element {
  const { md, space, type } = useCmsTheme();
  const router = useRouter();
  const { signIn, isLoading } = useFirebaseAuth();

  const [email, setEmail] = useState<string>(ADMIN_ACCOUNTS[0]);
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
    <SurfaceCard tone="container" style={{ gap: space[3], padding: space[5] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
          <IconTile icon={ShieldCheck} tone="primary" size={38} />
          <View>
            <MonoLabel color={md.primary}>FIREBASE AUTH</MonoLabel>
            <SectionTitle style={{ fontSize: 18 }}>Administrator Sign In</SectionTitle>
          </View>
        </View>
      </View>

      {errorBanner ? (
        <ValidationBanner title="Sign-In Error" message={errorBanner} issues={[]} />
      ) : null}

      {/* Quick Account Chips */}
      <View style={{ gap: 6 }}>
        <MonoLabel>Registered accounts</MonoLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
          {ADMIN_ACCOUNTS.map((acct) => (
            <Chip
              key={acct}
              label={acct}
              selected={email === acct}
              onPress={() => setEmail(acct)}
            />
          ))}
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
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            alignSelf: 'flex-end',
            paddingVertical: 4,
          }}
        >
          {showPassword ? (
            <EyeOff size={15} color={md.onSurfaceVariant} />
          ) : (
            <Eye size={15} color={md.onSurfaceVariant} />
          )}
          <Text style={{ ...type.labelMd, color: md.onSurfaceVariant }}>
            {showPassword ? 'Hide password' : 'Show password'}
          </Text>
        </Pressable>
      </View>

      <CmsButton
        label={submitting || isLoading ? 'Signing In…' : 'Sign In'}
        loading={submitting || isLoading}
        onPress={() => void handleSignIn()}
        icon={<Lock size={16} color={md.onPrimary} />}
      />
    </SurfaceCard>
  );
}

export default function SignInScreen(): React.JSX.Element {
  const { md, space } = useCmsTheme();
  const router = useRouter();
  const { enableDemoBypass } = useFirebaseAuth();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: md.surface }}>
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
            <MonoLabel color={md.primary}>CREATIVE STUDIO · ANDROID CMS</MonoLabel>
            <DisplayHeading>Think. Curate. Publish.</DisplayHeading>
            <BodyText muted small>
              Sign in with your administrator credentials or enter instant demo mode below.
            </BodyText>
          </View>

          <FirebaseSignInCard />

          {/* Quick UI Inspection / Skip Auth Button */}
          <SurfaceCard tone="primary" style={{ gap: space[3], padding: space[5] }}>
            <View
              style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <MonoLabel color={md.onPrimaryContainer}>LOCAL DEMO / INSTANT ACCESS</MonoLabel>
              <Sparkles size={16} color={md.onPrimaryContainer} />
            </View>
            <SectionTitle style={{ fontSize: 18, color: md.onPrimaryContainer }}>
              Explore Studio Admin UI
            </SectionTitle>
            <BodyText small style={{ color: md.onPrimaryContainer, opacity: 0.85 }}>
              Enter the full Material 3 admin workspace immediately with seeded studio data.
            </BodyText>
            <CmsButton
              label="Enter Studio Workspace (Demo)"
              icon={<Sparkles size={16} color={md.onPrimary} />}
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
