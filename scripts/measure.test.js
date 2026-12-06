// Run: node scripts/measure.test.js
const assert = require('node:assert');
const r = require('./measure.js');

assert.deepStrictEqual(r.parse('#fff'), [255, 255, 255, 1]);
assert.deepStrictEqual(r.parse('#1F2A36'), [31, 42, 54, 1]);
assert.deepStrictEqual(r.parse('rgba(10, 20, 30, 0.5)'), [10, 20, 30, 0.5]);
assert.deepStrictEqual(r.parse('rgb(10 20 30 / 50%)'), [10, 20, 30, 0.5]);
assert.strictEqual(r.parse('transparent'), null);

assert.strictEqual(Math.round(r.contrast([0, 0, 0], [255, 255, 255])), 21);
assert.strictEqual(r.contrast([9, 9, 9], [9, 9, 9]), 1);

const roles = { c60: [243, 238, 230], c30: [31, 42, 54], c10: [228, 87, 46] };
assert.strictEqual(r.nearest([240, 240, 240], roles), 'c60');
assert.strictEqual(r.nearest([20, 30, 40], roles), 'c30');
assert.strictEqual(r.nearest([250, 80, 40], roles), 'c10');

assert.strictEqual(r.verdict({ c60: 60, c30: 30, c10: 10 }).ok, true);
assert.strictEqual(r.verdict({ c60: 58, c30: 36, c10: 6 }).ok, true);
const bad = r.verdict({ c60: 99, c30: 0, c10: 1 });
assert.strictEqual(bad.ok, false);
assert.strictEqual(bad.notes.length, 3);

const rep = r.contrastReport(roles);
assert.strictEqual(rep.length, 4);
assert.ok(rep[0].aa, 'dark text on light page must pass AA');

console.log('measure.js: all checks passed');
console.table(rep);
