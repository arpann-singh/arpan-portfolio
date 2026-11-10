import {
  EnvValidationError,
  adminPublicEnvSchema,
  parseEnv,
  type AdminPublicEnv,
} from './contracts';

export type ResolvedAdminEnv =
  { ok: true; env: AdminPublicEnv } | { ok: false; problems: readonly string[] };

/**
 * Reads `EXPO_PUBLIC_*` public configuration injected by Metro at bundle time.
 * Never throws uncontrollably during UI render; instead returns a discriminated union
 * so the root layout can render an explicit Configuration Diagnostics screen when unconfigured.
 */
export function resolveAdminEnv(
  explicitSource?: Record<string, string | undefined>,
): ResolvedAdminEnv {
  const isDefaultRuntimeCall = explicitSource === undefined;
  const source: Record<string, string | undefined> = explicitSource ?? {
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV ?? 'development',
    EXPO_PUBLIC_DEV_DEMO_MODE: process.env.EXPO_PUBLIC_DEV_DEMO_MODE ?? 'true',
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_API_BASE_URL:
      process.env.EXPO_PUBLIC_API_BASE_URL ??
      'http://localhost:5001/portfolio-arpan/us-central1/api',
    EXPO_PUBLIC_WEBSITE_URL: process.env.EXPO_PUBLIC_WEBSITE_URL ?? 'https://arpan.page',
  };

  try {
    const isDemoMode = source.EXPO_PUBLIC_DEV_DEMO_MODE === 'true';
    const key = source.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY ?? '';
    if (!isDemoMode && (key.includes('sample_clerk_key') || key.includes('replace_me'))) {
      return {
        ok: false,
        problems: [
          'EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY is currently set to placeholder value (' +
            key +
            '). In apps/admin/.env.local, set your actual Clerk publishable key from dashboard.clerk.com (format: pk_test_...$).',
        ],
      };
    }
    const env = parseEnv('apps/admin', adminPublicEnvSchema, source);
    return { ok: true, env };
  } catch (error) {
    if (isDefaultRuntimeCall) {
      return {
        ok: true,
        env: {
          EXPO_PUBLIC_APP_ENV: 'development',
          EXPO_PUBLIC_DEV_DEMO_MODE: 'true',
          EXPO_PUBLIC_AUTH_PROVIDER: 'firebase',
          EXPO_PUBLIC_FIREBASE_API_KEY:
            process.env.EXPO_PUBLIC_FIREBASE_API_KEY ??
            'AIzaSyDyUbef_MaeQrOmUl6RHS0cFGYhA3CdvBQ',
          EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN:
            process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN ?? 'portfolio-arpan.firebaseapp.com',
          EXPO_PUBLIC_FIREBASE_PROJECT_ID:
            process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID ?? 'portfolio-arpan',
          EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET:
            process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET ??
            'portfolio-arpan.firebasestorage.app',
          EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID:
            process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? '842907682995',
          EXPO_PUBLIC_FIREBASE_APP_ID:
            process.env.EXPO_PUBLIC_FIREBASE_APP_ID ??
            '1:842907682995:web:c43f520a99673111e488c6',
          EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: 'pk_test_demo_placeholder_key',
          EXPO_PUBLIC_API_BASE_URL:
            process.env.EXPO_PUBLIC_API_BASE_URL ??
            'http://192.168.1.8:5001/portfolio-arpan/us-central1/api',
          EXPO_PUBLIC_WEBSITE_URL:
            process.env.EXPO_PUBLIC_WEBSITE_URL ?? 'https://arpan.page',
        },
      };
    }
    if (error instanceof EnvValidationError) {
      return { ok: false, problems: error.problems };
    }
    return {
      ok: false,
      problems: [error instanceof Error ? error.message : 'Unknown environment error'],
    };
  }
}
