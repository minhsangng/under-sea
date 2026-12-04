// Vẽ thế giới: nền cát, đất, vật thể (sắp theo chiều sâu), hiệu ứng, ánh sáng, ngày đêm.
import { BUILDINGS, GRID_COLS, GRID_ROWS, PLOT, TILE, WORLD_H, WORLD_W, plotId, plotOrigin, landPrice } from './data.js';
import * as S from './state.js';
import { TAU, ell, glow, groundShadow, rad, rgba, rr, text } from './art_core.js';
import { PAL, drawCrab, drawCustomer, drawFish, drawSquid, drawTurtle } from './art_creatures.js';
import { drawCoin, drawConch, drawCoral, drawItem, drawPebbles, drawRock, drawScallop, drawSeaweed, drawSpot, drawStarfish, drawUrchin } from './art_world.js';
import { drawCave, drawCrabShop, drawDiner, drawForSale, drawOc, drawPark, drawSchool, drawSquidPost, drawStall, drawStall as _s, star4 } from './art_buildings.js';
import { currentStep } from './quests.js';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export function paintBuilding(ctx, t, b, def, night, extra = {}) {
  const w = def.w * TILE, h = def.h * TILE, lvl = b.lvl ?? 1;
  if (b.type === 'stall') {
    const items = Object.entries(b.stock ?? {}).sort((x, y) => y[1] - x[1]).map(([id]) => id);
    return drawStall(ctx, t, { w, h, lvl, items, night });
  }
  if (b.type === 'diner') return drawDiner(ctx, t, { w, h, lvl, night, cooking: !!b.cook?.recipe });
  return drawPark(ctx, t, { w, h, lvl, night });
}

