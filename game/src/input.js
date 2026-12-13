// STARWARD SURVEY — keyboard + mouse input.
// Keeps one live input object; the simulation reads it every frame.
// Clicking the star chart sets a heading waypoint (converted to world
// coordinates by main.js, which owns the camera).

export function createInput() {
  return {
    up: false, down: false, left: false, right: false,
    boost: false, scan: false,
    waypoint: null, // { x, y } in world coordinates, or null
    _keys: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost',
  KeyE: 'scan',
};

export function attachInput(input, canvas, toWorld, onAction) {
  function key(e, down) {
    const name = KEYMAP[e.code];
    if (name) {
      if (down) input._keys.add(e.code);
      else input._keys.delete(e.code);
      // Releasing W must not stop flight while ArrowUp is still held.
      input[name] = down || [...input._keys].some((code) => KEYMAP[code] === name);
      e.preventDefault();
    }
    // Pause and restart are single presses, not continuous controls.
    if (down && !e.repeat) onAction(e.code);
  }
  window.addEventListener('keydown', (e) => key(e, true));
  window.addEventListener('keyup', (e) => key(e, false));
  window.addEventListener('blur', () => {
    input.up = input.down = input.left = input.right = false;
    input.boost = input.scan = false;
    input._keys.clear();
  });
  canvas.addEventListener('mousedown', (e) => {
    const rect = canvas.getBoundingClientRect();
    const sx = (e.clientX - rect.left) * (canvas.width / rect.width);
    const sy = (e.clientY - rect.top) * (canvas.height / rect.height);
    const target = toWorld(sx, sy);
    if (target) input.waypoint = target;
  });
  // Clicking anywhere also counts as the "start" gesture for audio unlock.
  canvas.addEventListener('click', () => onAction('click'));
}
