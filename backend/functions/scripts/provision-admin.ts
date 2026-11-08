import { parseArgs } from 'node:util';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { ADMIN_ROLES } from '@studio/shared-types';
import { provisionAdminRecord } from '../src/operations/admin-provisioning.js';
import { FirestoreRepositoryAdapter } from '../src/persistence/firestore-adapter.js';

function printUsage(): void {
  console.error(
    [
      'Usage:',
      '  pnpm --filter @studio/functions provision:admin -- \\',
      '    --clerk-user-id <user_xxx> \\',
      '    --email <you@example.com> \\',
      '    [--role owner|editor] \\',
      '    [--name "Your Name"] \\',
      '    [--inactive] \\',
      '    [--project-id <firebase-project-id>]',
    ].join('\n'),
  );
}

async function main(): Promise<void> {
  const rawArgs = process.argv.slice(2);
  const args = rawArgs[0] === '--' ? rawArgs.slice(1) : rawArgs;
  const { values } = parseArgs({
    args,
    options: {
      'clerk-user-id': { type: 'string' },
      email: { type: 'string' },
      role: { type: 'string' },
      name: { type: 'string' },
      inactive: { type: 'boolean', default: false },
      'project-id': { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (values.help || !values['clerk-user-id'] || !values.email) {
    printUsage();
    process.exit(values.help ? 0 : 1);
  }

  const rawRole = values.role ?? 'owner';
  if (!(ADMIN_ROLES as readonly string[]).includes(rawRole)) {
    console.error(`Invalid --role "${rawRole}". Expected one of: ${ADMIN_ROLES.join(', ')}.`);
    process.exit(1);
  }

  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp(values['project-id'] ? { projectId: values['project-id'] } : undefined);
  const repo = new FirestoreRepositoryAdapter(getFirestore(app));

  const { record, created } = await provisionAdminRecord(repo, {
    clerkUserId: values['clerk-user-id'],
    email: values.email,
    displayName: values.name?.trim() ? values.name.trim() : null,
    role: rawRole as (typeof ADMIN_ROLES)[number],
    active: !values.inactive,
  });

  console.log(
    JSON.stringify(
      {
        status: created ? 'created' : 'updated',
        admin: record,
      },
      null,
      2,
    ),
  );
}

main().catch((error: unknown) => {
  console.error(
    '[provision:admin] Failed:',
    error instanceof Error ? error.message : String(error),
  );
  process.exit(1);
});
