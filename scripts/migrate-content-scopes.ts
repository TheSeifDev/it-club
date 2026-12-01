import { readFile } from 'node:fs/promises';
import { withContentTransaction } from '../lib/db/content.ts';

const connection = process.env.CONTENT_DATABASE_URL ?? '';
if (!connection) throw new Error('CONTENT_DATABASE_URL is required.');
if (!process.argv.includes('--production-approved') && !connection.includes('ep-wispy-night-bgq24l7t')) {
  throw new Error('This rollout targets the isolated content-studio-preview branch. Explicit production approval is required for another database.');
}
const migrations = ['003_departments.sql', '004_content_media.sql'];
await withContentTransaction(async (client) => {
  for (const name of migrations) {
    const sql = await readFile(new URL(`../migrations/content/${name}`, import.meta.url), 'utf8');
    await client.query(sql);
    console.log(`Applied additive content migration: ${name}`);
  }
});
console.log('Department/media schema ready. No content or credentials changed.');
process.exit(0);
