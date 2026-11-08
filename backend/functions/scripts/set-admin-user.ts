import { parseArgs } from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import { cert, getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { FirestoreRepositoryAdapter } from '../src/persistence/firestore-adapter.js';
import { provisionAdminRecord } from '../src/operations/admin-provisioning.js';

function printUsage(): void {
  console.log(`
Usage:
  pnpm set:user -- --email <email> --password <password> [--name <displayName>]

Example:
  pnpm set:user -- --email arpans7@outlook.in --password mysecurepassword123
`);
}

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
  const { values } = parseArgs({
    args,
    options: {
      email: { type: 'string' },
      password: { type: 'string' },
      name: { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (values.help || !values.email || !values.password) {
    printUsage();
    process.exit(values.help ? 0 : 1);
  }

  if (values.password.length < 6) {
    console.error('Password must be at least 6 characters long.');
    process.exit(1);
  }

  const candidatePaths = [
    process.env.GOOGLE_APPLICATION_CREDENTIALS,
    path.resolve(process.cwd(), 'service-account.json'),
    path.resolve(process.cwd(), 'backend/functions/service-account.json'),
    path.resolve(process.cwd(), '../service-account.json'),
  ].filter((p): p is string => typeof p === 'string' && fs.existsSync(p));

  const credPath = candidatePaths[0];
  if (!credPath) {
    console.error('Error: service-account.json not found in project root or backend/functions.');
    process.exit(1);
  }

  const creds = JSON.parse(fs.readFileSync(credPath, 'utf8'));
  const app = getApps().length > 0 ? getApp() : initializeApp({ credential: cert(creds) });
  const auth = getAuth(app);
  const db = getFirestore(app);

  let userRecord;
  try {
    userRecord = await auth.getUserByEmail(values.email);
    await auth.updateUser(userRecord.uid, {
      password: values.password,
      displayName: values.name ?? userRecord.displayName ?? null,
    });
    console.log(`[Firebase Auth] Updated password for existing user: ${values.email} (UID: ${userRecord.uid})`);
  } catch (err: any) {
    if (err.code === 'auth/user-not-found') {
      userRecord = await auth.createUser({
        email: values.email,
        password: values.password,
        displayName: values.name ?? values.email.split('@')[0] ?? 'Admin',
        emailVerified: true,
      });
      console.log(`[Firebase Auth] Created new user: ${values.email} (UID: ${userRecord.uid})`);
    } else {
      throw err;
    }
  }

  const repo = new FirestoreRepositoryAdapter(db);
  const { record } = await provisionAdminRecord(repo, {
    clerkUserId: userRecord.uid,
    email: values.email,
    displayName: values.name?.trim() ? values.name.trim() : userRecord.displayName ?? null,
    role: 'owner',
    active: true,
  });

  console.log(`[Cloud Firestore] Admin permissions granted (Role: ${record.role})`);
  console.log(`\n🎉 User setup successful!`);
  console.log(`Email:    ${values.email}`);
  console.log(`Password: (set successfully)`);
  console.log(`Role:     Owner (full edit & publish permissions)`);
  console.log(`\nYou can now sign in at http://localhost:8081 with this email & password.`);
}

main().catch((err) => {
  console.error('Setup failed:', err.message || err);
  process.exit(1);
});
