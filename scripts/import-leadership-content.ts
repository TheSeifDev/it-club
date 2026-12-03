import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { query, closeContentPoolForTests } from '../lib/db/content.ts';
import { importSiteSeed } from '../lib/site-content/repository.ts';
import type { SiteContentSeed } from '../lib/site-content/seed.ts';
import type { ContentData } from '../lib/site-content/types.ts';

if (!process.env.CONTENT_DATABASE_URL?.includes('ep-wispy-night-bgq24l7t')) {
  throw new Error('Portrait imports are restricted to the isolated content-studio-preview database.');
}
const input = process.argv[2];
if (!input) throw new Error('Provide the reviewed, compressed leadership manifest JSON path.');
const source = JSON.parse(await readFile(input, 'utf8')) as { slug: string; data: ContentData }[];
const uuid = (key: string) => {
  const hash = createHash('sha256').update(key).digest('hex');
  return `${hash.slice(0, 8)}-${hash.slice(8, 12)}-4${hash.slice(13, 16)}-8${hash.slice(17, 20)}-${hash.slice(20, 32)}`;
};
const seed: SiteContentSeed[] = source.map((person, index) => ({
  id: uuid(`leadership:${person.slug}`), seed_key: `leadership:${person.slug}`,
  kind: 'member', slug: person.slug, status: 'published', sort_order: index,
  featured: false, publish_at: null, unpublish_at: null, revision: 1, data: person.data,
}));
seed.push({
  id: uuid('page:store'), seed_key: 'baseline:page:store', kind: 'page', slug: 'store',
  status: 'published', sort_order: 0, featured: false, publish_at: null, unpublish_at: null, revision: 1,
  data: { title: 'Wear the work.', subtitle: 'IT Club Store', summary: 'One field-ready vest. One club identity. Made for the people who show up, build together, and carry the work into every room.', body: 'The vest is built for the moments members share, create, and represent the team together — seen in the room, on the move, and at the center of the next idea.' },
});
try {
  const owner = await query<{ id: string }>('select id from content_users where role=\'owner\' and enabled=true limit 1');
  if (!owner.rows[0]) throw new Error('An enabled owner is required.');
  const result = await importSiteSeed(seed, owner.rows[0].id);
  console.log(JSON.stringify({ reviewedLeadership: source.length, ...result, environment: 'isolated-preview' }));
} finally { await closeContentPoolForTests(); }
