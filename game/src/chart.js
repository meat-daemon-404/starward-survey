// Keep pointer hit testing in the same coordinate system as the drawn chart.
import { CONFIG as C } from './config.js';

const width = 220;
const height = 156;
const x = 16;
const y = C.viewHeight - height - 16;
const left = x + 10;
const top = y + 24;
const scaleX = (width - 20) / C.sectorWidth;
const scaleY = (height - 34) / C.sectorHeight;

export const chart = {
  x, y, width, height, scaleX, scaleY,
  screenX: (worldX) => left + worldX * scaleX,
  screenY: (worldY) => top + worldY * scaleY,
};

export function courseAt(sx, sy, camera) {
  if (sx < x || sx > x + width || sy < y || sy > y + height) {
    return { x: camera.x + sx, y: camera.y + sy };
  }
  // The title and padding are not destinations.
  if (sx < left || sx > x + width - 10 || sy < top || sy > y + height - 10) {
    return null;
  }
  return { x: (sx - left) / scaleX, y: (sy - top) / scaleY };
}
