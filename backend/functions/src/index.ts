import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { onRequest } from 'firebase-functions/v2/https';
import { functionsEnvSchema, parseEnv } from '@studio/shared-config';
import { createFirebaseHttpsBridge, type WebRequestHandler } from './http/firebase-bridge.js';
import { createPortfolioHttpHandler } from './http/router.js';
import { ImgbbMediaStorageAdapter } from './media/imgbb-adapter.js';
import { FirestoreRepositoryAdapter } from './persistence/firestore-adapter.js';
import { ClerkSdkTokenVerifier, RepositoryAdminAuthorizer } from './security/clerk-auth.js';
import { FirebaseAuthTokenVerifier, FirebaseAdminAuthorizer } from './security/firebase-auth.js';
import { PortfolioService } from './services/portfolio-service.js';
import { HttpWebsiteCacheRevalidator } from './webhooks/revalidator.js';

export * from './ports.js';
export * from './errors.js';
export * from './security/crypto.js';
export * from './security/clerk-auth.js';
export * from './security/firebase-auth.js';
export * from './persistence/repository-port.js';
export * from './persistence/firestore-adapter.js';
export * from './persistence/memory-adapter.js';
export * from './media/image-inspector.js';
export * from './media/imgbb-adapter.js';
export * from './media/usage-tracker.js';
export * from './webhooks/revalidator.js';
export * from './operations/admin-provisioning.js';
export * from './services/portfolio-service.js';
export * from './http/router.js';
export * from './http/firebase-bridge.js';

let cachedRuntimeHandler: WebRequestHandler | null = null;

/**
 * Lazily initializes Firebase Admin, parses runtime environment secrets, and wires
 * the production hexagonal adapters on first invocation.
 *
 * Lazy initialization is critical for Firebase Cloud Functions v2 because the Firebase CLI
 * imports `lib/index.js` locally during deployment discovery before Cloud Secret Manager
 * secrets (`CLERK_SECRET_KEY`, `IMGBB_API_KEY`, etc.) are injected into `process.env`.
 */
export function getProductionHttpHandler(): WebRequestHandler {
  if (cachedRuntimeHandler) {
    return cachedRuntimeHandler;
  }

  const env = parseEnv('backend/functions', functionsEnvSchema, process.env);
  const app = getApps().length > 0 ? getApp() : initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  const db = getFirestore(app);

  const repo = new FirestoreRepositoryAdapter(db);
  const tokenVerifier =
    env.AUTH_PROVIDER === 'firebase' || !env.CLERK_SECRET_KEY
      ? new FirebaseAuthTokenVerifier({
          app,
          projectId: env.FIREBASE_PROJECT_ID,
          allowDemoToken: env.APP_ENV !== 'production',
          serverSigningSecret: env.PREVIEW_SECRET,
        })
      : new ClerkSdkTokenVerifier({
          secretKey: env.CLERK_SECRET_KEY,
          jwtKey: env.CLERK_JWT_KEY,
          authorizedParties: env.CLERK_AUTHORIZED_PARTIES,
        });

  const adminAuthorizer =
    env.AUTH_PROVIDER === 'firebase' || !env.CLERK_SECRET_KEY
      ? new FirebaseAdminAuthorizer({ repo, allowedAdminEmails: env.ADMIN_EMAILS })
      : new RepositoryAdminAuthorizer(repo);
  const mediaStorage = new ImgbbMediaStorageAdapter({
    apiKey: env.IMGBB_API_KEY,
  });
  const revalidator = new HttpWebsiteCacheRevalidator({
    websiteUrl: env.WEBSITE_URL,
    revalidationSecret: env.REVALIDATION_SECRET,
  });

  const service = new PortfolioService({
    repo,
    mediaStorage,
    revalidator,
    config: {
      previewSecret: env.PREVIEW_SECRET,
      contactIpSalt: env.CONTACT_IP_SALT,
      websiteUrl: env.WEBSITE_URL,
    },
  });

  cachedRuntimeHandler = createPortfolioHttpHandler({
    service,
    tokenVerifier,
    adminAuthorizer,
    allowedOrigins: env.ALLOWED_ORIGINS,
  });

  return cachedRuntimeHandler;
}

/**
 * Unified Firebase Cloud Functions v2 HTTP API (`/public/*`, `/admin/*`, `/health`).
 */
export const api = onRequest(
  {
    region: 'us-central1',
    cors: false,
    maxInstances: 10,
    memory: '512MiB',
    timeoutSeconds: 60,
    secrets: [
      'CLERK_SECRET_KEY',
      'IMGBB_API_KEY',
      'REVALIDATION_SECRET',
      'PREVIEW_SECRET',
      'CONTACT_IP_SALT',
    ],
  },
  createFirebaseHttpsBridge(getProductionHttpHandler),
);
