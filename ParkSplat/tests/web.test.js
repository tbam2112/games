import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from '../tools/stamp.js';

const web = new URL('../web/', import.meta.url), read = f => readFileSync(new URL(f, web), 'utf8');

test('the offline copy is up to date (if not, run: npm run stamp)', () => {
  const { code, next } = build();
  assert.ok(code === next, 'web files changed since the last npm run stamp');
});
test('the page needs nothing from other sites', () => {
  for (const f of ['index.html', 'style.css', 'manifest.webmanifest']) assert.doesNotMatch(read(f), /(src|href|url)\W{1,4}(https?:)?\/\//, f);
});
test('every icon in the manifest exists at its stated size', () => {
  for (const { src, sizes } of JSON.parse(read('manifest.webmanifest')).icons) {
    assert.ok(existsSync(new URL(src, web)), src);
    const png = readFileSync(new URL(src, web));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, sizes);
  }
});
