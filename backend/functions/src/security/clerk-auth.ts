import { verifyToken } from '@clerk/backend';
import type { AdminRecord, AdminRole } from '@studio/shared-types';
import { Errors } from '../errors.js';
import type { PortfolioRepositoryPort } from '../persistence/repository-port.js';
import type {
  AdminAuthorizerPort,
  ClerkTokenVerifierPort,
  VerifiedClerkIdentity,
} from '../ports.js';

export interface ClerkVerifierConfig {
  secretKey: string;
  jwtKey?: string | undefined;
  authorizedParties?: readonly string[] | undefined;
}

/**
 * Production Clerk JWT verifier backed by `@clerk/backend`.
 * Validates token cryptographic signature, expiry/nbf, and optional `azp` allowlist.
 */
export class ClerkSdkTokenVerifier implements ClerkTokenVerifierPort {
  private readonly config: ClerkVerifierConfig;

  constructor(config: ClerkVerifierConfig) {
    this.config = config;
  }

  public async verifyBearerToken(token: string): Promise<VerifiedClerkIdentity> {
    try {
      const payload = await verifyToken(token, {
        secretKey: this.config.secretKey,
        jwtKey: this.config.jwtKey,
        authorizedParties:
          this.config.authorizedParties && this.config.authorizedParties.length > 0
            ? [...this.config.authorizedParties]
            : undefined,
        clockSkewInMs: 10_000,
      });

      const clerkUserId = typeof payload.sub === 'string' ? payload.sub.trim() : '';
      if (!clerkUserId) {
        throw Errors.unauthenticated('Session token is missing subject claim.');
      }

      return {
        userId: clerkUserId,
        clerkUserId,
        email: null,
        provider: 'clerk',
        sessionId: typeof payload.sid === 'string' ? payload.sid : '',
        authorizedParty: typeof payload.azp === 'string' ? payload.azp : null,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AppError') {
        throw error;
      }
      throw Errors.unauthenticated('Invalid or expired Clerk session token.');
    }
  }
}

const ROLE_WEIGHT: Record<AdminRole, number> = {
  editor: 1,
  owner: 2,
};

/**
 * Enforces the server-controlled `admins/{clerkUserId}` allowlist and role hierarchy.
 * Any Clerk account without an active allowlist record is rejected with 403 Forbidden.
 */
export class RepositoryAdminAuthorizer implements AdminAuthorizerPort {
  private readonly repo: PortfolioRepositoryPort;

  constructor(repo: PortfolioRepositoryPort) {
    this.repo = repo;
  }

  public async requireAdmin(clerkUserId: string, minimumRole: AdminRole): Promise<AdminRecord> {
    const admin = await this.repo.getAdmin(clerkUserId);
    if (!admin || !admin.active) {
      throw Errors.forbidden('Your account is not authorized to administer this portfolio.');
    }

    if (ROLE_WEIGHT[admin.role] < ROLE_WEIGHT[minimumRole]) {
      throw Errors.forbidden(`This operation requires "${minimumRole}" privileges.`);
    }

    const nowIso = new Date().toISOString();
    await this.repo.touchAdminLastSeen(clerkUserId, nowIso);

    return {
      ...admin,
      lastSeenAt: nowIso,
    };
  }
}

export function extractBearerToken(request: Request): string {
  const header = request.headers.get('authorization');
  if (!header) {
    throw Errors.unauthenticated('Missing Authorization bearer token.');
  }
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  const token = match?.[1];
  if (!token) {
    throw Errors.unauthenticated('Malformed Authorization header; expected "Bearer <token>".');
  }
  return token;
}
