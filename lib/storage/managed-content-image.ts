import { readFile, realpath } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import { canAccessContent, type ContentActor } from '../auth/content-access.ts';
import { query } from '../db/content.ts';
import { detectContentImageMime, MAX_OUTPUT_BYTES } from './content-media.ts';

const MEDIA_PATH = /^\/api\/content-media\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})$/i;
const STATIC_PATH = /^\/(?:people\/sheet-[a-f0-9]{14}|media\/people\/[a-z0-9-]+)\.webp$/;

export async function managedContentImageIssue(image: string | undefined, actor: ContentActor): Promise<string | null> {
  if (!image) return null;
  const media = image.match(MEDIA_PATH);
  if (media) {
    const result = await query<{ content_kind: Parameters<typeof canAccessContent>[1]; content_slug: string | null }>(
      'select content_kind,content_slug from content_media where id=$1 and mime=\'image/webp\' and byte_size <= $2 limit 1',
      [media[1], MAX_OUTPUT_BYTES],
    );
    const row = result.rows[0];
    return row && canAccessContent(actor, row.content_kind, row.content_slug ?? undefined) ? null : 'Choose an image uploaded within your permitted content area.';
  }
  if (STATIC_PATH.test(image)) {
    try {
      const root = await realpath(resolve(process.cwd(), 'public'));
      const path = await realpath(resolve(root, image.slice(1)));
      if (!path.startsWith(root + sep)) return 'Invalid image path.';
      const bytes = new Uint8Array(await readFile(path));
      if (bytes.byteLength <= MAX_OUTPUT_BYTES && detectContentImageMime(bytes) === 'image/webp') return null;
    } catch { /* Missing/unapproved assets are rejected instead of saving a broken reference. */ }
  }
  return 'Upload this image first. Only verified WebP images of 250 KiB or less can be saved.';
}
