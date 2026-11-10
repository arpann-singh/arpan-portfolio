import { z } from 'zod';

/**
 * Environment contracts for every runtime in the ecosystem.
 *
 * Each app parses its environment at startup with {@link parseEnv}. Missing or malformed
 * values fail fast with a readable list of problems instead of surfacing later as an
 * opaque runtime error. Values are never logged — only variable names are reported.
 *
 * Secrets are only ever declared in server schemas. Client schemas (`NEXT_PUBLIC_*`,
 * `EXPO_PUBLIC_*`) must never contain secrets, because those values are inlined into
 * public bundles.
 */

const httpsUrl = z
  .url()
  .refine(
    (value) =>
      value.startsWith('https://') ||
      value.startsWith('http://localhost') ||
      value.startsWith('http://127.0.0.1') ||
      value.startsWith('http://192.168.') ||
      value.startsWith('http://10.') ||
      value.startsWith('http://172.'),
    {
      message: 'must be an https:// URL (http is only allowed for localhost)',
    },
  );

const secret = (minLength = 32) =>
  z.string().min(minLength, `must be at least ${minLength} characters`);

const commaList = z.string().transform((value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0),
);

const appEnvironment = z.enum(['development', 'staging', 'production']);

/** Next.js server runtime (apps/website). */
export const websiteServerEnvSchema = z.object({
  APP_ENV: appEnvironment.default('development'),
  /** Base URL of the Cloud Functions HTTP API, e.g. https://<region>-<project>.cloudfunctions.net/api */
  PORTFOLIO_API_BASE_URL: httpsUrl,
  /** HMAC secret shared with Cloud Functions for on-demand cache revalidation. */
  REVALIDATION_SECRET: secret(),
  /** HMAC secret shared with Cloud Functions for signed draft-preview tokens. */
  PREVIEW_SECRET: secret(),
});

/** Values inlined into the browser bundle of the website. Never put secrets here. */
export const websitePublicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: httpsUrl,
  NEXT_PUBLIC_API_BASE_URL: httpsUrl,
});

/** Values inlined into the Expo admin bundle. Never put secrets here. */
export const adminPublicEnvSchema = z.object({
  EXPO_PUBLIC_APP_ENV: appEnvironment.default('development'),
  EXPO_PUBLIC_DEV_DEMO_MODE: z.string().optional().default('false'),
  EXPO_PUBLIC_AUTH_PROVIDER: z.enum(['firebase', 'clerk', 'demo']).default('firebase'),
  EXPO_PUBLIC_FIREBASE_API_KEY: z
    .string()
    .default('AIzaSyDyUbef_MaeQrOmUl6RHS0cFGYhA3CdvBQ'),
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().default('portfolio-arpan.firebaseapp.com'),
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: z.string().default('portfolio-arpan'),
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: z
    .string()
    .default('portfolio-arpan.firebasestorage.app'),
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().default('842907682995'),
  EXPO_PUBLIC_FIREBASE_APP_ID: z
    .string()
    .default('1:842907682995:web:c43f520a99673111e488c6'),
  EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY: z
    .string()
    .optional()
    .default('pk_test_demo_placeholder_key'),
  EXPO_PUBLIC_API_BASE_URL: httpsUrl,
  EXPO_PUBLIC_WEBSITE_URL: httpsUrl,
});

/**
 * Cloud Functions runtime (backend/functions).
 * Secret values are provisioned with `firebase functions:secrets:set <NAME>` — never in .env files
 * that are committed or bundled.
 */
export const functionsEnvSchema = z.object({
  APP_ENV: appEnvironment.default('development'),
  AUTH_PROVIDER: z.enum(['firebase', 'clerk', 'hybrid']).default('firebase'),
  FIREBASE_PROJECT_ID: z.string().default('portfolio-arpan'),
  ADMIN_EMAILS: commaList.default(['arpans7@outlook.in', 'admin@arpan.com']),
  CLERK_SECRET_KEY: z.string().optional(),
  /** Optional PEM public key enabling networkless JWT verification. */
  CLERK_JWT_KEY: z.string().optional(),
  /** Origins allowed as the `azp` claim of Clerk session tokens. */
  CLERK_AUTHORIZED_PARTIES: commaList.default([
    'https://arpan.page',
    'https://www.arpan.page',
    'http://localhost:3000',
    'http://localhost:8081',
  ]),
  IMGBB_API_KEY: z.string().min(16),
  REVALIDATION_SECRET: secret(),
  PREVIEW_SECRET: secret(),
  /** Salt for hashing contact-form IP addresses used by the rate limiter. */
  CONTACT_IP_SALT: secret(),
  WEBSITE_URL: httpsUrl.default('https://arpan.page'),
  /** CORS allowlist for browser callers (the public website and admin). */
  ALLOWED_ORIGINS: commaList.default([
    'https://arpan.page',
    'https://www.arpan.page',
    'http://localhost:3000',
    'http://localhost:8081',
  ]),
});

export type WebsiteServerEnv = z.infer<typeof websiteServerEnvSchema>;
export type WebsitePublicEnv = z.infer<typeof websitePublicEnvSchema>;
export type AdminPublicEnv = z.infer<typeof adminPublicEnvSchema>;
export type FunctionsEnv = z.infer<typeof functionsEnvSchema>;

export class EnvValidationError extends Error {
  readonly problems: readonly string[];

  constructor(scope: string, problems: readonly string[]) {
    super(
      `Invalid ${scope} environment configuration:\n${problems.map((problem) => `  • ${problem}`).join('\n')}\n` +
        'See .env.example and docs/deployment.md for the required variables.',
    );
    this.name = 'EnvValidationError';
    this.problems = problems;
  }
}

/**
 * Parses an environment record against a schema. Error messages reference variable
 * names only; values are never echoed, so secrets cannot leak into logs.
 */
export function parseEnv<TSchema extends z.ZodType>(
  scope: string,
  schema: TSchema,
  source: Record<string, string | undefined>,
): z.output<TSchema> {
  const result = schema.safeParse(source);
  if (result.success) {
    return result.data;
  }
  const problems = result.error.issues.map((issue) => {
    const name = issue.path.join('.') || '(root)';
    return issue.code === 'invalid_type' && issue.input === undefined
      ? `${name} is missing`
      : `${name} ${issue.message}`;
  });
  throw new EnvValidationError(scope, problems);
}
