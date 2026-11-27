import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCALES_DIR = path.resolve(__dirname, '../src/i18n/locales');

function flattenKeys(obj, prefix = '') {
  const out = {};
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      Object.assign(out, flattenKeys(v, key));
    } else {
      out[key] = v;
    }
  }
  return out;
}

async function main() {
  const langs = ['en', 'hi', 'kn'];
  const maps = {};
  for (const lang of langs) {
    const content = JSON.parse(await fs.readFile(path.join(LOCALES_DIR, `${lang}.json`), 'utf8'));
    maps[lang] = flattenKeys(content);
  }

  const baseKeys = Object.keys(maps.en).sort();
  let hasErrors = false;

  for (const lang of ['hi', 'kn']) {
    const keys = Object.keys(maps[lang]).sort();
    const missing = baseKeys.filter((k) => !(k in maps[lang]));
    const extra = keys.filter((k) => !(k in maps.en));
    const empty = keys.filter((k) => String(maps[lang][k] ?? '').trim() === '');

    if (missing.length || extra.length || empty.length) {
      hasErrors = true;
      console.error(`Locale "${lang}" parity error:`, { missing, extra, empty });
    } else {
      console.log(`PASS: Locale "${lang}" matches all ${baseKeys.length} keys with non-empty translations.`);
    }
  }

  if (hasErrors) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
