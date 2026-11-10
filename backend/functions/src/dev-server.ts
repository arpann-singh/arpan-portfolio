import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { functionsEnvSchema, parseEnv } from '@studio/shared-config';
import { createFirebaseHttpsBridge } from './http/firebase-bridge.js';
import { createPortfolioHttpHandler } from './http/router.js';
import { ImgbbMediaStorageAdapter } from './media/imgbb-adapter.js';
import { FirestoreRepositoryAdapter } from './persistence/firestore-adapter.js';
import { InMemoryRepositoryAdapter } from './persistence/memory-adapter.js';
import { seedStudioWorkspace } from './operations/admin-provisioning.js';
import { FirebaseAuthTokenVerifier, FirebaseAdminAuthorizer } from './security/firebase-auth.js';
import { PortfolioService } from './services/portfolio-service.js';
import { HttpWebsiteCacheRevalidator } from './webhooks/revalidator.js';

const envFileCandidates = [
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), 'backend/functions/.env'),
  path.resolve(process.cwd(), '../backend/functions/.env'),
];
for (const envFile of envFileCandidates) {
  if (fs.existsSync(envFile) && typeof (process as any).loadEnvFile === 'function') {
    try {
      (process as any).loadEnvFile(envFile);
    } catch {
      // ignore
    }
  }
}

// Development defaults
process.env.APP_ENV ??= 'development';
process.env.AUTH_PROVIDER ??= 'firebase';
process.env.FIREBASE_PROJECT_ID ??= 'portfolio-arpan';
process.env.IMGBB_API_KEY ??= 'dev_placeholder_imgbb_key_replace_with_real';
process.env.REVALIDATION_SECRET ??= 'development_revalidation_secret_key_32chars_long';
process.env.PREVIEW_SECRET ??= 'development_preview_secret_key_32chars_long';
process.env.CONTACT_IP_SALT ??= 'development_contact_ip_salt_key_32chars_long';
process.env.WEBSITE_URL ??= 'http://localhost:3000';
process.env.ALLOWED_ORIGINS ??= 'http://localhost:3000,http://localhost:8081';

const PORT = parseInt(process.env.PORT || '5001', 10);
const env = parseEnv('backend/functions', functionsEnvSchema, process.env);

const candidatePaths = [
  process.env.GOOGLE_APPLICATION_CREDENTIALS,
  path.resolve(process.cwd(), 'service-account.json'),
  path.resolve(process.cwd(), 'firebase-service-account.json'),
  path.resolve(process.cwd(), 'backend/functions/service-account.json'),
  path.resolve(process.cwd(), '../service-account.json'),
].filter((p): p is string => typeof p === 'string' && fs.existsSync(p));

let app;
let repo;

const credPath = candidatePaths[0];
if (credPath) {
  try {
    const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'));
    app = getApps().length > 0 ? getApp() : initializeApp({
      credential: cert(creds),
      projectId: env.FIREBASE_PROJECT_ID,
    });
    const db = getFirestore(app);
    repo = new FirestoreRepositoryAdapter(db);
    console.log(`[dev-server] Connected to live Cloud Firestore (${env.FIREBASE_PROJECT_ID}) using ${credPath}!`);
  } catch (err) {
    console.warn(`[dev-server] Service account error: ${err}. Falling back to in-memory store.`);
    app = getApps().length > 0 ? getApp() : initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
    const memoryRepo = new InMemoryRepositoryAdapter();
    void seedStudioWorkspace(memoryRepo, 'demo-admin');
    repo = memoryRepo;
  }
} else {
  console.log(`[dev-server] No service-account.json found.`);
  console.log(`[dev-server] Using in-memory Firestore cache (seeded with default studio content).`);
  console.log(`[dev-server] (To connect to live Firestore on ${env.FIREBASE_PROJECT_ID}, place service-account.json in the project root).`);
  app = getApps().length > 0 ? getApp() : initializeApp({ projectId: env.FIREBASE_PROJECT_ID });
  const memoryRepo = new InMemoryRepositoryAdapter();
  void seedStudioWorkspace(memoryRepo, 'demo-admin');
  repo = memoryRepo;
}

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
  apiKey: env.IMGBB_API_KEY || 'mock_dev_imgbb_key',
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

const router = createPortfolioHttpHandler({
  service,
  tokenVerifier,
  adminAuthorizer,
  allowedOrigins: [
    'https://arpan.page',
    'https://www.arpan.page',
    'http://localhost:3000',
    'http://localhost:8081',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:8081',
  ],
});

const bridge = createFirebaseHttpsBridge(() => router);

const server = http.createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on('data', (chunk) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });

  req.on('end', () => {
    (req as any).rawBody = Buffer.concat(chunks);

    // Normalize Cloud Functions path prefix if requested
    const rawUrl = req.url || '/';
    if (rawUrl.startsWith(`/${env.FIREBASE_PROJECT_ID}/us-central1/api`)) {
      req.url = rawUrl.replace(`/${env.FIREBASE_PROJECT_ID}/us-central1/api`, '');
    } else if (rawUrl.startsWith('/api')) {
      req.url = rawUrl.replace('/api', '');
    }
    if (!req.url || req.url === '') {
      req.url = '/';
    }

    // Pass to Firebase bridge
    bridge(req as any, res as any).catch((err) => {
      console.error('[dev-server] Request error:', err);
      if (!res.headersSent) {
        res.statusCode = 500;
        res.end(JSON.stringify({ error: 'Internal Server Error' }));
      }
    });
  });

  req.on('error', (err) => {
    console.error('[dev-server] Socket error:', err);
    if (!res.headersSent) {
      res.statusCode = 400;
      res.end(JSON.stringify({ error: 'Bad Request' }));
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[dev-server] Creative Studio Backend API running at:`);
  console.log(`  http://localhost:${PORT}/${env.FIREBASE_PROJECT_ID}/us-central1/api`);
  console.log(`  http://localhost:${PORT}/api`);
  console.log(`  Health: http://localhost:${PORT}/health`);
  console.log(`  Auth: Firebase Auth (${env.FIREBASE_PROJECT_ID})`);
  console.log(`  Media: ImgBB Adapter (Key: ${env.IMGBB_API_KEY ? 'Configured' : 'Dev Mode'})`);
});
