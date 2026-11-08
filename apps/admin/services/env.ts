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
  source: Record<string, string | undefined> = {
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
    EXPO_PUBLIC_DEV_DEMO_MODE: process.env.EXPO_PUBLIC_DEV_DEMO_MODE,
    EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
    EXPO_PUBLIC_API_BASE_URL: process.env.EXPO_PUBLIC_API_BASE_URL,
    EXPO_PUBLIC_WEBSITE_URL: process.env.EXPO_PUBLIC_WEBSITE_URL,
  },
): ResolvedAdminEnv {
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
    if (error instanceof EnvValidationError) {
      return { ok: false, problems: error.problems };
    }
    return {
      ok: false,
      problems: [error instanceof Error ? error.message : 'Unknown environment error'],
    };
  }
}
