import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import sharp from 'sharp';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import { loadSource } from './load-source.mjs';

const requireModule = createRequire(import.meta.url);
const { STARTUP_IMAGES, PWA_BACKGROUND } = loadSource('lib/pwa/config');
const { OfflineDocument } = loadSource('components/pwa/offline-document');
const output = 'public/pwa';
await fs.mkdir(output, { recursive: true });
const logo = await fs.readFile('src/app/icon.svg');
const icon = (size) => sharp(logo).resize(size, size).flatten({ background: '#07886a' }).png();
await Promise.all([180, 192, 512].map((size) => icon(size).toFile(`${output}/icon-${size}.png`)));
const maskable = await sharp({ create: { width: 512, height: 512, channels: 3, background: '#07886a' } })
  .composite([{ input: await icon(320).toBuffer(), gravity: 'centre' }]).png().toBuffer();
await sharp(maskable).flatten({ background: '#07886a' }).png().toFile(`${output}/icon-maskable-512.png`);
await Promise.all(STARTUP_IMAGES.map(async ({ url, width, height, ratio }) => {
  await sharp({ create: { width, height, channels: 3, background: PWA_BACKGROUND } })
    .composite([{ input: await sharp(logo).resize(80 * ratio).png().toBuffer(), gravity: 'centre' }])
    .png().toFile(path.join('public', url));
}));
const html = '<!DOCTYPE html>' + renderToStaticMarkup(React.createElement(OfflineDocument));
await fs.writeFile(`${output}/offline.html`, html);
const config = requireModule('../tailwind.config.js');
const css = await postcss([tailwind({ ...config, content: [{ raw: html, extension: 'html' }] })])
  .process(await fs.readFile('src/app/globals.css', 'utf8'), { from: 'src/app/globals.css' });
await fs.writeFile(`${output}/offline.css`, css.css);
const worker = await fs.readFile('scripts/service-worker.js', 'utf8');
const version = createHash('sha256').update(worker).update(html).update(css.css).update(await fs.readFile(`${output}/icon-192.png`)).digest('hex').slice(0, 12);
await fs.writeFile('public/sw.js', worker.replace('__VERSION__', version));
console.log(`Generated icons, ${STARTUP_IMAGES.length} splash images, offline page and worker ${version}.`);
