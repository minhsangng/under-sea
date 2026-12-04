// Mọi hành động của người chơi (mua, bán, xây...) đi qua đây: đổi state bằng commit() -> tự lưu lên Neon.
import { game } from './game.js';
import { BAG_UPGRADES, BUILDINGS, CRAB_STOCK, DIALOGUE, ITEMS, MAX_LEVEL, MEMORY_MESSAGES, NPCS, RAW_ITEMS, SHOP_BUY_MULT, SHOP_SELL_MULT, landPrice, plotId, plotOrigin, PLOT, TILE } from './data.js';
import * as S from './state.js';
import { makeOrder, ensureOrders } from './economy.js';
import { advanceQuests } from './quests.js';

const st = () => game.store.state;
const ui = () => game.store;
const sfx = (n, o) => game.audio.play(n, o);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export const buyPrice = (id) => Math.ceil(ITEMS[id].base * SHOP_BUY_MULT);
export const sellPrice = (id) => Math.max(1, Math.floor(ITEMS[id].base * SHOP_SELL_MULT));

/** Chạy một thay đổi + kiểm tra nhiệm vụ + báo thưởng. */
export function act(fn) {
  let done = [];
  game.store.commit((s) => {
    fn(s);
    done = advanceQuests(s);
  });
  for (const q of done) {
    game.store.toast(`✔ ${q.text}${q.reward ? `  +${q.reward} Sò` : ''}`, 'quest', 3600);
    sfx('fanfare');
  }
  return done;
}

// ---------- giao diện: hộp thoại / bảng ----------
export function openPanel(type, props = {}) {
  sfx('open');
  game.store.setUI({ panel: { type, ...props } });
}
export function closePanel() {
  if (!game.store.ui.panel) return;
  sfx('close');
  game.store.setUI({ panel: null });
}
export function openDialogue(lines, { onEnd = null, choices = null } = {}) {
  sfx('open');
  game.store.setUI({ dialogue: { lines, i: 0, onEnd, choices } });
}
export function closeDialogue(choice = null) {
  const d = game.store.ui.dialogue;
  if (!d) return;
  game.store.setUI({ dialogue: null });
  if (choice) choice.run?.();
  else d.onEnd?.();
}

// ---------- trò chuyện ----------
export function talk(npc) {
  const s = st();
  if (npc === 'crab') {
    if (!s.flags.crab) return openDialogue(DIALOGUE.crabFirst, { onEnd: () => act((x) => { x.flags.crab = true; }) });
    return openDialogue([{ who: 'crab', text: pick(DIALOGUE.crabIdle) }], { choices: [{ label: '🛒 Xem hàng', run: () => openPanel('shop') }, { label: 'Để sau' }] });
  }
  if (npc === 'squid') {
    const first = !s.flags.squid;
    const go = () => { ensureOrdersCommit(); openPanel('trade'); };
    if (first) return openDialogue(DIALOGUE.squidFirst, { onEnd: () => { act((x) => { x.flags.squid = true; }); go(); } });
    return openDialogue([{ who: 'squid', text: pick(DIALOGUE.squidIdle) }], { choices: [{ label: '💱 Mua bán & đơn hàng', run: go }, { label: 'Để sau' }] });
  }
  if (npc === 'turtle') {
    if (!s.flags.turtle) return openDialogue(DIALOGUE.turtleLocked, { onEnd: () => act((x) => { x.flags.turtle = true; }) });
    return openDialogue([{ who: 'turtle', text: pick(['Khụ... cứ từ từ, mọi việc sẽ đến đúng lúc.', 'Rong rêu rồi sẽ được dọn. Cháu cứ lo làng của cháu đi.', 'Ta đang ngủ gật chút... à không, đang suy nghĩ.']) }]);
  }
  if (npc === 'shell') {
    const n = s.flags.shell;
    const msg = MEMORY_MESSAGES[n % MEMORY_MESSAGES.length];
    sfx('sparkle');
    return openDialogue([{ who: 'shell', text: msg }], { onEnd: () => act((x) => { x.flags.shell++; }) });
  }
}

function ensureOrdersCommit() {
  if (st().orders.length >= 3) return;
  game.store.commit((s) => ensureOrders(s));
}

