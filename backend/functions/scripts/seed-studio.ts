import { parseArgs } from 'node:util';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { seedStudioWorkspace } from '../src/operations/admin-provisioning.js';
import { FirestoreRepositoryAdapter } from '../src/persistence/firestore-adapter.js';

function printUsage(): void {
  console.error(
    [
      'Usage:',
      '  pnpm --filter @studio/functions seed:studio -- \\',
      '    --actor-id <user_xxx> \\',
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
      'actor-id': { type: 'string' },
      'project-id': { type: 'string' },
      help: { type: 'boolean', short: 'h', default: false },
    },
    strict: true,
  });

  if (values.help || !values['actor-id']) {
    printUsage();
    process.exit(values.help ? 0 : 1);
  }

  const app =
    getApps().length > 0
      ? getApp()
      : initializeApp(values['project-id'] ? { projectId: values['project-id'] } : undefined);
  const repo = new FirestoreRepositoryAdapter(getFirestore(app));

  const result = await seedStudioWorkspace(repo, values['actor-id']);
  console.log(JSON.stringify({ status: 'completed', ...result }, null, 2));
}

main().catch((error: unknown) => {
  console.error('[seed:studio] Failed:', error instanceof Error ? error.message : String(error));
  process.exit(1);
});
