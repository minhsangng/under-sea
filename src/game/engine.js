// Engine 2D top-down: vòng lặp, camera, nhập liệu (chạm / chuột / phím), cá, khách vãng lai, thu hoạch, xây dựng.
import { BUILDINGS, FIXED_PLOTS, GRID_COLS, GRID_ROWS, MARGIN, MAX_CUSTOMERS, PLOT, TILE, WORLD_H, WORLD_W, DAY_SECONDS, plotId, plotOrigin } from './data.js';
import * as S from './state.js';
import { cookTick, customerInterval, serveCustomer, shopItems } from './economy.js';
import { game } from './game.js';
import * as A from './actions.js';
import { mulberry32, TAU } from './art_core.js';
import { CUSTOMER_KINDS, CUSTOMER_PALS } from './art_creatures.js';
import { makeCausticTile, makeSandTile } from './art_world.js';
import { renderMethods } from './render.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const REACH_BUILDING = 110;
const FISH_R = 22;

export class Engine {
  constructor(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.w = 800;
    this.h = 600;
    this.dpr = 1;
    this.time = 0;
    this.cam = { x: 0, y: 0, zoom: 1, tz: 1, free: false };
    this.fish = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, ang: 0, swim: 0, blink: 0, blinkT: 2, mood: 0, target: null, task: null, say: null, bubbleT: 0, stuckT: 0, lx: 0, ly: 0 };
    this.keys = new Set();
    this.stick = { x: 0, y: 0 };
    this.pointers = new Map();
    this.pinch = null;
    this.customers = [];
    this.ambient = [];
    this.parts = [];
    this.marker = null;
    this.build = null;
    this.night = 0;
    this.spawnT = 6;
    this.cookT = 0;
    this.posT = 0;
    this.layoutDirty = true;
    this.nearest = null;
    this.running = false;
    this._id = 1;
  }

  get s() { return game.store.state; }
  get store() { return game.store; }
  get blocked() { const u = this.store.ui; return !!(u.panel || u.dialogue || u.intro); }

  // ================= khởi tạo =================
  init() {
    const s = this.s;
    const H = plotOrigin(2, 1), C = plotOrigin(3, 1), Q = plotOrigin(2, 2), T = plotOrigin(3, 2);
    this.fixed = {
      cave: { x: H.x + 60, y: H.y, w: 240, h: 180 },
      oc: { x: H.x + 360, y: H.y + 110 },
      crabShop: { x: C.x + 60, y: C.y + 30, w: 360, h: 200 },
      squidPost: { x: Q.x + 60, y: Q.y + 30, w: 360, h: 200 },
      school: { x: T.x + 60, y: T.y + 30, w: 360, h: 220 },
    };
    this.npc = {
      crab: { id: 'crab', x: C.x + 240, y: C.y + 292, face: 1 },
      squid: { id: 'squid', x: Q.x + 240, y: Q.y + 288, face: -1 },
      turtle: { id: 'turtle', x: T.x + 120, y: T.y + 342, face: 1 },
    };
    this.solids = [
      { x: H.x + 75, y: H.y + 60, w: 210, h: 115 },
      { x: H.x + 330, y: H.y + 100, w: 60, h: 46 },
      { x: C.x + 75, y: C.y + 100, w: 330, h: 125 },
      { x: Q.x + 75, y: Q.y + 100, w: 330, h: 125 },
      { x: T.x + 80, y: T.y + 110, w: 320, h: 140 },
    ];
    this.genWorld();
    this.sand = this.ctx.createPattern(makeSandTile(), 'repeat');
    this.caustic = this.ctx.createPattern(makeCausticTile(), 'repeat');
    this.fish.x = s.pos.x;
    this.fish.y = s.pos.y;
    this.cam.x = this.fish.x;
    this.cam.y = this.fish.y;
    this.resize();
    this.cam.zoom = this.cam.tz = this.defaultZoom();
    this.unsub = this.store.subscribe(() => { this.layoutDirty = true; });
    this.attachInput();
    this.forceNight = new URLSearchParams(location.search).get('t');
    if (!this.running) {
      this.running = true;
      this.last = performance.now();
      const loop = (now) => {
        if (!this.running) return;
        this.raf = requestAnimationFrame(loop);
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        this.update(dt);
        this.render();
      };
      this.raf = requestAnimationFrame(loop);
    }
  }

  destroy() {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.unsub?.();
    this.detach?.();
  }

  defaultZoom() { return clamp(Math.min(this.w, this.h) / 620, 0.62, 1.15); }

  resize() {
    const r = this.cv.getBoundingClientRect();
    this.w = Math.max(200, r.width);
    this.h = Math.max(200, r.height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = Math.round(this.w * this.dpr);
    this.cv.height = Math.round(this.h * this.dpr);
  }

  // ================= sinh thế giới =================
  genWorld() {
    const rnd = mulberry32(20241);
    const R = (a, b) => a + rnd() * (b - a);
    const decor = [];
    const kinds = ['seaweed', 'coral', 'rock', 'scallop', 'conch', 'star', 'urchin', 'pebbles'];
    const palette = ['#ff6f91', '#e8a24a', '#b46bff', '#ffd23a', '#ff7ac8', '#5fd0b0', '#ff8a5c'];
    const corals = ['branch', 'brain', 'fan', 'tube', 'anemone'];
    const mk = (x, y, plot, ring) => {
      const k = rnd();
      const kind = ring ? (k < 0.3 ? 'rock' : k < 0.55 ? 'seaweed' : k < 0.85 ? 'coral' : kinds[3 + Math.floor(rnd() * 5)]) : (k < 0.22 ? 'seaweed' : k < 0.5 ? 'coral' : k < 0.65 ? 'rock' : kinds[3 + Math.floor(rnd() * 5)]);
      const d = { kind, x, y, plot, seed: Math.floor(rnd() * 9999) + 1, ring };
      if (kind === 'coral') { d.type = corals[Math.floor(rnd() * 5)]; d.color = palette[Math.floor(rnd() * palette.length)]; d.size = R(0.8, 1.35); }
      if (kind === 'seaweed') { d.h = R(60, 120); d.blades = 3 + Math.floor(rnd() * 3); d.color = rnd() > 0.5 ? '#2fa86a' : '#5cba4a'; }
      if (kind === 'rock') { d.w = ring ? R(110, 220) : R(60, 110); d.h = d.w * R(0.55, 0.75); d.tone = ['#7d93a8', '#6f8a99', '#8a9aa8'][Math.floor(rnd() * 3)]; d.moss = rnd() > 0.5; }
      if (kind === 'scallop' || kind === 'conch' || kind === 'star') { d.size = R(18, 30); d.rot = R(-0.6, 0.6); d.color = ['#ffc7a8', '#f6d3b0', '#ff8a5c', '#ffb3c8'][Math.floor(rnd() * 4)]; }
      decor.push(d);
    };
    // đất tự do: mỗi mảnh vài đồ trang trí (biến mất khi mua đất)
    for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) {
      const id = plotId(c, r);
      if (FIXED_PLOTS[id]) continue;
      const o = plotOrigin(c, r);
      for (let i = 0; i < 12; i++) mk(o.x + R(30, PLOT - 30), o.y + R(40, PLOT - 20), id, false);
    }
    // dải rạn đá bao quanh
    const inGrid = (x, y) => x > MARGIN - 30 && x < MARGIN + GRID_COLS * PLOT + 30 && y > MARGIN - 30 && y < MARGIN + GRID_ROWS * PLOT + 30;
    let n = 0;
    while (n < 190) {
      const x = R(50, WORLD_W - 50), y = R(60, WORLD_H - 40);
      if (inGrid(x, y)) continue;
      mk(x, y, null, true);
      n++;
    }
    // tường đá ngoài cùng
    for (let i = 0; i < 40; i++) {
      const side = i % 4;
      const x = side < 2 ? R(0, WORLD_W) : side === 2 ? R(0, 120) : R(WORLD_W - 120, WORLD_W);
      const y = side === 0 ? R(0, 110) : side === 1 ? R(WORLD_H - 110, WORLD_H) : R(0, WORLD_H);
      decor.push({ kind: 'rock', x, y: y + 30, plot: null, seed: 700 + i, ring: true, w: R(200, 320), h: R(120, 190), tone: '#5e7688', moss: i % 3 === 0 });
    }
    this.decor = decor;

    // điểm thu hoạch
    const spots = [];
    const spotKinds = ['plankton', 'plankton', 'seaweed', 'clam', 'shrimp', 'plankton', 'clam', 'seaweed'];
    const addSpot = (x, y, plot, i) => {
      const kind = rnd() < 0.05 ? 'oyster' : spotKinds[i % spotKinds.length];
      spots.push({ id: `s${spots.length}`, kind, x, y, plot, seed: spots.length + 1 });
    };
    for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) {
      const id = plotId(c, r);
      if (FIXED_PLOTS[id]) continue;
      const o = plotOrigin(c, r);
      for (let i = 0; i < 4; i++) addSpot(o.x + R(60, PLOT - 60), o.y + R(70, PLOT - 50), id, spots.length);
    }
    let m = 0;
    while (m < 46) {
      const x = R(90, WORLD_W - 90), y = R(110, WORLD_H - 90);
      if (inGrid(x, y)) continue;
      addSpot(x, y, null, spots.length);
      m++;
    }
    this.spots = spots;

    // cá nền
    this.ambient = [];
    for (let i = 0; i < 26; i++) {
      this.ambient.push({ x: R(0, WORLD_W), y: R(0, WORLD_H), vx: R(-30, 30), vy: 0, pal: CUSTOMER_PALS[i % CUSTOMER_PALS.length], scale: R(0.28, 0.46), a: R(0, TAU), ph: R(0, 9), face: 1 });
    }
    // gradient viền sâu
    const g = this.ctx;
    const mkG = (x0, y0, x1, y1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(6,34,66,.82)'); gr.addColorStop(0.5, 'rgba(10,52,92,.4)'); gr.addColorStop(1, 'rgba(10,52,92,0)'); return gr; };
    const e = MARGIN + 60;
    this.edgeG = [[0, 0, WORLD_W, e, mkG(0, 0, 0, e)], [0, WORLD_H - e, WORLD_W, e, mkG(0, WORLD_H, 0, WORLD_H - e)], [0, 0, e, WORLD_H, mkG(0, 0, e, 0)], [WORLD_W - e, 0, e, WORLD_H, mkG(WORLD_W, 0, WORLD_W - e, 0)]];
  }

  // ================= bố cục phụ thuộc state =================
  relayout() {
    const s = this.s;
    this.layoutDirty = false;
    const covered = (x, y) => s.buildings.some((b) => { const d = BUILDINGS[b.type]; return x > b.tx * TILE - 30 && x < (b.tx + d.w) * TILE + 30 && y > b.ty * TILE - 30 && y < (b.ty + d.h) * TILE + 40; });
    this.decorVis = this.decor.filter((d) => (!d.plot || !S.plotOwned(s, d.plot)) && (d.ring || !covered(d.x, d.y)));
    this.spotVis = this.spots.filter((p) => (!p.plot || !S.plotOwned(s, p.plot)) && !covered(p.x, p.y));
    this.buyable = [];
    for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) if (S.plotBuyable(s, c, r)) this.buyable.push({ id: plotId(c, r), c, r, ...plotOrigin(c, r) });
  }

  buildingRect(b) {
    const d = BUILDINGS[b.type];
    return { x: b.tx * TILE, y: b.ty * TILE, w: d.w * TILE, h: d.h * TILE };
  }
  allSolids() {
    return [...this.solids, ...this.s.buildings.map((b) => { const r = this.buildingRect(b); return { x: r.x + 6, y: r.y + r.h * 0.25, w: r.w - 12, h: r.h * 0.75 - 4 }; })];
  }
  pushOut(e, r) {
    for (const o of this.allSolids()) {
      const cx = clamp(e.x, o.x, o.x + o.w), cy = clamp(e.y, o.y, o.y + o.h);
      const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy);
      if (d < r) {
        if (d > 0.001) { e.x += (dx / d) * (r - d); e.y += (dy / d) * (r - d); }
        else e.y = o.y - r;
      }
    }
    e.x = clamp(e.x, 40, WORLD_W - 40);
    e.y = clamp(e.y, 50, WORLD_H - 40);
  }

  // ================= tương tác =================
  interactables() {
    const s = this.s, now = Date.now(), out = [];
    const circle = (x, y, r) => (px, py) => Math.hypot(px - x, py - y) <= r;
    for (const b of s.buildings) {
      const d = BUILDINGS[b.type], r = this.buildingRect(b);
      if (b.cash > 0) {
        const ix = r.x + r.w / 2, iy = r.y - 6;
        out.push({ kind: 'cash', pri: 0, id: `cash${b.id}`, x: ix, y: iy, gx: r.x + r.w / 2, gy: r.y + r.h + 34, reach: 120, hit: circle(ix, iy - 20, 34), label: `Thu ${b.cash} Sò`, act: () => A.collectCash(b.id) });
      }
      out.push({ kind: 'building', pri: 4, id: `b${b.id}`, x: r.x + r.w / 2, y: r.y + r.h / 2, gx: r.x + r.w / 2, gy: r.y + r.h + 34, reach: REACH_BUILDING, hit: (px, py) => px > r.x - 8 && px < r.x + r.w + 8 && py > r.y - 24 && py < r.y + r.h + 8, label: d.name, act: () => A.openPanel('building', { id: b.id }) });
    }
    for (const sp of this.spotVis) {
      if ((s.cool[sp.id] ?? 0) > now) continue;
      out.push({ kind: 'spot', pri: 1, id: sp.id, x: sp.x, y: sp.y, gx: sp.x, gy: sp.y, reach: 38, hit: circle(sp.x, sp.y - 8, 48), label: 'Nhặt', act: () => this.collect(sp) });
    }
    const n = this.npc;
    out.push({ kind: 'npc', pri: 2, id: 'crab', x: n.crab.x, y: n.crab.y, gx: n.crab.x, gy: n.crab.y + 20, reach: 95, hit: circle(n.crab.x, n.crab.y - 20, 62), label: 'Nói chuyện với Cua Càng', act: () => A.talk('crab') });
    out.push({ kind: 'npc', pri: 2, id: 'squid', x: n.squid.x, y: n.squid.y, gx: n.squid.x, gy: n.squid.y + 20, reach: 95, hit: circle(n.squid.x, n.squid.y - 30, 66), label: 'Nói chuyện với Mực Tím', act: () => A.talk('squid') });
    out.push({ kind: 'npc', pri: 2, id: 'turtle', x: n.turtle.x, y: n.turtle.y, gx: n.turtle.x, gy: n.turtle.y + 24, reach: 100, hit: circle(n.turtle.x, n.turtle.y - 10, 70), label: 'Hỏi Rùa Già', act: () => A.talk('turtle') });
    const oc = this.fixed.oc;
    out.push({ kind: 'shell', pri: 3, id: 'shell', x: oc.x, y: oc.y, gx: oc.x - 10, gy: oc.y + 70, reach: 90, hit: circle(oc.x, oc.y - 6, 62), label: 'Lắng nghe Ốc Vọng Tinh', act: () => A.talk('shell') });
    for (const p of this.buyable) {
      const px = p.x + PLOT / 2, py = p.y + PLOT / 2 + 60;
      out.push({ kind: 'plot', pri: 5, id: p.id, x: px, y: py - 40, gx: px, gy: py + 30, reach: 100, hit: circle(px, py - 50, 56), label: 'Mua đất', act: () => A.openPanel('land', { id: p.id }) });
    }
    return out;
  }

  /** Chạm vào điểm (wx, wy): trúng vật tương tác thì bơi tới rồi tự làm; không thì bơi tới đó. */
  tapAt(wx, wy) {
    if (this.blocked) return;
    const hits = this.interactables().filter((it) => it.hit(wx, wy)).sort((a, b) => a.pri - b.pri || Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy));
    this.cam.free = false;
    this.store.ui.free = false;
    if (hits.length) return this.goInteract(hits[0]);
    this.fish.task = null;
    this.fish.target = { x: clamp(wx, 50, WORLD_W - 50), y: clamp(wy, 60, WORLD_H - 50) };
    this.marker = { x: wx, y: wy, t: 0 };
    game.audio.play('swim');
  }
  goInteract(it) {
    const d = Math.hypot(this.fish.x - it.gx, this.fish.y - it.gy);
    if (d <= it.reach) return this.runAct(it);
    this.fish.task = it;
    this.fish.target = { x: it.gx, y: it.gy };
    this.marker = { x: it.gx, y: it.gy, t: 0 };
    game.audio.play('swim');
  }
  runAct(it) {
    this.fish.task = null;
    this.fish.target = null;
    it.act();
  }
  interactNearest() {
    if (this.blocked) return;
    const it = this.nearestInteractable();
    if (it) this.runAct(it);
  }
  nearestInteractable() {
    let best = null, bd = 150;
    for (const it of this.interactables()) {
      if (it.kind === 'plot') continue;
      const d = Math.hypot(this.fish.x - (it.gx ?? it.x), this.fish.y - (it.gy ?? it.y));
      const lim = Math.max(it.reach + 40, 100);
      if (d < lim && d - it.pri * 6 < bd) { best = it; bd = d - it.pri * 6; }
    }
    return best;
  }

  // ================= thu hoạch =================
  collect(sp) {
    const s = this.s, now = Date.now();
    if ((s.cool[sp.id] ?? 0) > now) return;
    if (S.bagSpace(s) <= 0) { game.audio.play('error'); this.store.toast('Túi đầy! Hãy bán bớt hoặc nâng cấp túi.', 'bad'); return; }
    const r = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    const y = {};
    if (sp.kind === 'plankton') y.plankton = r(1, 3);
    else if (sp.kind === 'seaweed') y.seaweed = r(1, 3);
    else if (sp.kind === 'clam') { y.clam = r(1, 2); if (Math.random() < 0.08) y.pearl = 1; }
    else if (sp.kind === 'shrimp') y.shrimp = r(1, 2);
    else if (sp.kind === 'oyster') { if (Math.random() < 0.7) y.pearl = 1; else y.clam = 2; }
    const got = [];
    A.act((x) => {
      for (const [id, n] of Object.entries(y)) {
        const take = S.addItem(x, id, n);
        if (take) { got.push([id, take]); x.stats.collected[id] = (x.stats.collected[id] ?? 0) + take; }
      }
      x.cool[sp.id] = now + (80 + Math.random() * 70) * 1000;
      for (const k of Object.keys(x.cool)) if (x.cool[k] < now) delete x.cool[k];
    });
    got.forEach(([id, n], i) => this.floatItem(sp.x, sp.y - 26 - i * 22, id, n));
    this.burst(sp.x, sp.y - 8, 'sparkle');
    game.audio.play('collect');
    this.fish.mood = 1.4;
  }

  // ================= xây dựng =================
  startBuild(type) {
    const s = this.s, def = BUILDINGS[type];
    if (!s.bp[type] && type !== 'stall') { game.audio.play('error'); this.store.toast('Cần mua bản vẽ ở tiệm Cua Càng trước.', 'bad'); return; }
    if (type === 'stall' && !s.bp.stall) { game.audio.play('error'); this.store.toast('Cần mua bản vẽ Quầy Sò ở tiệm Cua Càng trước.', 'bad'); return; }
    A.closePanel();
    const H = plotOrigin(2, 1);
    this.cam.free = true;
    this.cam.x = H.x + PLOT / 2; this.cam.y = H.y + PLOT / 2 + 60;
    this.cam.tz = Math.min(this.defaultZoom() * 0.9, 1);
    let tx = Math.round(this.cam.x / TILE - def.w / 2), ty = Math.round((H.y + 280) / TILE);
    this.build = { type, tx, ty, why: null };
    this.updateGhost(tx * TILE + def.w * TILE / 2, ty * TILE + def.h * TILE / 2);
    this.store.setUI({ build: { type, valid: !this.build.why, why: this.build.why } });
    game.audio.play('open');
  }
  updateGhost(wx, wy) {
    const b = this.build; if (!b) return;
    const def = BUILDINGS[b.type];
    b.tx = Math.round(wx / TILE - def.w / 2);
    b.ty = Math.round(wy / TILE - def.h / 2);
    const why = S.canPlace(this.s, b.type, b.tx, b.ty);
    const cost = this.s.so < def.cost ? 'Không đủ Sò' : null;
    b.why = why ?? cost;
    if (this.store.ui.build?.valid !== !b.why || this.store.ui.build?.why !== b.why) this.store.setUI({ build: { type: b.type, valid: !b.why, why: b.why } });
  }
  confirmBuild() {
    const b = this.build; if (!b) return;
    if (b.why) { game.audio.play('error'); this.store.toast(b.why, 'bad'); return; }
    if (A.placeBuilding(b.type, b.tx, b.ty)) this.cancelBuild();
  }
  cancelBuild() {
    if (!this.build) return;
    this.build = null;
    this.cam.free = false;
    this.cam.tz = this.defaultZoom();
    this.store.setUI({ build: null });
  }

  // ================= hiệu ứng =================
  p(o) { this.parts.push({ t: 0, life: 1, x: 0, y: 0, vx: 0, vy: 0, g: 0, size: 4, color: '#fff', ...o }); }
  burst(x, y, kind = 'puff') {
    if (kind === 'puff') for (let i = 0; i < 16; i++) { const a = Math.random() * TAU; this.p({ kind: 'dust', x, y, vx: Math.cos(a) * (40 + Math.random() * 60), vy: Math.sin(a) * 30 - 20, life: 0.7 + Math.random() * 0.4, size: 8 + Math.random() * 10, color: '#f3e3b8' }); }
    if (kind === 'confetti') for (let i = 0; i < 40; i++) { const a = Math.random() * TAU; this.p({ kind: i % 3 ? 'bubble' : 'spark', x: x + (Math.random() - 0.5) * 120, y: y + (Math.random() - 0.5) * 80, vx: Math.cos(a) * 50, vy: -60 - Math.random() * 120, life: 1.2 + Math.random() * 0.8, size: 4 + Math.random() * 7, color: ['#ffd34a', '#ff8fb3', '#7ee0c4', '#8ed0ff', '#fff'][i % 5] }); }
    if (kind === 'sparkle') for (let i = 0; i < 8; i++) { const a = Math.random() * TAU; this.p({ kind: 'spark', x, y, vx: Math.cos(a) * 60, vy: Math.sin(a) * 60 - 20, life: 0.6 + Math.random() * 0.3, size: 3 + Math.random() * 4, color: '#fff7b0' }); }
  }
  float(x, y, text, color = '#fff') { this.p({ kind: 'text', x, y, vy: -34, life: 1.4, text, color, size: 20 }); }
  floatItem(x, y, id, n) { this.p({ kind: 'item', x, y, vy: -30, life: 1.5, id, text: `+${n}`, size: 30 }); }
  coinBurst(x, y, amount) {
    for (let i = 0; i < Math.min(10, 3 + Math.floor(amount / 15)); i++) this.p({ kind: 'coin', x: x + (Math.random() - 0.5) * 40, y, vx: (Math.random() - 0.5) * 90, vy: -150 - Math.random() * 80, g: 380, life: 1.1, size: 22 });
    this.p({ kind: 'text', x, y: y - 30, vy: -40, life: 1.6, text: `+${amount} Sò`, color: '#ffe27a', size: 24 });
  }
  emote(ent, text, ms = 1800) { ent.say = { text, until: this.time + ms / 1000 }; }

  // ================= nhập liệu =================
  toWorld(sx, sy) { return { x: this.cam.x + (sx - this.w / 2) / this.cam.zoom, y: this.cam.y + (sy - this.h / 2) / this.cam.zoom }; }
  attachInput() {
    const cv = this.cv;
    const rectOf = () => cv.getBoundingClientRect();
    const down = (e) => {
      game.audio.resume();
      game.audio.startAmbient();
      game.audio.startMusic();
      const r = rectOf();
      const pt = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, sx: e.clientX - r.left, sy: e.clientY - r.top, t0: performance.now(), moved: false };
      this.pointers.set(e.pointerId, pt);
      if (e.pointerType === 'touch' && !this.store.ui.touch) this.store.setUI({ touch: true });
      if (this.pointers.size === 2) {
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.cam.tz };
      }
      if (this.build && this.pointers.size === 1) { const w = this.toWorld(pt.x, pt.y); this.updateGhost(w.x, w.y); }
    };
    const move = (e) => {
      const pt = this.pointers.get(e.pointerId);
      if (!pt) { if (e.pointerType === 'mouse' && this.build && e.target === cv) { const r = rectOf(); const w = this.toWorld(e.clientX - r.left, e.clientY - r.top); this.updateGhost(w.x, w.y); } return; }
      const r = rectOf();
      const nx = e.clientX - r.left, ny = e.clientY - r.top;
      const dx = nx - pt.x, dy = ny - pt.y;
      pt.x = nx; pt.y = ny;
      if (Math.hypot(nx - pt.sx, ny - pt.sy) > 10) pt.moved = true;
      if (this.pointers.size >= 2 && this.pinch) {
        const [a, b] = [...this.pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this.cam.tz = clamp(this.pinch.z * (d / this.pinch.d), 0.3, 1.9);
        this.cam.zoom = this.cam.tz;
      } else if (this.build) {
        const w = this.toWorld(nx, ny); this.updateGhost(w.x, w.y);
      } else if (pt.moved && this.pointers.size === 1) {
        this.cam.free = true;
        this.cam.x = clamp(this.cam.x - dx / this.cam.zoom, 0, WORLD_W);
        this.cam.y = clamp(this.cam.y - dy / this.cam.zoom, 0, WORLD_H);
        if (!this.store.ui.free) this.store.setUI({ free: true });
      }
    };
    const up = (e) => {
      const pt = this.pointers.get(e.pointerId);
      if (!pt) return;
      this.pointers.delete(e.pointerId);
      if (this.pointers.size < 2) this.pinch = null;
      if (e.type === 'pointercancel') return;
      const wasPinch = this.wasPinch; if (this.pointers.size === 0) this.wasPinch = false;
      if (!pt.moved && performance.now() - pt.t0 < 500 && !wasPinch) {
        const w = this.toWorld(pt.x, pt.y);
        if (this.build) { this.updateGhost(w.x, w.y); if (!this.build.why && this.lastGhostTap && performance.now() - this.lastGhostTap < 900) this.confirmBuild(); this.lastGhostTap = performance.now(); }
        else this.tapAt(w.x, w.y);
      }
      if (this.pointers.size === 1) this.wasPinch = true;
    };
    const wheel = (e) => {
      e.preventDefault();
      const f = Math.exp(-e.deltaY * 0.0015);
      this.cam.tz = clamp(this.cam.tz * f, 0.3, 1.9);
    };
    const keyOk = (e) => !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName ?? '') && !e.target?.isContentEditable;
    const kd = (e) => {
      if (!keyOk(e)) return;
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(k)) { this.keys.add(k); e.preventDefault(); }
      if (e.repeat) return;
      if (this.store.ui.touch) this.store.setUI({ touch: false });
      game.audio.resume();
      if ((k === 'e' || k === ' ' || k === 'enter') && !this.store.ui.dialogue) { if (this.build) this.confirmBuild(); else this.interactNearest(); e.preventDefault(); }
      if (k === 'escape') { if (this.build) this.cancelBuild(); else if (this.store.ui.panel) A.closePanel(); else if (!this.store.ui.dialogue) A.openPanel('settings'); }
      if (k === 'i' && !this.blocked) A.openPanel('bag');
      if (k === 'b' && !this.blocked) A.openPanel('buildmenu');
      if ((k === '+' || k === '=') ) this.cam.tz = clamp(this.cam.tz * 1.2, 0.3, 1.9);
      if (k === '-') this.cam.tz = clamp(this.cam.tz / 1.2, 0.3, 1.9);
    };
    const ku = (e) => this.keys.delete(e.key.toLowerCase());
    const blur = () => this.keys.clear();
    const rs = () => this.resize();
    cv.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('keydown', kd);
    window.addEventListener('keyup', ku);
    window.addEventListener('blur', blur);
    window.addEventListener('resize', rs);
    const ro = new ResizeObserver(rs);
    ro.observe(cv);
    this.detach = () => {
      cv.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      cv.removeEventListener('wheel', wheel);
      window.removeEventListener('keydown', kd);
      window.removeEventListener('keyup', ku);
      window.removeEventListener('blur', blur);
      window.removeEventListener('resize', rs);
      ro.disconnect();
    };
  }
  setStick(x, y) { this.stick.x = x; this.stick.y = y; }
  zoomBy(f) { this.cam.tz = clamp(this.cam.tz * f, 0.3, 1.9); }
  recenter() { this.cam.free = false; this.store.setUI({ free: false }); }

  // ================= cập nhật =================
  update(dt) {
    this.time += dt;
    if (this.layoutDirty) this.relayout();
    const s = this.s;
    const f = this.fish;
    // ngày đêm
    const phase = ((Date.now() / 1000) % DAY_SECONDS) / DAY_SECONDS;
    const n = 0.5 - 0.5 * Math.cos(phase * TAU);
    this.night = this.forceNight === 'night' ? 1 : this.forceNight === 'day' ? 0 : clamp((n - 0.35) / 0.4, 0, 1);

    // điều khiển cá
    const k = this.keys;
    let ix = this.stick.x + ((k.has('d') || k.has('arrowright')) ? 1 : 0) - ((k.has('a') || k.has('arrowleft')) ? 1 : 0);
    let iy = this.stick.y + ((k.has('s') || k.has('arrowdown')) ? 1 : 0) - ((k.has('w') || k.has('arrowup')) ? 1 : 0);
    const mag = Math.hypot(ix, iy);
    if (mag > 1) { ix /= mag; iy /= mag; }
    let dvx = 0, dvy = 0;
    const SPEED = 235;
    if (mag > 0.08 && !this.build) {
      f.target = null; f.task = null;
      if (this.cam.free) this.recenter();
      dvx = ix * SPEED; dvy = iy * SPEED;
    } else if (f.target) {
      if (f.task && Math.hypot(f.x - f.task.gx, f.y - f.task.gy) <= f.task.reach) this.runAct(f.task);
      else {
        const dx = f.target.x - f.x, dy = f.target.y - f.y, d = Math.hypot(dx, dy);
        if (d < 8) f.target = null;
        else { const sp = Math.min(SPEED, d * 5 + 40); dvx = (dx / d) * sp; dvy = (dy / d) * sp; }
        f.stuckT += dt;
        if (f.stuckT > 0.5) { if (Math.hypot(f.x - f.lx, f.y - f.ly) < 6 && f.target) { f.target = null; f.task = null; this.emote(f, '?', 1200); } f.lx = f.x; f.ly = f.y; f.stuckT = 0; }
      }
    }
    f.vx += (dvx - f.vx) * Math.min(1, dt * 7);
    f.vy += (dvy - f.vy) * Math.min(1, dt * 7);
    f.x += f.vx * dt; f.y += f.vy * dt;
    this.pushOut(f, FISH_R);
    const sp = Math.hypot(f.vx, f.vy);
    f.swim += ((Math.min(1, sp / 200)) - f.swim) * Math.min(1, dt * 6);
    if (Math.abs(f.vx) > 14) f.dir = Math.sign(f.vx);
    const tAng = sp > 20 ? Math.atan2(f.vy, Math.max(30, Math.abs(f.vx))) * 0.8 : 0;
    f.ang += (clamp(tAng, -0.7, 0.7) - f.ang) * Math.min(1, dt * 8);
    f.blinkT -= dt; if (f.blinkT < 0) { f.blink = 1; if (f.blinkT < -0.12) { f.blink = 0; f.blinkT = 2 + Math.random() * 3; } }
    f.mood = Math.max(0, f.mood - dt);
    f.bubbleT -= dt;
    if (sp > 60 && f.bubbleT <= 0) { f.bubbleT = 0.16; this.p({ kind: 'bubble', x: f.x - f.dir * 40, y: f.y - 4, vx: -f.dir * 10, vy: -30 - Math.random() * 20, life: 1.1, size: 3 + Math.random() * 3, color: '#dff6ff' }); }
    if (this.marker) { this.marker.t += dt; if (this.marker.t > 0.7 || !f.target) this.marker = this.marker.t > 0.7 ? null : this.marker; }

    // camera
    const c = this.cam;
    c.zoom += (c.tz - c.zoom) * Math.min(1, dt * 8);
    if (!c.free) { c.x += (f.x - c.x) * Math.min(1, dt * 5); c.y += (f.y - c.y) * Math.min(1, dt * 5); }

    // cá nền
    for (const a of this.ambient) {
      a.ph += dt; a.x += a.vx * dt; a.y += Math.sin(a.ph * 0.7) * 12 * dt;
      if (a.x < -100) a.x = WORLD_W + 100; if (a.x > WORLD_W + 100) a.x = -100;
      a.face = a.vx >= 0 ? 1 : -1;
    }

    // vị trí lưu thầm lặng
    this.posT += dt;
    if (this.posT > 1.5) { this.posT = 0; s.pos = { x: Math.round(f.x), y: Math.round(f.y) }; }

    // nấu ăn
    this.cookT += dt;
    if (this.cookT >= 1) {
      this.cookT = 0;
      for (const b of s.buildings) {
        if (b.type !== 'diner') continue;
        const before = b.cook.recipe;
        const done = cookTick(s, b, 1);
        if (done) { this.store.touch(); this.store.emit(); const r = this.buildingRect(b); this.floatItem(r.x + r.w / 2, r.y + 10, done, 1); game.audio.play('pop'); }
        else if (before !== b.cook.recipe) this.store.touch();
      }
    }

    // khách vãng lai
    this.spawnT -= dt;
    if (this.spawnT <= 0) { this.spawnT = customerInterval(s) * (0.7 + Math.random() * 0.6); this.spawnCustomer(); }
    for (const cu of this.customers) this.updateCustomer(cu, dt);
    this.customers = this.customers.filter((cu) => !cu.dead);

    // hạt hiệu ứng
    for (const q of this.parts) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += q.g * dt; if (q.kind === 'bubble') q.vx += Math.sin(q.t * 6 + q.x) * 0.5; }
    this.parts = this.parts.filter((q) => q.t < q.life);
    if (this.parts.length < 160 && Math.random() < dt * 14) {
      const v = this.toWorld(Math.random() * this.w, this.h + 10);
      this.p({ kind: 'bubble', x: v.x, y: v.y, vx: 0, vy: -26 - Math.random() * 24, life: 7, size: 2 + Math.random() * 4, color: '#e6f8ff', amb: true });
    }

    // gợi ý tương tác gần nhất
    if (!this.blocked && !this.build) {
      const it = this.nearestInteractable();
      this.nearest = it;
      const label = it ? it.label : null;
      if ((this.store.ui.hint?.label ?? null) !== label) { this.store.ui.hint = it ? { label: it.label, kind: it.kind } : null; this.store.emit(); }
    } else if (this.store.ui.hint) { this.store.ui.hint = null; this.store.emit(); }
  }

  // ================= khách vãng lai =================
  spawnCustomer() {
    const s = this.s;
    if (this.customers.length >= MAX_CUSTOMERS) return;
    const shops = s.buildings.filter((b) => BUILDINGS[b.type].sells !== 'none' && shopItems(b).length);
    const parks = s.buildings.filter((b) => b.type === 'park');
    let pool = shops.length && (!parks.length || Math.random() < 0.7) ? shops : parks.length ? parks : shops;
    if (!pool.length) return;
    const b = pool[Math.floor(Math.random() * pool.length)];
    const r = this.buildingRect(b);
    const fromLeft = r.x + r.w / 2 < WORLD_W / 2 ? Math.random() < 0.7 : Math.random() < 0.3;
    const kind = CUSTOMER_KINDS[Math.floor(Math.random() * CUSTOMER_KINDS.length)];
    const colors = { seahorse: ['#ffb24a', '#ff7aa8', '#7ee0c4'], jelly: ['#ff9ad5', '#9ad5ff', '#c9a8ff'], shrimp: ['#ff9e8a', '#ffb870'] };
    const cu = { id: this._id++, kind, pal: CUSTOMER_PALS[Math.floor(Math.random() * CUSTOMER_PALS.length)], color: (colors[kind] ?? [])[Math.floor(Math.random() * 3)] ?? '#ff9ad5', x: fromLeft ? 30 : WORLD_W - 30, y: clamp(r.y + r.h + 40 + (Math.random() - 0.5) * 160, 80, WORLD_H - 60), face: fromLeft ? 1 : -1, scale: 0.9 + Math.random() * 0.25, state: 'in', bid: b.id, wait: 0, age: 0, speed: 85 + Math.random() * 40, moving: true, ang: 0 };
    this.customers.push(cu);
  }
  updateCustomer(cu, dt) {
    const s = this.s, b = S.buildingById(s, cu.bid);
    cu.age += dt;
    if (cu.age > 60) cu.dead = true;
    let tx, ty;
    if (cu.state === 'out' || !b) { cu.state = 'out'; tx = cu.face > 0 ? WORLD_W + 80 : -80; ty = cu.y; }
    else { const r = this.buildingRect(b); tx = r.x + r.w / 2 + (cu.id % 5 - 2) * 14; ty = r.y + r.h + 30 + (cu.id % 3) * 8; }
    const dx = tx - cu.x, dy = ty - cu.y, d = Math.hypot(dx, dy);
    if (cu.state === 'in' && d < 10) { cu.state = 'shop'; cu.wait = b && b.type === 'park' ? 4.5 : 1.6 + Math.random() * 0.8; cu.moving = false; }
    if (cu.state === 'shop') {
      cu.wait -= dt;
      if (cu.wait <= 0) this.finishCustomer(cu, b);
    } else if (d > 4) {
      const sp = cu.state === 'out' ? cu.speed * 1.2 : cu.speed;
      cu.x += (dx / d) * sp * dt; cu.y += (dy / d) * sp * dt;
      cu.face = dx >= 0 ? 1 : -1;
      cu.ang = Math.atan2(dy, Math.max(30, Math.abs(dx))) * 0.6;
      cu.moving = true;
    }
    if (cu.state === 'out' && (cu.x < -60 || cu.x > WORLD_W + 60)) cu.dead = true;
  }
  finishCustomer(cu, b) {
    cu.state = 'out';
    cu.face = cu.x > WORLD_W / 2 ? 1 : -1;
    if (!b) return;
    let res;
    this.store.commit((st) => { res = serveCustomer(st, S.buildingById(st, b.id)); });
    const r = this.buildingRect(b);
    if (res.ok) {
      this.emote(cu, res.tip ? '♪' : '♥', 1600);
      this.p({ kind: 'coin', x: r.x + r.w / 2 + (Math.random() - 0.5) * 40, y: r.y + r.h * 0.6, vx: (Math.random() - 0.5) * 40, vy: -120, g: 300, life: 0.9, size: 18 });
      game.audio.play('coin');
    } else {
      this.emote(cu, res.reason === 'price' ? 'Đắt quá!' : res.reason === 'empty' ? 'Hết hàng!' : '…', 1800);
      if (res.reason === 'price') game.audio.play('nope');
    }
  }
}
Object.assign(Engine.prototype, renderMethods);