export const renderMethods = {
  render() {
    const { ctx, cv, w, h, dpr, cam } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#082f4d';
    ctx.fillRect(0, 0, cv.width, cv.height);
    const z = cam.zoom * dpr;
    ctx.setTransform(z, 0, 0, z, (dpr * w) / 2 - cam.x * z, (dpr * h) / 2 - cam.y * z);
    const hw = w / 2 / cam.zoom, hh = h / 2 / cam.zoom;
    this.view = { x0: cam.x - hw, y0: cam.y - hh, x1: cam.x + hw, y1: cam.y + hh };
    ctx.__lights = [];
    this.drawGround();
    this.drawPlots();
    this.drawWorldObjects();
    this.drawParticles();
    this.drawBuildGhost();
    this.drawCaustics();
    this.drawWorldUI();
    // lớp nước: tia sáng + tối ban đêm (màn hình)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawRays();
    this.drawTint();
    // đèn sáng rực (vẽ sau lớp tối)
    ctx.globalCompositeOperation = 'lighter';
    for (const l of ctx.__lights) {
      ctx.setTransform(l.m);
      ctx.fillStyle = rad(ctx, l.x, l.y, 0, l.r, [[0, rgba(l.color, l.a)], [0.4, rgba(l.color, l.a * 0.35)], [1, rgba(l.color, 0)]]);
      ctx.beginPath(); ctx.arc(l.x, l.y, l.r, 0, TAU); ctx.fill();
    }
    ctx.__lights = null;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawScreenUI();
  },

  drawGround() {
    const { ctx } = this;
    ctx.fillStyle = this.sand;
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    for (const [x, y, w, h, g] of this.edgeG) { ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
  },

  drawPlots() {
    const { ctx } = this;
    const s = this.s, t = this.time;
    ctx.save();
    for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) {
      const id = plotId(c, r), o = plotOrigin(c, r);
      if (o.x > this.view.x1 || o.y > this.view.y1 || o.x + PLOT < this.view.x0 || o.y + PLOT < this.view.y0) continue;
      const owned = S.plotOwned(s, id), fixed = S.isFixedPlot(id) && !owned;
      if (!owned && !fixed) continue;
      rr(ctx, o.x + 6, o.y + 6, PLOT - 12, PLOT - 12, 26);
      ctx.fillStyle = fixed ? 'rgba(110,84,56,.18)' : 'rgba(255,250,225,.2)';
      ctx.fill();
      ctx.setLineDash([14, 10]);
      ctx.lineWidth = 3;
      ctx.strokeStyle = fixed ? 'rgba(90,64,40,.4)' : 'rgba(140,100,50,.38)';
      ctx.stroke();
    }
    for (const p of this.buyable) {
      rr(ctx, p.x + 6, p.y + 6, PLOT - 12, PLOT - 12, 26);
      ctx.fillStyle = 'rgba(255,255,255,.05)';
      ctx.fill();
      ctx.setLineDash([10, 12]);
      ctx.lineDashOffset = -t * 10;
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = `rgba(255,214,90,${0.55 + Math.sin(t * 3) * 0.2})`;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    if (this.build) {
      ctx.strokeStyle = 'rgba(255,255,255,.28)';
      ctx.lineWidth = 1;
      for (let c = 0; c < GRID_COLS; c++) for (let r = 0; r < GRID_ROWS; r++) {
        if (!S.plotOwned(s, plotId(c, r))) continue;
        const o = plotOrigin(c, r);
        ctx.beginPath();
        for (let i = 0; i <= PLOT / TILE; i++) { ctx.moveTo(o.x + i * TILE, o.y); ctx.lineTo(o.x + i * TILE, o.y + PLOT); ctx.moveTo(o.x, o.y + i * TILE); ctx.lineTo(o.x + PLOT, o.y + i * TILE); }
        ctx.stroke();
      }
    }
    ctx.restore();
  },

  drawDecor(d) {
    const { ctx } = this, t = this.time;
    switch (d.kind) {
      case 'seaweed': return drawSeaweed(ctx, t, { x: d.x, y: d.y, h: d.h, seed: d.seed, color: d.color, blades: d.blades });
      case 'coral': return drawCoral(ctx, t, { x: d.x, y: d.y, type: d.type, seed: d.seed, color: d.color, size: d.size });
      case 'rock': return drawRock(ctx, { x: d.x, y: d.y, w: d.w, h: d.h, seed: d.seed, tone: d.tone, moss: d.moss });
      case 'scallop': return drawScallop(ctx, { x: d.x, y: d.y, size: d.size, rot: d.rot, color: d.color });
      case 'conch': return drawConch(ctx, { x: d.x, y: d.y, size: d.size, rot: d.rot });
      case 'star': return drawStarfish(ctx, { x: d.x, y: d.y, size: d.size, rot: d.rot, color: d.color });
      case 'urchin': return drawUrchin(ctx, t, { x: d.x, y: d.y, size: 20 });
      case 'pebbles': return drawPebbles(ctx, { x: d.x, y: d.y, seed: d.seed });
    }
  },

  drawWorldObjects() {
    const { ctx } = this;
    const s = this.s, t = this.time, V = this.view, night = this.night;
    const inV = (x, y, m = 180) => x > V.x0 - m && x < V.x1 + m && y > V.y0 - m && y < V.y1 + m + 240;
    const L = [];
    for (const d of this.decorVis) if (inV(d.x, d.y, d.kind === 'rock' && d.ring ? 360 : 160)) L.push([d.y, () => this.drawDecor(d)]);
    const now = Date.now();
    for (const sp of this.spotVis) if (inV(sp.x, sp.y)) L.push([sp.y, () => drawSpot(ctx, t, { x: sp.x, y: sp.y, kind: sp.kind, seed: sp.seed, ready: (s.cool[sp.id] ?? 0) <= now })]);
    const F = this.fixed;
    const at = (f, fn, yOff = 0) => { if (inV(f.x + (f.w ?? 0) / 2, f.y + (f.h ?? 0))) L.push([f.y + (f.h ?? 0) + yOff, () => { ctx.save(); ctx.translate(f.x, f.y); fn(); ctx.restore(); }]); };
    at(F.cave, () => drawCave(ctx, t, { w: 240, h: 180, night }));
    at({ x: F.oc.x, y: F.oc.y }, () => drawOc(ctx, t, { night, scale: 1.1, x: 0, y: 0 }), 44);
    at(F.crabShop, () => drawCrabShop(ctx, t, { w: 360, h: 200, night }));
    at(F.squidPost, () => drawSquidPost(ctx, t, { w: 360, h: 200, night, orders: s.orders.length }));
    at(F.school, () => drawSchool(ctx, t, { w: 360, h: 220, night }));
    const N = this.npc;
    const talk = this.store.ui.dialogue?.lines?.[this.store.ui.dialogue.i]?.who;
    L.push([N.crab.y, () => { drawCrab(ctx, t, { x: N.crab.x, y: N.crab.y, scale: 0.95, talk: talk === 'crab' ? 1 : 0, face: N.crab.face }); this.npcTag(N.crab, 'Cua Càng', !s.flags.crab); }]);
    L.push([N.squid.y, () => { drawSquid(ctx, t, { x: N.squid.x, y: N.squid.y, scale: 0.9, talk: talk === 'squid' ? 1 : 0, face: N.squid.face }); this.npcTag(N.squid, 'Mực Tím', !s.flags.squid, -122); }]);
    L.push([N.turtle.y, () => { drawTurtle(ctx, t, { x: N.turtle.x, y: N.turtle.y, scale: 0.9, face: N.turtle.face, sleepy: !s.flags.turtle || Math.sin(t * 0.25) > 0.2 }); this.npcTag(N.turtle, 'Rùa Già', false, -70); }]);
    for (const b of s.buildings) {
      const def = BUILDINGS[b.type], r = this.buildingRect(b);
      if (inV(r.x + r.w / 2, r.y + r.h)) L.push([r.y + r.h, () => { ctx.save(); ctx.translate(r.x, r.y); paintBuilding(ctx, t, b, def, night); ctx.restore(); }]);
    }
    for (const p of this.buyable) {
      const px = p.x + PLOT / 2, py = p.y + PLOT / 2 + 60;
      if (inV(px, py)) L.push([py, () => { ctx.save(); ctx.translate(px, py); drawForSale(ctx, t, { price: landPrice(s.bought) }); ctx.restore(); }]);
    }
    for (const a of this.ambient) if (inV(a.x, a.y, 120)) L.push([a.y - 2000, () => { ctx.save(); ctx.globalAlpha = 0.62; drawFish(ctx, t + a.ph, { x: a.x, y: a.y, dir: a.face, scale: a.scale, swim: 0.5, pal: PAL[a.pal] }); ctx.restore(); }]);
    for (const cu of this.customers) L.push([cu.y, () => { groundShadow(ctx, cu.x, cu.y + 26, 22, 6, 0.18); drawCustomer(ctx, t + cu.id, cu); if (cu.say && cu.say.until > this.time) this.bubble(cu.x, cu.y - 46, cu.say.text, 13); }]);
    const f = this.fish;
    L.push([f.y, () => {
      groundShadow(ctx, f.x, f.y + 32, 34, 9, 0.22);
      drawFish(ctx, t, { x: f.x, y: f.y, dir: f.dir, ang: f.ang, scale: 1, swim: f.swim, pal: PAL.clown, blink: f.blink, mood: f.mood > 0 ? 1 : 0 });
      this.tag(f.x, f.y - 56, s.name, '#fff7d6');
      if (f.say && f.say.until > this.time) this.bubble(f.x, f.y - 78, f.say.text, 15);
    }]);
    L.sort((a, b) => a[0] - b[0]);
    for (const [, fn] of L) fn();
  },

  tag(x, y, str, color = '#fff') {
    const { ctx } = this;
    ctx.save();
    ctx.font = '800 13px Nunito, "Baloo 2", "Trebuchet MS", system-ui, sans-serif';
    const w = ctx.measureText(str).width + 16;
    rr(ctx, x - w / 2, y - 11, w, 22, 11);
    ctx.fillStyle = 'rgba(6,36,66,.62)';
    ctx.fill();
    text(ctx, str, x, y + 1, { size: 13, color });
    ctx.restore();
  },
  npcTag(n, name, alert, dy = -100) {
    const { ctx } = this;
    this.tag(n.x, n.y + dy, name, '#fff7d6');
    if (alert) {
      const b = Math.sin(this.time * 5) * 4;
      ctx.save();
      ctx.beginPath(); ctx.arc(n.x, n.y + dy - 28 + b, 13, 0, TAU); ctx.fillStyle = '#ffd34a'; ctx.fill(); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.4; ctx.stroke();
      text(ctx, '!', n.x, n.y + dy - 27 + b, { size: 18, color: '#5a3500' });
      ctx.restore();
    }
  },
  bubble(x, y, str, size = 14) {
    const { ctx } = this;
    ctx.save();
    ctx.font = `800 ${size}px Nunito, "Baloo 2", "Trebuchet MS", system-ui, sans-serif`;
    const w = Math.max(30, ctx.measureText(str).width + 20), h = size + 14;
    rr(ctx, x - w / 2, y - h, w, h, h / 2);
    ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    ctx.strokeStyle = 'rgba(20,70,110,.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 6, y - 2); ctx.lineTo(x, y + 8); ctx.lineTo(x + 6, y - 2); ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fill();
    text(ctx, str, x, y - h / 2 + 1, { size, color: '#1e4a66' });
    ctx.restore();
  },

  drawParticles() {
    const { ctx } = this;
    for (const q of this.parts) {
      const k = q.t / q.life, a = clamp(1 - k, 0, 1);
      ctx.save();
      if (q.kind === 'bubble') {
        const al = q.amb ? Math.min(1, q.t * 2) * (1 - k * 0.3) * 0.55 : a * 0.8;
        ctx.globalAlpha = al;
        ctx.beginPath(); ctx.arc(q.x, q.y, q.size, 0, TAU);
        ctx.fillStyle = 'rgba(210,244,255,.25)'; ctx.fill();
        ctx.strokeStyle = '#e6f8ff'; ctx.lineWidth = 1.4; ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.beginPath(); ctx.arc(q.x - q.size * 0.3, q.y - q.size * 0.3, q.size * 0.25, 0, TAU); ctx.fill();
      } else if (q.kind === 'dust') {
        ctx.globalAlpha = a * 0.6; ctx.fillStyle = q.color; ctx.beginPath(); ctx.arc(q.x, q.y, q.size * (0.6 + k), 0, TAU); ctx.fill();
      } else if (q.kind === 'spark') {
        ctx.globalAlpha = a; star4(ctx, q.x, q.y, q.size * (1 + Math.sin(q.t * 18) * 0.2), q.color);
      } else if (q.kind === 'coin') {
        ctx.globalAlpha = Math.min(1, a * 2); ctx.translate(q.x, q.y); ctx.scale(Math.abs(Math.cos(q.t * 9)) * 0.7 + 0.3, 1); drawCoin(ctx, 0, 0, q.size);
      } else if (q.kind === 'text') {
        ctx.globalAlpha = Math.min(1, a * 2.2); text(ctx, q.text, q.x, q.y, { size: q.size, color: q.color, stroke: 'rgba(40,20,0,.75)' });
      } else if (q.kind === 'item') {
        ctx.globalAlpha = Math.min(1, a * 2.2); drawItem(ctx, q.id, q.x - 14, q.y, q.size); text(ctx, q.text, q.x + 14, q.y + 2, { size: 20, color: '#fff', stroke: 'rgba(0,40,60,.8)', align: 'left' });
      }
      ctx.restore();
    }
  },

  drawBuildGhost() {
    const b = this.build; if (!b) return;
    const { ctx } = this;
    const def = BUILDINGS[b.type], x = b.tx * TILE, y = b.ty * TILE, w = def.w * TILE, h = def.h * TILE;
    ctx.save();
    ctx.fillStyle = b.why ? 'rgba(255,70,70,.32)' : 'rgba(70,255,150,.28)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = b.why ? '#ff5a5a' : '#46f09a'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.strokeRect(x, y, w, h); ctx.setLineDash([]);
    ctx.globalAlpha = 0.72; ctx.translate(x, y);
    paintBuilding(ctx, this.time, { type: b.type, lvl: 1, stock: {}, cook: null }, def, this.night);
    ctx.restore();
  },

  drawCaustics() {
    const { ctx } = this, t = this.time, V = this.view;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.04 * (1 - this.night * 0.6);
    for (const [sx, sy, sc] of [[14, 9, 1.8], [-11, 7, 2.6]]) {
      this.caustic.setTransform(new DOMMatrix().translate(t * sx, t * sy).scale(sc));
      ctx.fillStyle = this.caustic;
      ctx.fillRect(V.x0, V.y0, V.x1 - V.x0, V.y1 - V.y0);
    }
    ctx.restore();
  },

  drawWorldUI() {
    const { ctx } = this, t = this.time;
    const s = this.s;
    // biểu tượng Sò trên công trình có tiền trong két
    for (const b of s.buildings) {
      if (b.cash <= 0) continue;
      const r = this.buildingRect(b);
      const full = b.cash >= S.levelCap(b, 'cash');
      const bob = Math.sin(t * 4 + b.id) * 4;
      const x = r.x + r.w / 2, y = r.y - 18 + bob;
      ctx.save();
      glow(ctx, x, y, 44, '#ffe27a', 0.5);
      ctx.beginPath(); ctx.arc(x, y, 24, 0, TAU); ctx.fillStyle = full ? 'rgba(255,120,70,.95)' : 'rgba(255,248,214,.95)'; ctx.fill(); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 3; ctx.stroke();
      drawCoin(ctx, x, y - 2, 30);
      this.tag(x, y + 34, full ? `${b.cash} · Đầy!` : `${b.cash}`, '#ffe27a');
      ctx.restore();
    }
    // vòng chạm
    if (this.marker) {
      const k = this.marker.t / 0.7;
      ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(this.marker.x, this.marker.y, 10 + k * 34, 0, TAU); ctx.stroke(); ctx.restore();
    }
    // gợi ý vật tương tác gần nhất
    const it = this.nearest;
    if (it && !this.build && !this.blocked) {
      const dy = it.kind === 'spot' ? -56 : it.kind === 'npc' ? -150 : it.kind === 'building' ? -30 : -70;
      const x = it.kind === 'building' ? it.gx : it.x, y = (it.kind === 'building' ? it.gy : it.y) + dy + Math.sin(t * 5) * 3;
      ctx.save();
      ctx.font = '800 14px Nunito, "Baloo 2", system-ui, sans-serif';
      const w = ctx.measureText(it.label).width + (this.store.ui.touch ? 22 : 54);
      rr(ctx, x - w / 2, y - 16, w, 32, 16); ctx.fillStyle = 'rgba(255,248,214,.97)'; ctx.fill(); ctx.strokeStyle = '#8a5a00'; ctx.lineWidth = 2.4; ctx.stroke();
      text(ctx, it.label, x + (this.store.ui.touch ? 0 : 14), y + 1, { size: 14, color: '#5a3500' });
      if (!this.store.ui.touch) { rr(ctx, x - w / 2 + 8, y - 11, 22, 22, 6); ctx.fillStyle = '#ffd34a'; ctx.fill(); ctx.stroke(); text(ctx, 'E', x - w / 2 + 19, y + 1, { size: 13, color: '#5a3500' }); }
      ctx.restore();
    }
  },

  drawRays() {
    const { ctx, w, h } = this, t = this.time;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const k = 1 - this.night * 0.85;
    for (let i = 0; i < 5; i++) {
      const x0 = (i * 0.24 - 0.05 + Math.sin(t * 0.18 + i * 1.7) * 0.04) * w;
      const wd = 70 + i * 22, drift = h * 0.55;
      const g = ctx.createLinearGradient(x0, 0, x0 + drift, h);
      g.addColorStop(0, `rgba(190,240,255,${0.16 * k})`); g.addColorStop(0.6, `rgba(190,240,255,${0.05 * k})`); g.addColorStop(1, 'rgba(190,240,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + wd, 0); ctx.lineTo(x0 + wd + drift, h); ctx.lineTo(x0 + drift - wd * 0.4, h); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  },

  drawTint() {
    const { ctx, w, h } = this, n = this.night;
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = `rgb(${Math.round(255 - 150 * n)},${Math.round(255 - 118 * n)},${Math.round(255 - 36 * n)})`;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = 'rgba(18,110,160,.1)';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    g.addColorStop(0, 'rgba(3,26,56,0)'); g.addColorStop(1, 'rgba(3,26,56,.5)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.restore();
  },

  questTarget() {
    const st = currentStep(this.s);
    if (!st || this.build || this.store.ui.dialogue) return null;
    const N = this.npc, f = this.fish, H = plotOrigin(2, 1);
    const near = (list) => list.reduce((b, p) => (!b || Math.hypot(p.x - f.x, p.y - f.y) < Math.hypot(b.x - f.x, b.y - f.y) ? p : b), null);
    switch (st.id) {
      case 'meet': case 'blueprint': return { x: N.crab.x, y: N.crab.y - 120 };
      case 'sell': return { x: N.squid.x, y: N.squid.y - 140 };
      case 'forage': { const now = Date.now(); const p = near(this.spotVis.filter((q) => q.kind === 'plankton' && (this.s.cool[q.id] ?? 0) <= now)); return p && { x: p.x, y: p.y - 40 }; }
      case 'build': return { x: H.x + 240, y: H.y + 330 };
      case 'stock': case 'cash': { const b = this.s.buildings.find((q) => q.type === 'stall'); if (!b) return null; const r = this.buildingRect(b); return { x: r.x + r.w / 2, y: r.y - 50 }; }
      case 'land': { const p = near(this.buyable.map((q) => ({ x: q.x + PLOT / 2, y: q.y + PLOT / 2 - 40 }))); return p; }
      default: return null;
    }
  },

  drawScreenUI() {
    const { ctx, w, h, cam } = this;
    const tg = this.questTarget();
    if (!tg) return;
    const sx = w / 2 + (tg.x - cam.x) * cam.zoom, sy = h / 2 + (tg.y - cam.y) * cam.zoom;
    const m = 56, t = this.time;
    const top = m + 44, bot = h - m - 76; // vùng an toàn (tránh HUD ở trên và nút ở dưới)
    ctx.save();
    const inside = sx > m && sx < w - m && sy > top && sy < bot;
    if (inside) {
      const b = Math.sin(t * 5) * 6;
      ctx.translate(sx, sy + b);
      ctx.beginPath(); ctx.moveTo(0, 18); ctx.lineTo(-16, -6); ctx.lineTo(-6, -6); ctx.lineTo(-6, -22); ctx.lineTo(6, -22); ctx.lineTo(6, -6); ctx.lineTo(16, -6); ctx.closePath();
      ctx.fillStyle = '#ffd34a'; ctx.fill(); ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    } else {
      // chiếu tia từ tâm màn hình tới mục tiêu cho tới khi chạm biên vùng an toàn
      const dx = sx - w / 2, dy = sy - h / 2;
      const bx = w / 2 - m, by = dy < 0 ? h / 2 - top : bot - h / 2;
      const k = Math.min(Math.abs(dx) > 1e-3 ? bx / Math.abs(dx) : Infinity, Math.abs(dy) > 1e-3 ? by / Math.abs(dy) : Infinity);
      const a = Math.atan2(dy, dx);
      ctx.translate(w / 2 + dx * k, h / 2 + dy * k); ctx.rotate(a);
      ctx.beginPath(); ctx.moveTo(22, 0); ctx.lineTo(-10, -18); ctx.lineTo(-2, 0); ctx.lineTo(-10, 18); ctx.closePath();
      ctx.fillStyle = '#ffd34a'; ctx.fill(); ctx.strokeStyle = '#7a4a00'; ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.stroke();
    }
    ctx.restore();
  },
};
