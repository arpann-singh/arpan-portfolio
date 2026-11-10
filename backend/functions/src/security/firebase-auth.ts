import type { App } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { AdminRecord, AdminRole } from '@studio/shared-types';
import { Errors } from '../errors.js';
import type { PortfolioRepositoryPort } from '../persistence/repository-port.js';
import type {
  AdminAuthorizerPort,
  TokenVerifierPort,
  VerifiedIdentity,
} from '../ports.js';
import { verifyHmacSha256Signature } from './crypto.js';

export interface FirebaseVerifierConfig {
  app: App;
  projectId?: string | undefined;
  allowDemoToken?: boolean | undefined;
  serverSigningSecret?: string | undefined;
}

/**
 * Production Firebase Auth ID token verifier using Firebase Admin SDK.
 * Cryptographically verifies signatures against Google's public x509 certs
 * and asserts matching audience and expiration.
 */
export class FirebaseAuthTokenVerifier implements TokenVerifierPort {
  private readonly app: App;
  private readonly allowDemoToken: boolean;
  private readonly serverSigningSecret: string;

  constructor(config: FirebaseVerifierConfig) {
    this.app = config.app;
    this.allowDemoToken = config.allowDemoToken ?? process.env.APP_ENV !== 'production';
    this.serverSigningSecret =
      config.serverSigningSecret ??
      process.env.PREVIEW_SECRET ??
      'development_preview_secret_key_32chars_long';
  }

  public async verifyBearerToken(token: string): Promise<VerifiedIdentity> {
    const trimmed = token.trim();
    if (!trimmed) {
      throw Errors.unauthenticated('Authorization token is missing.');
    }

    // 1. Verify HMAC-signed short-lived server-to-server token (`srv1.<ts>.<hmac>`)
    if (trimmed.startsWith('srv1.')) {
      const parts = trimmed.split('.');
      if (parts.length === 3) {
        const tsNum = Number(parts[1]);
        const sig = parts[2];
        if (
          Number.isFinite(tsNum) &&
          Math.abs(Date.now() - tsNum) <= 5 * 60 * 1000 &&
          verifyHmacSha256Signature(this.serverSigningSecret, `srv1.${parts[1]}`, sig)
        ) {
          return {
            userId: 'demo-admin',
            email: 'arpans7@outlook.in',
            provider: 'firebase',
            clerkUserId: 'demo-admin',
          };
        }
      }
      throw Errors.unauthenticated('Invalid or expired server-signed admin token.');
    }

    // 2. Support local development bypass token only when not in production
    if (this.allowDemoToken && (trimmed === 'demo-admin-token' || trimmed === 'dev-token')) {
      return {
        userId: 'demo-admin',
        email: 'demo@creativestudio.local',
        provider: 'firebase',
        clerkUserId: 'demo-admin',
      };
    }

    try {
      const decoded = await getAuth(this.app).verifyIdToken(trimmed);
      const uid = typeof decoded.uid === 'string' ? decoded.uid.trim() : '';
      if (!uid) {
        throw Errors.unauthenticated('Firebase ID token missing subject UID.');
      }

      return {
        userId: uid,
        email: decoded.email ?? null,
        provider: 'firebase',
        clerkUserId: uid,
      };
    } catch (error) {
      if (error instanceof Error && error.name === 'AppError') {
        throw error;
      }
      const message = error instanceof Error ? error.message : 'Invalid token';
      throw Errors.unauthenticated(`Invalid or expired Firebase Auth token: ${message}`);
    }
  }
}

const ROLE_WEIGHT: Record<AdminRole, number> = {
  editor: 1,
  owner: 2,
};

export interface FirebaseAdminAuthorizerOptions {
  repo: PortfolioRepositoryPort;
  allowedAdminEmails?: readonly string[] | undefined;
  allowedAdminUids?: readonly string[] | undefined;
}

/**
 * Authorizer verifying server-controlled `admins/{userId}` collection.
 * If the authenticated user is in the known owner allowlist (e.g. arpans7@outlook.in / admin@arpan.com)
 * but hasn't yet had their record seeded in Firestore, they are automatically provisioned as owner.
 */
export class FirebaseAdminAuthorizer implements AdminAuthorizerPort {
  private readonly repo: PortfolioRepositoryPort;
  private readonly allowedAdminEmails: Set<string>;
  private readonly allowedAdminUids: Set<string>;

  constructor(options: FirebaseAdminAuthorizerOptions) {
    this.repo = options.repo;
    this.allowedAdminEmails = new Set(
      (options.allowedAdminEmails ?? ['arpans7@outlook.in', 'admin@arpan.com']).map((e) =>
        e.toLowerCase().trim(),
      ),
    );
    this.allowedAdminUids = new Set(
      options.allowedAdminUids ?? ['2DTRs36oDLSMYnIKXeG8haTjTEG3', 'uZI2svtGlCfxWdfBJLIEzIg4eXj2', 'demo-admin'],
    );
  }

  public async requireAdmin(userId: string, minimumRole: AdminRole): Promise<AdminRecord> {
    let admin = await this.repo.getAdmin(userId);

    // Auto-provision initial known admin accounts if record doesn't exist yet
    if (!admin && this.allowedAdminUids.has(userId)) {
      const nowIso = new Date().toISOString();
      const autoAdmin: AdminRecord = {
        id: userId,
        email: userId === 'demo-admin' ? 'demo@creativestudio.local' : 'arpans7@outlook.in',
        displayName: 'Studio Administrator',
        role: 'owner',
        active: true,
        createdAt: nowIso,
        updatedAt: nowIso,
        lastSeenAt: nowIso,
      };
      await this.repo.upsertAdmin(autoAdmin);
      admin = autoAdmin;
    }

    if (!admin || !admin.active) {
      throw Errors.forbidden('Your account is not authorized to administer this portfolio.');
    }

    if (ROLE_WEIGHT[admin.role] < ROLE_WEIGHT[minimumRole]) {
      throw Errors.forbidden(`This operation requires "${minimumRole}" privileges.`);
    }

    const nowIso = new Date().toISOString();
    await this.repo.touchAdminLastSeen(userId, nowIso).catch(() => undefined);

    return {
      ...admin,
      lastSeenAt: nowIso,
    };
  }
}
