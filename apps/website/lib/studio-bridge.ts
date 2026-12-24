/// <reference path="../types/studio-functions.d.ts" />
import { cert, getApp, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import {
  FirebaseAdminAuthorizer,
  FirebaseAuthTokenVerifier,
  FirestoreRepositoryAdapter,
  HttpWebsiteCacheRevalidator,
  ImgbbMediaStorageAdapter,
  PortfolioService,
  createPortfolioHttpHandler,
  type WebRequestHandler,
} from '@studio/functions';
import { functionsEnvSchema, parseEnv } from '@studio/shared-config';

let cachedBridgeHandler: WebRequestHandler | null = null;

function resolveFirebaseApp(projectId: string) {
  if (getApps().length > 0) {
    return getApp();
  }

  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (serviceAccountJson) {
    const parsed = JSON.parse(serviceAccountJson) as ServiceAccount;
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.projectId || projectId,
    });
  }

  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL?.trim();
  const privateKey = process.env.FIREBASE_PRIVATE_KEY?.trim();
  if (clientEmail && privateKey) {
    return initializeApp({
      credential: cert({
        projectId,
        clientEmail,
        privateKey: privateKey.replace(/\\n/g, '\n'),
      }),
      projectId,
    });
  }

  return initializeApp({ projectId });
}

export function getStudioBridgeHandler(): WebRequestHandler {
  if (cachedBridgeHandler) {
    return cachedBridgeHandler;
  }

  const env = parseEnv('apps/website/studio-bridge', functionsEnvSchema, {
    ...process.env,
    IMGBB_API_KEY:
      process.env.IMGBB_API_KEY && process.env.IMGBB_API_KEY.length >= 16
        ? process.env.IMGBB_API_KEY
        : 'unconfigured-imgbb-placeholder-key',
    REVALIDATION_SECRET:
      process.env.REVALIDATION_SECRET && process.env.REVALIDATION_SECRET.length >= 16
        ? process.env.REVALIDATION_SECRET
        : 'unconfigured-revalidation-secret-placeholder',
    PREVIEW_SECRET:
      process.env.PREVIEW_SECRET && process.env.PREVIEW_SECRET.length >= 16
        ? process.env.PREVIEW_SECRET
        : 'unconfigured-preview-secret-placeholder',
    CONTACT_IP_SALT:
      process.env.CONTACT_IP_SALT && process.env.CONTACT_IP_SALT.length >= 16
        ? process.env.CONTACT_IP_SALT
        : 'unconfigured-contact-ip-salt-placeholder',
  });

  const app = resolveFirebaseApp(env.FIREBASE_PROJECT_ID);
  const db = getFirestore(app);
  const repo = new FirestoreRepositoryAdapter(db);

  const tokenVerifier = new FirebaseAuthTokenVerifier({
    app,
    projectId: env.FIREBASE_PROJECT_ID,
    allowDemoToken: env.APP_ENV !== 'production',
    serverSigningSecret: env.PREVIEW_SECRET,
  });

  const adminAuthorizer = new FirebaseAdminAuthorizer({
    repo,
    allowedAdminEmails: env.ADMIN_EMAILS,
  });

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

  cachedBridgeHandler = createPortfolioHttpHandler({
    service,
    tokenVerifier,
    adminAuthorizer,
    allowedOrigins: [
      ...env.ALLOWED_ORIGINS,
      'https://arpan.page',
      'https://www.arpan.page',
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ],
  });

  return cachedBridgeHandler;
}
