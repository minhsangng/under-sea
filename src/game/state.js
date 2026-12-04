import { BAG_START, BUILDINGS, FIXED_PLOTS, HOME_RESERVED, ITEMS, MAX_LEVEL, PLOT_TILES, plotId, plotOrigin, TILE, GRID_COLS, GRID_ROWS, landPrice } from './data.js';

export const STATE_VERSION = 1;

export function newState(name) {
  const home = plotOrigin(2, 1);
  return {
    v: STATE_VERSION,
    name,
    created: Date.now(),
    updated: Date.now(),
    lastSeen: Date.now(),
    so: 30, // số Sò (tiền tệ)
    inv: {},
    bag: BAG_START,
    bagLevel: 0,
    pos: { x: home.x + 260, y: home.y + 300 },
    plots: {}, // id mảnh đất đã mua
    bought: 0,
    bp: {}, // bản vẽ đã mua
    buildings: [],
    orders: [],
    q: { step: 0, progress: 0 },
    stats: { collected: {}, sold: 0, earned: 0, stocked: 0, cash: 0, customers: 0, built: 0, spent: 0 },
    cool: {},
    flags: { intro: false, crab: false, squid: false, turtle: false, shell: 0 },
    settings: { master: 0.8, music: 0.45, sfx: 0.9, amb: 0.6, muted: false },
    nextId: 1,
    sid: '',
  };
}

/** Làm sạch / bổ sung trường còn thiếu của bản lưu cũ (khi game cập nhật). */
export function migrate(s) {
  const base = newState(s.name ?? 'Mayn');
  const out = { ...base, ...s };
  out.stats = { ...base.stats, ...s.stats, collected: { ...(s.stats?.collected ?? {}) } };
  out.flags = { ...base.flags, ...s.flags };
  out.settings = { ...base.settings, ...s.settings };
  out.q = { ...base.q, ...s.q };
  out.pos = s.pos ?? base.pos;
  out.v = STATE_VERSION;
  return out;
}

// ---------- Túi đồ ----------
export const invTotal = (s) => Object.values(s.inv).reduce((a, b) => a + b, 0);
export const invCount = (s, id) => s.inv[id] ?? 0;
export const bagSpace = (s) => Math.max(0, s.bag - invTotal(s));
export function addItem(s, id, n = 1) {
  const take = Math.min(n, bagSpace(s));
  if (take > 0) s.inv[id] = (s.inv[id] ?? 0) + take;
  return take;
}
export function takeItem(s, id, n = 1) {
  if (invCount(s, id) < n) return false;
  s.inv[id] -= n;
  if (s.inv[id] <= 0) delete s.inv[id];
  return true;
}
export const nextId = (s) => s.nextId++;

// ---------- Đất ----------
export const isFixedPlot = (id) => !!FIXED_PLOTS[id];
export const plotOwned = (s, id) => FIXED_PLOTS[id]?.kind === 'home' || !!s.plots[id];
export function plotBuyable(s, c, r) {
  if (c < 0 || r < 0 || c >= GRID_COLS || r >= GRID_ROWS) return false;
  const id = plotId(c, r);
  if (isFixedPlot(id) || s.plots[id]) return false;
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  return nb.some(([dc, dr]) => {
    const nid = plotId(c + dc, r + dr);
    return isFixedPlot(nid) || !!s.plots[nid];
  });
}
export const currentLandPrice = (s) => landPrice(s.bought);

// ---------- Xây dựng ----------
export const countBuildings = (s, type) => s.buildings.filter((b) => b.type === type).length;
export const buildingById = (s, id) => s.buildings.find((b) => b.id === id);

function reservedTiles() {
  const set = new Set();
  const o = plotOrigin(2, 1);
  for (const r of HOME_RESERVED) {
    for (let dc = 0; dc < r.w; dc++) for (let dr = 0; dr < r.h; dr++) {
      set.add(`${Math.floor(o.x / TILE) + r.c + dc},${Math.floor(o.y / TILE) + r.r + dr}`);
    }
  }
  return set;
}
const RESERVED = reservedTiles();

/** Ô (toạ độ ô toàn bản đồ) có thuộc mảnh đất của người chơi không? */
export function tileOwned(s, tx, ty) {
  const px = Math.floor(tx / PLOT_TILES) - Math.floor(plotOrigin(0, 0).x / TILE / PLOT_TILES);
  const py = Math.floor(ty / PLOT_TILES) - Math.floor(plotOrigin(0, 0).y / TILE / PLOT_TILES);
  return plotOwned(s, plotId(px, py));
}

/** Kiểm tra đặt công trình tại ô (tx,ty) góc trên trái. Trả về null nếu hợp lệ, hoặc lý do. */
export function canPlace(s, type, tx, ty) {
  const def = BUILDINGS[type];
  for (let dx = 0; dx < def.w; dx++) for (let dy = 0; dy < def.h; dy++) {
    const x = tx + dx, y = ty + dy;
    const off = plotOrigin(0, 0);
    const pc = Math.floor((x * TILE - off.x) / (PLOT_TILES * TILE));
    const pr = Math.floor((y * TILE - off.y) / (PLOT_TILES * TILE));
    if (pc < 0 || pr < 0 || pc >= GRID_COLS || pr >= GRID_ROWS) return 'Ngoài khu làng';
    if (!plotOwned(s, plotId(pc, pr))) return 'Chưa mua mảnh đất này';
    if (RESERVED.has(`${x},${y}`)) return 'Chỗ này đã có vật khác';
  }
  for (const b of s.buildings) {
    const d = BUILDINGS[b.type];
    if (tx < b.tx + d.w && tx + def.w > b.tx && ty < b.ty + d.h && ty + def.h > b.ty) return 'Đè lên công trình khác';
  }
  return null;
}

export const stockTotal = (b) => Object.values(b.stock ?? {}).reduce((a, c) => a + c, 0);
export const ingTotal = (b) => Object.values(b.ing ?? {}).reduce((a, c) => a + c, 0);
export const levelCap = (b, key) => BUILDINGS[b.type][key]?.[b.lvl - 1] ?? 0;
export const upgradeCost = (b) => (b.lvl >= MAX_LEVEL ? null : BUILDINGS[b.type].upgrade[b.lvl - 1]);

export function makeBuilding(s, type, tx, ty) {
  return { id: nextId(s), type, tx, ty, lvl: 1, stock: {}, price: {}, ing: {}, cook: { t: 0, recipe: null }, cash: 0, sales: 0 };
}

export const suggestedPrice = (item) => Math.round(ITEMS[item].base * 1.2);
