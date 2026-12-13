import assert from 'node:assert/strict';
import test from 'node:test';
import { attachInput, createInput } from '../game/src/input.js';

function controls(t) {
  const win = new EventTarget();
  const input = createInput();
  const actions = [];
  globalThis.window = win;
  t.after(() => { delete globalThis.window; });
  attachInput(input, new EventTarget(), () => null, (code) => actions.push(code));
  function key(type, code, repeat = false) {
    const event = Object.assign(new Event(type, { cancelable: true }), { code, repeat });
    win.dispatchEvent(event);
    return event.defaultPrevented;
  }
  return { input, actions, win, key };
}

test('pause and restart fire once per press, not on keyboard auto-repeat', (t) => {
  const { key, actions } = controls(t);
  for (const code of ['KeyP', 'KeyR']) {
    key('keydown', code);
    key('keydown', code, true);
    key('keydown', code, true);
    key('keyup', code);
    key('keydown', code);
    key('keyup', code);
  }
  assert.deepEqual(actions, ['KeyP', 'KeyP', 'KeyR', 'KeyR']);
});

test('a held direction or boost stays active until its last key is released', (t) => {
  const { key, input } = controls(t);
  for (const [action, a, b] of [
    ['up', 'KeyW', 'ArrowUp'], ['down', 'KeyS', 'ArrowDown'],
    ['left', 'KeyA', 'ArrowLeft'], ['right', 'KeyD', 'ArrowRight'],
    ['boost', 'ShiftLeft', 'ShiftRight'],
  ]) {
    for (const [first, second] of [[a, b], [b, a]]) {
      key('keydown', first);
      key('keydown', second);
      key('keyup', first);
      assert.ok(input[action], second + ' is still down');
      key('keyup', second);
      assert.equal(input[action], false);
    }
  }
});

test('holding a control still suppresses defaults; blur forgets all held keys', (t) => {
  const { key, input, win } = controls(t);
  for (const code of ['ArrowLeft', 'KeyA', 'KeyE', 'ShiftLeft']) {
    assert.equal(key('keydown', code), true);
    assert.equal(key('keydown', code, true), true);
  }
  assert.ok(input.left && input.scan && input.boost);
  win.dispatchEvent(new Event('blur'));
  key('keyup', 'ArrowLeft');
  assert.ok(!input.left && !input.scan && !input.boost);
});
