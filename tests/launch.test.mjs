import assert from 'node:assert/strict';
import test from 'node:test';

// Exercise the actual event handlers, camera and canvas drawing without a browser.
test('launch, navigate, pause and restart from the game entry point', async (t) => {
  const canvas = new EventTarget();
  const win = new EventTarget();
  let frame;
  let marker;
  const noop = () => {};
  const gradient = () => ({ addColorStop: noop });
  const ctx = new Proxy({
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    arc(x, y) {
      if (this.strokeStyle === 'rgba(255, 212, 121, 0.9)') marker = [x, y];
    },
  }, { get: (obj, key) => obj[key] ?? noop });
  Object.assign(canvas, {
    width: 1280, height: 800,
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 10, top: 20, width: 640, height: 400 }),
  });
  win.location = { search: '' };
  globalThis.window = win;
  globalThis.document = { getElementById: () => canvas };
  globalThis.requestAnimationFrame = (cb) => { frame = cb; };
  t.after(() => {
    delete globalThis.window;
    delete globalThis.document;
    delete globalThis.requestAnimationFrame;
  });
  await import('../game/src/main.js');
  const key = (code) => win.dispatchEvent(Object.assign(new Event('keydown'), { code }));
  const click = (x, y) => {
    canvas.dispatchEvent(Object.assign(new Event('mousedown'), {
      clientX: 10 + x / 2, clientY: 20 + y / 2,
    }));
    canvas.dispatchEvent(new Event('click'));
  };
  const now = performance.now();
  const draw = () => {
    marker = null;
    frame(now);
    return marker;
  };
  assert.equal(win.__gameState().status, 'title');
  click(640, 605);
  assert.equal(win.__gameState().status, 'playing');
  assert.equal(draw(), null, 'launch click must not steer');
  click(126, 713);
  assert.deepEqual(draw(), [1700, 1200], 'star chart center is the port');
  key('KeyP');
  click(500, 300);
  assert.deepEqual(draw(), [1700, 1200], 'paused clicks leave the course alone');
  key('KeyR');
  assert.equal(draw(), null, 'a fresh game must not inherit the old course');
  click(500, 300);
  assert.deepEqual(draw(), [1560, 1010], 'regular clicks use camera offsets');
});
