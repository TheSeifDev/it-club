import { randomUUID } from "node:crypto";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

export class ContentStorageUnavailableError extends Error {
  constructor() { super("Configure Cloudflare R2 before uploading content images."); }
}

export function hasContentMediaConfiguration(): boolean {
  return Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_BUCKET && process.env.R2_PUBLIC_BASE_URL);
}

/** Server-only public editorial images. Credentials never leave the Next.js backend. */
export async function uploadPublicContentImage(bytes: Uint8Array, contentType: string, extension: string): Promise<string> {
  if (!hasContentMediaConfiguration()) throw new ContentStorageUnavailableError();
  const base = new URL(process.env.R2_PUBLIC_BASE_URL!);
  if (base.protocol !== "https:" || base.username || base.password || base.search || base.hash) throw new ContentStorageUnavailableError();
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  });
  const key = `content/${randomUUID()}.${extension}`;
  try {
    await client.send(new PutObjectCommand({ Bucket: process.env.R2_BUCKET!, Key: key, Body: bytes, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }));
    return `${base.toString().replace(/\/$/, "")}/${key}`;
  } finally { client.destroy(); }
}