// ---------- tiệm Cua Càng ----------
export function buyItem(id, qty = 1) {
  const price = buyPrice(id) * qty;
  const s = st();
  if (s.so < price) return fail('Không đủ Sò!');
  if (S.bagSpace(s) < qty) return fail('Túi đầy! Hãy bán bớt hoặc nâng cấp túi.');
  act((x) => { x.so -= price; S.addItem(x, id, qty); x.stats.spent += price; });
  sfx('buy');
  return true;
}
export function buyBlueprint(type) {
  const def = BUILDINGS[type];
  const s = st();
  if (s.bp[type]) return false;
  if (s.so < def.blueprint) return fail('Không đủ Sò!');
  act((x) => { x.so -= def.blueprint; x.bp[type] = true; x.stats.spent += def.blueprint; });
  sfx('buy');
  game.store.toast(`Đã mua bản vẽ ${def.name}!`, 'good');
  return true;
}
export function bagUpgradeInfo(s) {
  return BAG_UPGRADES[s.bagLevel] ?? null;
}
export function buyBag() {
  const s = st();
  const up = bagUpgradeInfo(s);
  if (!up) return false;
  if (s.so < up.cost) return fail('Không đủ Sò!');
  act((x) => { x.so -= up.cost; x.bag = up.cap; x.bagLevel++; x.stats.spent += up.cost; });
  sfx('upgrade');
  game.store.toast(`Túi lưới lớn hơn: chứa được ${up.cap} món!`, 'good');
  return true;
}

// ---------- thương gia Mực Tím ----------
export function sellItem(id, qty = 1) {
  const s = st();
  qty = Math.min(qty, S.invCount(s, id));
  if (qty <= 0) return false;
  const gain = sellPrice(id) * qty;
  act((x) => { S.takeItem(x, id, qty); x.so += gain; x.stats.sold += qty; x.stats.earned += gain; });
  sfx('sell');
  return gain;
}
export function sellAllRaw() {
  const s = st();
  let total = 0;
  const items = Object.entries(s.inv).filter(([id]) => ITEMS[id].kind !== 'rare' || id === 'pearl');
  if (!items.length) return 0;
  act((x) => {
    for (const [id, n] of items) { const g = sellPrice(id) * n; total += g; S.takeItem(x, id, n); x.stats.sold += n; x.stats.earned += g; }
    x.so += total;
  });
  sfx('sell');
  return total;
}
export function canFill(order) {
  const s = st();
  return Object.entries(order.needs).every(([id, n]) => S.invCount(s, id) >= n);
}
export function completeOrder(orderId) {
  const s = st();
  const o = s.orders.find((x) => x.id === orderId);
  if (!o || !canFill(o)) return fail('Chưa đủ hàng cho đơn này.');
  act((x) => {
    for (const [id, n] of Object.entries(o.needs)) { S.takeItem(x, id, n); x.stats.sold += n; }
    x.so += o.so;
    x.stats.earned += o.so;
    if (o.bonus) for (const [id, n] of Object.entries(o.bonus)) S.addItem(x, id, n);
    x.orders = x.orders.filter((q) => q.id !== orderId);
    ensureOrders(x);
  });
  sfx('sell');
  sfx('sparkle');
  game.store.toast(`Hoàn thành đơn hàng! +${o.so} Sò`, 'good');
  return true;
}

// ---------- đất ----------
export function buyPlot(id) {
  const s = st();
  const m = /^c(\d+)r(\d+)$/.exec(id);
  const [c, r] = [Number(m[1]), Number(m[2])];
  if (!S.plotBuyable(s, c, r)) return false;
  const price = landPrice(s.bought);
  if (s.so < price) return fail('Không đủ Sò để mua mảnh đất này.');
  act((x) => { x.so -= price; x.plots[id] = true; x.bought++; x.stats.spent += price; });
  const o = plotOrigin(c, r);
  game.engine?.burst(o.x + PLOT / 2, o.y + PLOT / 2, 'confetti');
  sfx('upgrade');
  game.store.toast('Mảnh đất mới đã là của bạn!', 'good');
  closePanel();
  return true;
}

