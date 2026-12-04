// Luật kinh tế thuần (không phụ thuộc đồ hoạ): dùng cho cả lúc chơi lẫn lúc mô phỏng "khi vắng mặt".
import { BUILDINGS, CUSTOMER_INTERVAL, DISH_ITEMS, ITEMS, ORDER_POOL, ORDER_SLOTS, RAW_ITEMS, RECIPES, OFFLINE_CAP_HOURS } from './data.js';
import { countBuildings, ingTotal, levelCap, stockTotal } from './state.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const pick = (arr, rnd = Math.random) => arr[Math.floor(rnd() * arr.length)];

/** Xác suất khách chịu mua ở giá p (so với giá gốc). Rẻ hơn gốc = chắc chắn; 1,3x gốc = 50%; 1,7x = không mua. */
export const acceptChance = (price, base) => clamp((1.7 - price / base) / 0.8, 0, 1);

export const trafficMult = (s) => 1 + 0.35 * Math.min(3, countBuildings(s, 'park'));
export const customerInterval = (s) => CUSTOMER_INTERVAL / trafficMult(s);

export function shopItems(b) {
  return Object.keys(b.stock ?? {}).filter((id) => b.stock[id] > 0);
}
export const itemPrice = (b, id) => b.price?.[id] ?? Math.round(ITEMS[id].base * 1.2);

/** Cho một khách ghé quán b. Trả về {ok, item, qty, gain} hoặc {ok:false, reason}. */
export function serveCustomer(s, b, rnd = Math.random) {
  const def = BUILDINGS[b.type];
  if (def.sells === 'none') {
    const tip = 1 + b.lvl;
    const room = levelCap(b, 'cash') - b.cash;
    if (room <= 0) return { ok: false, reason: 'full' };
    const gain = Math.min(tip, room);
    b.cash += gain;
    s.stats.customers++;
    return { ok: true, tip: true, gain };
  }
  const items = shopItems(b);
  if (!items.length) return { ok: false, reason: 'empty' };
  const item = pick(items, rnd);
  const price = itemPrice(b, item);
  if (rnd() > acceptChance(price, ITEMS[item].base)) return { ok: false, reason: 'price', item };
  const room = levelCap(b, 'cash') - b.cash;
  if (room < price) return { ok: false, reason: 'full', item };
  const qty = Math.min(b.stock[item], rnd() < 0.2 ? 2 : 1, Math.max(1, Math.floor(room / price)));
  b.stock[item] -= qty;
  if (b.stock[item] <= 0) delete b.stock[item];
  const gain = price * qty;
  b.cash += gain;
  b.sales += qty;
  s.stats.customers++;
  return { ok: true, item, qty, gain, price };
}

/** Quán ăn tự nấu: gọi mỗi giây (dt). Trả về món vừa nấu xong hoặc null. */
export function cookTick(s, b, dt) {
  if (b.type !== 'diner') return null;
  const dishCap = levelCap(b, 'stock');
  if (!b.cook.recipe) {
    if (stockTotal(b) >= dishCap) return null;
    const next = DISH_ITEMS.find((d) => Object.entries(RECIPES[d].needs).every(([it, n]) => (b.ing[it] ?? 0) >= n));
    if (!next) return null;
    for (const [it, n] of Object.entries(RECIPES[next].needs)) {
      b.ing[it] -= n;
      if (b.ing[it] <= 0) delete b.ing[it];
    }
    b.cook = { t: 0, recipe: next };
  }
  b.cook.t += dt * (1 + 0.35 * (b.lvl - 1));
  if (b.cook.t >= RECIPES[b.cook.recipe].time) {
    const done = b.cook.recipe;
    b.cook = { t: 0, recipe: null };
    b.stock[done] = (b.stock[done] ?? 0) + 1;
    return done;
  }
  return null;
}

/** Mô phỏng thời gian người chơi vắng mặt (tối đa OFFLINE_CAP_HOURS). Trả về tóm tắt. */
export function simulateOffline(s, seconds, rnd = Math.random) {
  const secs = clamp(seconds, 0, OFFLINE_CAP_HOURS * 3600);
  const out = { seconds: secs, gain: 0, customers: 0, cooked: 0 };
  if (secs < 60 || !s.buildings.length) return out;
  // Nấu ăn
  for (const b of s.buildings) {
    if (b.type !== 'diner') continue;
    let t = 0;
    let guard = 0;
    while (t < secs && guard++ < 400) {
      const before = b.cook.recipe;
      const step = 4;
      const done = cookTick(s, b, step);
      t += step;
      if (done) out.cooked++;
      else if (!before && !b.cook.recipe) break; // hết nguyên liệu
    }
  }
  // Khách
  const shops = () => s.buildings.filter((b) => BUILDINGS[b.type].sells !== 'none');
  const n = Math.min(400, Math.floor(secs / customerInterval(s)));
  for (let i = 0; i < n; i++) {
    const open = s.buildings.filter((b) => (BUILDINGS[b.type].sells === 'none' ? false : shopItems(b).length));
    const pool = open.length ? open : shops();
    if (!pool.length) break;
    const b = pick(pool, rnd);
    const before = b.cash;
    const r = serveCustomer(s, b, rnd);
    if (r.ok) {
      out.customers++;
      out.gain += b.cash - before;
    }
  }
  for (const b of s.buildings) if (b.type === 'park') {
    const room = levelCap(b, 'cash') - b.cash;
    const tips = Math.min(room, Math.floor((secs / 25) * (1 + b.lvl)));
    b.cash += tips;
    out.gain += tips;
  }
  return out;
}

// ---------- Đơn hàng ----------
export function makeOrder(s, rnd = Math.random) {
  const hasDiner = countBuildings(s, 'diner') > 0;
  const pool = ORDER_POOL.filter((o) => (!o.minLevel || (o.minLevel === 'diner' && hasDiner)) && (!o.rare || s.stats.sold >= 8));
  const tpl = pick(pool, rnd);
  const value = Object.entries(tpl.needs).reduce((a, [id, n]) => a + ITEMS[id].base * n, 0);
  const so = Math.ceil((value * 1.7) / 5) * 5;
  const bonus = rnd() < 0.2 ? { ink: 1 } : null;
  return { id: Math.floor(rnd() * 1e9), needs: { ...tpl.needs }, so, bonus };
}
export function ensureOrders(s, rnd = Math.random) {
  while (s.orders.length < ORDER_SLOTS) s.orders.push(makeOrder(s, rnd));
}
export const RAW_LIST = RAW_ITEMS;
export { stockTotal, ingTotal };
