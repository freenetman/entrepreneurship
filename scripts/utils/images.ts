import mammoth from 'mammoth';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Extract only images belonging to the two public learning documents.
export const convertImage = mammoth.images.imgElement(async image => {
  const buffer = await image.read();
  const extensions: Record<string, string> = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/svg+xml': 'svg' };
  const extension = extensions[image.contentType];
  if (!extension) throw new Error(`Unsupported source image: ${image.contentType}`);
  const name = `${createHash('sha256').update(buffer).digest('hex')}.${extension}`;
  const directory = join(process.cwd(), 'public', 'content-images');
  mkdirSync(directory, { recursive: true });
  writeFileSync(join(directory, name), buffer);
  return { src: `/content-images/${name}` };
});
