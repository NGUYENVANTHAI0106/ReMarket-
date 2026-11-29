import { copyFileSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const output = resolve('dist');
const bundleRoot = join(output, '_expo', 'static', 'js', 'web');
const fontsRoot = join(output, 'fonts');
const exportedFonts = new Map();
const fontAsset = /"((?:\/assets\/)[^"]*\.(?:ttf|otf|woff2?))"/g;

for (const file of readdirSync(bundleRoot)) {
  if (!file.endsWith('.js')) continue;
  const path = join(bundleRoot, file);
  const source = readFileSync(path, 'utf8');
  const rewritten = source.replace(fontAsset, (_, asset) => {
    if (!exportedFonts.has(asset)) {
      const original = join(output, asset.slice(1));
      const name = asset.slice(asset.lastIndexOf('/') + 1);
      mkdirSync(fontsRoot, { recursive: true });
      copyFileSync(original, join(fontsRoot, name));
      exportedFonts.set(asset, original);
    }
    return JSON.stringify('/fonts/' + asset.slice(asset.lastIndexOf('/') + 1));
  });
  if (rewritten !== source) writeFileSync(path, rewritten);
}

for (const original of exportedFonts.values()) unlinkSync(original);
console.log('Moved ' + exportedFonts.size + ' exported web font(s) to dist/fonts.');
