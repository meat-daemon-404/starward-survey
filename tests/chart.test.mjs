import assert from 'node:assert/strict';
import test from 'node:test';
import { chart, courseAt } from '../game/src/chart.js';
import { createWorld } from '../game/src/world.js';

test('a click on the drawn port or planet maps back to its sector position', () => {
  for (const seed of [1, 42, 2026]) {
    const state = createWorld(seed);
    for (const point of [state.port, ...state.planets]) {
      for (const camera of [{ x: 0, y: 0 }, { x: 1060, y: 710 }]) {
        const target = courseAt(chart.screenX(point.x), chart.screenY(point.y), camera);
        assert.ok(Math.abs(target.x - point.x) < 1e-8);
        assert.ok(Math.abs(target.y - point.y) < 1e-8);
      }
    }
  }
});

test('chart labels and padding are not flight destinations', () => {
  const camera = { x: 1060, y: 710 };
  assert.equal(courseAt(chart.x + 30, chart.y + 12, camera), null);
  assert.equal(courseAt(chart.x + 2, chart.y + 60, camera), null);
});

test('clicks in the main view still use the camera offset', () => {
  assert.deepEqual(courseAt(500, 300, { x: 1060, y: 710 }), { x: 1560, y: 1010 });
});
