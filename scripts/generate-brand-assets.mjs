import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

// The reviewed SVG is the source of truth. This only exports it; it does not
// trace or regenerate the design, request remote images, or change its colors.
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const publicDir = join(root, 'public');
const brandDir = join(publicDir, 'brand');
const iconsDir = join(publicDir, 'icons');
const background = '#F5F8FC';
const logo = await readFile(join(brandDir, 'logo.svg'), 'utf8');
const artwork = logo.replace(/^[\s\S]*?<svg\b[^>]*>/, '').replace(/<\/svg>\s*$/, '');

await Promise.all([mkdir(brandDir, { recursive: true }), mkdir(iconsDir, { recursive: true })]);

function paddedLogo(scale = 1, rounded = false) {
  const inset = (1000 - 1000 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" fill="none"><rect width="1000" height="1000"${rounded ? ' rx="180"' : ''} fill="${background}"/><g transform="translate(${inset} ${inset}) scale(${scale})">${artwork}</g></svg>\n`;
}

async function png(svg, size, opaque = false) {
  const image = sharp(Buffer.from(svg), { density: 288 }).resize(size, size);
  if (opaque) image.removeAlpha();
  return image.png({ compressionLevel: 9 }).toBuffer();
}

for (const size of [64, 128, 256, 512, 1024]) {
  const buffer = await png(logo, size);
  await writeFile(join(brandDir, `logo-${size}.png`), buffer);
  await sharp(buffer).webp({ lossless: true, effort: 6 }).toFile(join(brandDir, `logo-${size}.webp`));
}

// A pale surface keeps the unchanged teal mark legible on both light and dark
// browser chrome. Large PNG logos retain their fully transparent background.
const favicon = paddedLogo(1, true);
await writeFile(join(publicDir, 'favicon.svg'), favicon);
const faviconImages = [];
for (const size of [16, 32, 48]) {
  const buffer = await png(favicon, size);
  faviconImages.push({ size, buffer });
  if (size !== 48) await writeFile(join(iconsDir, `favicon-${size}.png`), buffer);
}

// ICO directory with three lossless PNG frames, supported by current browsers
// and Windows, so creating the compatibility icon needs no extra image library.
const icoHeader = Buffer.alloc(6 + faviconImages.length * 16);
icoHeader.writeUInt16LE(1, 2);
icoHeader.writeUInt16LE(faviconImages.length, 4);
let offset = icoHeader.length;
faviconImages.forEach(({ size, buffer }, index) => {
  const entry = 6 + index * 16;
  icoHeader[entry] = size;
  icoHeader[entry + 1] = size;
  icoHeader.writeUInt16LE(1, entry + 4);
  icoHeader.writeUInt16LE(32, entry + 6);
  icoHeader.writeUInt32LE(buffer.length, entry + 8);
  icoHeader.writeUInt32LE(offset, entry + 12);
  offset += buffer.length;
});
await writeFile(join(publicDir, 'favicon.ico'), Buffer.concat([icoHeader, ...faviconImages.map(image => image.buffer)]));

await writeFile(join(publicDir, 'apple-touch-icon.png'), await png(paddedLogo(0.86), 180, true));
for (const size of [192, 512]) {
  const normal = await png(paddedLogo(0.9), size, true);
  const maskable = await png(paddedLogo(0.68), size, true);
  await writeFile(join(iconsDir, `hope-${size}.png`), normal);
  // Keep old URLs useful for existing installations; the manifest uses the new
  // hope-* names so clients see a different icon URL after the branding update.
  // The old 512px URL was specifically advertised as maskable.
  await writeFile(join(iconsDir, `icon-${size}.png`), size === 512 ? maskable : normal);
  // The actual colored silhouette fits inside the central 80%-diameter circle,
  // including the sun and the lower corners, rather than only an 80% square.
  await writeFile(join(iconsDir, `hope-maskable-${size}.png`), maskable);
}

if (!process.argv.includes('--skip-social')) {
  // Sharp's Pango renderer shapes Persian with the same locally hosted font as
  // the website. No browser, network font, or image-generation call is needed.
  const fontfile = join(root, 'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2');
  const layers = [{ input: await png(logo, 280), left: 840, top: 175 }];
  for (const { text, font, color, top } of [
    { text: 'آموزش آزاد و رایگان', font: 'Vazirmatn 24', color: '#526974', top: 205 },
    { text: 'دانشی برای ساختن', font: 'Vazirmatn Bold 64', color: '#163D3B', top: 259 },
    { text: 'دوره جامع کارآفرینی', font: 'Vazirmatn 32', color: '#526974', top: 350 },
  ]) {
    const { data, info } = await sharp({ text: { text: `<span foreground="${color}">${text}</span>`, font, fontfile, rgba: true, dpi: 72 } })
      .png().toBuffer({ resolveWithObject: true });
    if (info.width > 696) throw new Error('Social-card text exceeds the reviewed layout.');
    layers.push({ input: data, left: 776 - info.width, top });
  }
  layers.push({ input: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="76" height="6"><rect width="76" height="6" rx="3" fill="#F0A537"/></svg>'), left: 700, top: 410 });
  await sharp({ create: { width: 1200, height: 630, channels: 3, background } })
    .composite(layers).removeAlpha().png({ compressionLevel: 9 })
    .toFile(join(brandDir, 'social-card.png'));
}

console.log('Exported the approved entrepreneurship-and-hope brand assets.');
