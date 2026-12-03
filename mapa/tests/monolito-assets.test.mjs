import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const root = new URL('../assets/awards/monolito/', import.meta.url);
test('MONOLITO catalogue has 15 unique IDs and 90 RGBA PNGs of the declared dimensions', async () => {
  const catalogue = JSON.parse(await readFile(new URL('catalog.json', root), 'utf8'));
  assert.equal(catalogue.badges.length, 15);
  assert.equal(new Set(catalogue.badges.map(b => b.id)).size, 15);
  assert.deepEqual(catalogue.sizes, [1024, 256, 64]);
  assert.deepEqual(catalogue.states, ['earned', 'locked']);
  for (const { id } of catalogue.badges) {
    assert.match(id, /^[a-z0-9-]+$/);
    for (const size of catalogue.sizes) for (const state of catalogue.states) {
      const image = await readFile(new URL(`assets/${size}/${id}-${state}.png`, root));
      assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
      assert.equal(image.readUInt32BE(16), size);
      assert.equal(image.readUInt32BE(20), size);
      assert.equal(image[25], 6); // RGBA PNG colour type
    }
  }
});
