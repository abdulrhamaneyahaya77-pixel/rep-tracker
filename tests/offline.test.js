import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

test('hors ligne : tous les fichiers de l\'application sont dans la liste du service worker', () => {
  const root = new URL('..', import.meta.url);
  const list = readFileSync(new URL('sw.js', root), 'utf8');
  for (const folder of ['js', 'css', 'icons', 'vendor']) {
    for (const entry of readdirSync(new URL(folder, root), { recursive: true, withFileTypes: true })) {
      if (!entry.isFile() || entry.name.startsWith('LICENSE')) continue;
      assert.ok(list.includes(`/${entry.name}'`), `${entry.name} manque dans sw.js`);
    }
  }
});
