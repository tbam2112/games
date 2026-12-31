/* Lists every file of the game in web/sw.js, with a version made from their contents. Run: npm run stamp */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = fileURLToPath(new URL('../web/', import.meta.url)), sw = web + 'sw.js';
const skip = f => f === 'sw.js' || f.endsWith('.txt') || f.split('/').pop().startsWith('.');

/* what sw.js says now, and what it should say */
export function build() {
  const files = readdirSync(web, { recursive: true, withFileTypes: true }).filter(f => f.isFile())
    .map(f => relative(web, f.parentPath + '/' + f.name).replaceAll('\\', '/')).filter(f => !skip(f)).sort();
  const code = readFileSync(sw, 'utf8'), list = files.map(f => (f === 'index.html' ? './' : f)); // the page is asked for as "./"
  const body = code.replace(/^const FILES = .*$/m, `const FILES = ${JSON.stringify(list)};`).replace(/^const VERSION = .*$/m, `const VERSION = '';`);
  const hash = createHash('sha256').update(body);
  for (const f of files) hash.update(readFileSync(web + f));
  return { code, next: body.replace(`const VERSION = '';`, `const VERSION = '${hash.digest('hex').slice(0, 12)}';`) };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { code, next } = build();
  if (code !== next) writeFileSync(sw, next);
  console.log(code === next ? 'sw.js is up to date' : 'sw.js updated');
}
