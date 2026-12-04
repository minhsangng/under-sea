import { drawCoin, drawItem } from '../game/art_world.js';
const cache = new Map();
function make(key, size, fn) {
  if (cache.has(key)) return cache.get(key);
  const dpr = 2, c = document.createElement('canvas');
  c.width = c.height = size * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  fn(g, size);
  const url = c.toDataURL();
  cache.set(key, url);
  return url;
}
export const itemURL = (id, size = 44) => make(`i:${id}:${size}`, size, (g, s) => drawItem(g, id, s / 2, s / 2, s * 0.95));
export const coinURL = (size = 22) => make(`c:${size}`, size, (g, s) => drawCoin(g, s / 2, s / 2 - s * 0.06, s * 0.95));