// ---------- xây dựng ----------
export function placeBuilding(type, tx, ty) {
  const s = st();
  const def = BUILDINGS[type];
  const why = S.canPlace(s, type, tx, ty);
  if (why) return fail(why);
  if (!s.bp[type] && type !== 'stall') return fail('Cần mua bản vẽ trước.');
  if (s.so < def.cost) return fail('Không đủ Sò để xây.');
  act((x) => { x.so -= def.cost; x.buildings.push(S.makeBuilding(x, type, tx, ty)); x.stats.built++; x.stats.spent += def.cost; });
  game.engine?.burst((tx + def.w / 2) * TILE, (ty + def.h) * TILE, 'puff');
  sfx('build');
  game.store.toast(`Đã xây ${def.name}!`, 'good');
  return true;
}
export function upgradeBuilding(id) {
  const b = S.buildingById(st(), id);
  const cost = b && S.upgradeCost(b);
  if (!b || cost == null) return false;
  if (st().so < cost) return fail('Không đủ Sò để nâng cấp.');
  act((x) => { const bb = S.buildingById(x, id); x.so -= cost; bb.lvl++; x.stats.spent += cost; });
  game.engine?.burst((b.tx + BUILDINGS[b.type].w / 2) * TILE, (b.ty + BUILDINGS[b.type].h / 2) * TILE, 'confetti');
  sfx('upgrade');
  return true;
}
export function demolish(id) {
  const b = S.buildingById(st(), id);
  if (!b) return;
  const refund = Math.floor(BUILDINGS[b.type].cost / 2);
  act((x) => {
    const bb = S.buildingById(x, id);
    for (const [it, n] of Object.entries({ ...bb.stock, ...Object.fromEntries(Object.entries(bb.ing ?? {}).map(([k, v]) => [k, (bb.stock[k] ?? 0) + v])) })) S.addItem(x, it, n);
    x.so += refund + bb.cash;
    x.buildings = x.buildings.filter((q) => q.id !== id);
  });
  sfx('place');
  game.store.toast(`Đã dỡ công trình (+${refund} Sò hoàn lại).`, 'info');
  closePanel();
}
export function collectCash(id) {
  const b = S.buildingById(st(), id);
  if (!b || b.cash <= 0) return 0;
  const gain = b.cash;
  act((x) => { const bb = S.buildingById(x, id); x.so += bb.cash; x.stats.earned += bb.cash; x.stats.cash += bb.cash; bb.cash = 0; });
  const d = BUILDINGS[b.type];
  game.engine?.coinBurst((b.tx + d.w / 2) * TILE, (b.ty + 0.3) * TILE, gain);
  sfx('coin', { n: 3 });
  return gain;
}
/** Chuyển hàng giữa túi và quầy (delta>0: bỏ vào, <0: lấy ra). */
export function moveStock(id, item, delta, field = 'stock') {
  const s = st();
  const b = S.buildingById(s, id);
  if (!b) return false;
  const cap = S.levelCap(b, field === 'ing' ? 'ing' : 'stock');
  const used = field === 'ing' ? S.ingTotal(b) : S.stockTotal(b);
  if (delta > 0) {
    delta = Math.min(delta, S.invCount(s, item), cap - used);
    if (delta <= 0) return fail(cap - used <= 0 ? 'Kho đã đầy. Hãy nâng cấp!' : 'Túi không có món này.');
  } else {
    delta = -Math.min(-delta, b[field][item] ?? 0, S.bagSpace(s));
    if (delta >= 0) return fail('Không lấy ra được (túi đầy hoặc hết hàng).');
  }
  act((x) => {
    const bb = S.buildingById(x, id);
    if (delta > 0) { S.takeItem(x, item, delta); x.stats.stocked += field === 'stock' ? delta : 0; }
    else S.addItem(x, item, -delta);
    bb[field][item] = (bb[field][item] ?? 0) + delta;
    if (bb[field][item] <= 0) delete bb[field][item];
    if (field === 'stock' && bb.price[item] == null) bb.price[item] = S.suggestedPrice(item);
  });
  sfx('pop');
  return true;
}
export function setPrice(id, item, price) {
  const p = Math.max(1, Math.min(Math.round(ITEMS[item].base * 3), Math.round(price)));
  game.store.commit((x) => { S.buildingById(x, id).price[item] = p; });
}

export function setSettings(patch) {
  game.store.commit((x) => { Object.assign(x.settings, patch); });
  game.audio.setVolumes(st().settings);
}
export function rename(name) {
  game.store.commit((x) => { x.name = String(name).trim().slice(0, 14) || x.name; });
}

function fail(msg) {
  sfx('error');
  game.store.toast(msg, 'bad');
  return false;
}
export const ITEM_LISTS = { crab: CRAB_STOCK, raw: RAW_ITEMS };
export { MAX_LEVEL, NPCS };
