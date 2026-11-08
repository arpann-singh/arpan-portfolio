import { describe, expect, it } from 'vitest';
import { EnvValidationError, functionsEnvSchema, parseEnv } from '../src/index.js';

const validFunctionsEnv = {
  CLERK_SECRET_KEY: 'sk_test_abc',
  CLERK_AUTHORIZED_PARTIES: 'https://example.com, http://localhost:3000',
  IMGBB_API_KEY: 'x'.repeat(32),
  REVALIDATION_SECRET: 'r'.repeat(32),
  PREVIEW_SECRET: 'p'.repeat(32),
  CONTACT_IP_SALT: 's'.repeat(32),
  WEBSITE_URL: 'https://example.com',
  ALLOWED_ORIGINS: 'https://example.com',
};

describe('parseEnv', () => {
  it('parses and transforms valid values', () => {
    const env = parseEnv('functions', functionsEnvSchema, validFunctionsEnv);
    expect(env.APP_ENV).toBe('development');
    expect(env.CLERK_AUTHORIZED_PARTIES).toEqual(['https://example.com', 'http://localhost:3000']);
  });

  it('reports missing variables by name without echoing secret values', () => {
    const { IMGBB_API_KEY: _omit, ...rest } = validFunctionsEnv;
    const leaky = { ...rest, REVALIDATION_SECRET: 'short-secret-value' };
    try {
      parseEnv('functions', functionsEnvSchema, leaky);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(EnvValidationError);
      const message = (error as Error).message;
      expect(message).toContain('IMGBB_API_KEY is missing');
      expect(message).toContain('REVALIDATION_SECRET');
      expect(message).not.toContain('short-secret-value');
    }
  });

  it('rejects plain http for non-local hosts', () => {
    expect(() =>
      parseEnv('functions', functionsEnvSchema, {
        ...validFunctionsEnv,
        WEBSITE_URL: 'http://example.com',
      }),
    ).toThrow(EnvValidationError);
  });
});
