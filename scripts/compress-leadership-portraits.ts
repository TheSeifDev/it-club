import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { processContentImage } from '../lib/storage/content-media.ts';

const sourceFile = process.argv[2];
const inputFile = process.argv[3];
if (!sourceFile || !inputFile) throw new Error('Provide reviewed leadership source and private downloaded-input manifests.');
type Person = { slug: string; name: string; role: string; committee: string };
type Input = { slug: string; path?: string; format?: string };
const source = JSON.parse(await readFile(sourceFile, 'utf8')) as Person[];
const inputs = JSON.parse(await readFile(inputFile, 'utf8')) as Input[];
const mime: Record<string, string> = { JPEG: 'image/jpeg', PNG: 'image/png', WEBP: 'image/webp' };
await mkdir('public/people', { recursive: true });
const output: { slug: string; data: { title: string; role: string; committee: string; image?: string } }[] = [];
const failures: { slug: string; error: string }[] = [];
for (const person of source) {
  const data = { title: person.name, role: person.role, committee: person.committee === 'Board' ? 'IT Club' : person.committee, image: undefined as string | undefined };
  const input = inputs.find((item) => item.slug === person.slug && item.path);
  if (input?.path && input.format && mime[input.format]) {
    try {
      const bytes = new Uint8Array(await readFile(input.path));
      const image = await processContentImage(bytes, mime[input.format], { maxWidth: 1000, maxHeight: 1200, maxInputBytes: 12 * 1024 * 1024 });
      const asset = `/people/${person.slug}.webp`;
      await writeFile(`public${asset}`, image.bytes);
      data.image = asset;
      console.log(`${person.slug}: ${image.bytesLength} bytes WebP ${image.width}x${image.height}`);
    } catch (error) {
      failures.push({ slug: person.slug, error: error instanceof Error ? error.message : 'Image processing failed' });
    }
  }
  output.push({ slug: person.slug, data });
}
await writeFile('lib/site-content/leadership-baseline.json', JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ confirmedPeople: output.length, compressedPortraits: output.filter(item => item.data.image).length, missingPortraits: output.filter(item => !item.data.image).length, failures }));
process.exit(0);
