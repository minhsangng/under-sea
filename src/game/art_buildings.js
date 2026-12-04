import { TAU, ell, glow, groundShadow, lin, mulberry32, rad, rgba, rr, shade, smooth, text } from './art_core.js';
import { drawCoin, drawItem, drawRock, drawScallop, drawSeaweed, drawCoral } from './art_world.js';

const WOOD = { top: '#c98a52', mid: '#a56a38', bot: '#7a4a24', edge: '#4a2a12' };

function planks(ctx, x, y, w, h, base = WOOD, n = 5, r = 4) {
  ctx.save();
  rr(ctx, x, y, w, h, r); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, y, 0, y + h, [[0, base.top], [0.5, base.mid], [1, base.bot]]); ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = rgba(base.edge, 0.55); ctx.lineWidth = 1.6;
  for (let i = 1; i < n; i++) { const yy = y + (h / n) * i; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + w, yy); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,255,255,.12)';
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(x + 6, y + (h / n) * (i + 0.3)); ctx.lineTo(x + w * 0.6, y + (h / n) * (i + 0.3)); ctx.stroke(); }
  ctx.restore();
  rr(ctx, x, y, w, h, r); ctx.strokeStyle = base.edge; ctx.lineWidth = 2.4; ctx.stroke();
}

export function lantern(ctx, t, x, y, night = 0, color = '#ffd36a', r = 8) {
  const fl = 0.9 + Math.sin(t * 3 + x) * 0.1;
  ctx.save();
  ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x, y - r * 1.6); ctx.lineTo(x, y - r * 0.9); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.3, 1, r, [[0, '#ffffff'], [0.4, color], [1, shade(color, -0.25)]]); ctx.fill();
  ctx.strokeStyle = rgba('#5a3a10', 0.8); ctx.lineWidth = 1.6; ctx.stroke();
  ctx.restore();
  glow(ctx, x, y, r * (4 + night * 6) * fl, color, 0.28 + night * 0.4);
}

function scallopAwning(ctx, x, y, w, h, c1, c2, n = 6) {
  const sw = w / n;
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * sw, y); ctx.lineTo(x + (i + 1) * sw, y); ctx.lineTo(x + (i + 1) * sw, y + h);
    ctx.arc(x + (i + 0.5) * sw, y + h, sw / 2, 0, Math.PI); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, y, 0, y + h + sw / 2, [[0, shade(i % 2 ? c2 : c1, 0.15)], [1, i % 2 ? c2 : c1]]); ctx.fill();
    ctx.strokeStyle = rgba('#3a1f10', 0.55); ctx.lineWidth = 1.6; ctx.stroke();
  }
}

function sign(ctx, x, y, w, h, str, size = 13, bg = '#6b3f1f') {
  ctx.save();
  rr(ctx, x - w / 2, y - h / 2, w, h, 6);
  ctx.fillStyle = lin(ctx, 0, y - h / 2, 0, y + h / 2, [[0, shade(bg, 0.25)], [1, bg]]); ctx.fill();
  ctx.strokeStyle = '#2a1608'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, x - w / 2 + 3, y - h / 2 + 3, w - 6, h * 0.3, 4); ctx.fill();
  text(ctx, str, x, y + 1, { size, color: '#fff2c4', stroke: 'rgba(40,20,5,.8)' });
  ctx.restore();
}

// ---------- Hang đá (nhà của cá) ----------
export function drawCave(ctx, t, { w = 240, h = 180, night = 0 } = {}) {
  groundShadow(ctx, w / 2, h - 6, w * 0.5, 14, 0.3);
  drawRock(ctx, { x: 36, y: h - 14, w: 90, h: 76, seed: 11, tone: '#6a8091' });
  drawRock(ctx, { x: w - 38, y: h - 14, w: 100, h: 86, seed: 12, tone: '#6a8091' });
  drawRock(ctx, { x: w / 2, y: h - 8, w: w * 0.92, h: 150, seed: 13, tone: '#738a9c', moss: true });
  drawRock(ctx, { x: w / 2 + 6, y: 70, w: 150, h: 70, seed: 14, tone: '#7c93a5', moss: true });
  // cửa hang
  ctx.save();
  ctx.beginPath(); ctx.moveTo(78, h - 10); ctx.lineTo(78, 112); ctx.quadraticCurveTo(78, 76, 120, 76); ctx.quadraticCurveTo(162, 76, 162, 112); ctx.lineTo(162, h - 10); ctx.closePath();
  ctx.fillStyle = rad(ctx, 120, h - 20, 4, 90, [[0, '#ffcf7a'], [0.3, '#b86a3a'], [0.7, '#2a2438'], [1, '#0a1220']]); ctx.fill();
  ctx.strokeStyle = '#2b3a48'; ctx.lineWidth = 4; ctx.stroke();
  ctx.clip();
  // giường rong + gối
  rr(ctx, 92, h - 40, 56, 18, 8); ctx.fillStyle = '#5ab47a'; ctx.fill(); ctx.strokeStyle = '#2d6a45'; ctx.lineWidth = 2; ctx.stroke();
  rr(ctx, 94, h - 46, 22, 12, 6); ctx.fillStyle = '#fff4dc'; ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.22)'; ell(ctx, 130, h - 36, 12, 3); ctx.fill();
  ctx.restore();
  // viền đá cửa hang
  for (let i = 0; i < 9; i++) { const a = Math.PI + (i / 8) * Math.PI; drawRock(ctx, { x: 120 + Math.cos(a) * 44, y: 112 + Math.sin(a) * 34 * 0.95 + 0, w: 22, h: 16, seed: 20 + i, tone: '#8aa0b2' }); }
  lantern(ctx, t, 62, 118, night, '#ffd36a'); lantern(ctx, t, 178, 118, night, '#ffd36a');
  glow(ctx, 120, h - 30, 70, '#ffb85a', 0.2 + night * 0.35);
  drawSeaweed(ctx, t, { x: 30, y: 96, h: 40, seed: 5, blades: 3 }); drawSeaweed(ctx, t, { x: 212, y: 100, h: 46, seed: 6, color: '#41b07a', blades: 3 });
  drawCoral(ctx, t, { x: 188, y: 70, type: 'anemone', seed: 3, color: '#ff7ac8', size: 0.7 });
  sign(ctx, 120, 62, 46, 20, 'Nhà', 12, '#7a4a24');
}

// ---------- Ốc Vọng Tinh ----------
export function drawOc(ctx, t, { x = 0, y = 0, scale = 1, night = 0, pulse = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  const bob = Math.sin(t * 1.4) * 5;
  groundShadow(ctx, 0, 40 - bob * 0.2, 30, 8, 0.25);
  drawRock(ctx, { x: 0, y: 44, w: 70, h: 30, seed: 31, tone: '#8aa0b2' });
  glow(ctx, 0, -6 + bob, 80 * pulse, '#c9a8ff', 0.28 + night * 0.25);
  ctx.translate(0, -6 + bob);
  // vòng quỹ đạo phía sau
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 38, 50, 0.2, Math.PI, TAU); ctx.stroke();
  // thân ốc: nón xoắn
  ctx.beginPath(); ctx.moveTo(-14, 12); ctx.quadraticCurveTo(-18, -22, 4, -42); ctx.quadraticCurveTo(24, -22, 22, 12); ctx.quadraticCurveTo(4, 24, -14, 12); ctx.closePath();
  ctx.fillStyle = lin(ctx, -14, 0, 24, 0, [[0, '#ffffff'], [0.6, '#eadfff'], [1, '#b9a2e8']]); ctx.fill(); ctx.strokeStyle = '#8a74c0'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,215,90,.9)'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(4, -28 + i * 11, 6 + i * 3.5, 3 + i * 0.7, -0.1, 0.1, Math.PI - 0.1); ctx.stroke(); }
  // miệng ốc: thiên hà tím
  ctx.save(); ctx.translate(2, 14); ctx.rotate(-0.25);
  ell(ctx, 0, 0, 26, 18); ctx.fillStyle = rad(ctx, 0, 0, 1, 26, [[0, '#ff9be8'], [0.35, '#8a4ff0'], [0.75, '#3b2a9a'], [1, '#1c1466']]); ctx.fill();
  ctx.strokeStyle = '#ffd35a'; ctx.lineWidth = 3.2; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.fillStyle = '#fff';
  const rnd = mulberry32(5); for (let i = 0; i < 12; i++) { const a = rnd() * TAU, r = rnd() * 20; ctx.globalAlpha = 0.5 + 0.5 * Math.sin(t * 3 + i); ell(ctx, Math.cos(a) * r, Math.sin(a) * r * 0.7, 1, 1); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1;
  star4(ctx, 0, 0, 9 + Math.sin(t * 2) * 2, '#fff');
  ctx.restore();
  // vòng vàng
  ctx.strokeStyle = '#f2c14a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(0, 4, 40, 15, -0.18, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1.4; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, 0, 38, 50, 0.2, 0, Math.PI); ctx.stroke();
  for (let i = 0; i < 5; i++) { const a = t * 0.9 + i * 1.3; star4(ctx, Math.cos(a) * 42, -6 + Math.sin(a * 1.2) * 44, 3 + (i % 2) * 2, '#fff', 0.5 + 0.5 * Math.sin(t * 3 + i)); }
  ctx.restore();
}
export function star4(ctx, x, y, r, color = '#fff', alpha = 1) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = color; ctx.translate(x, y);
  ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0); ctx.quadraticCurveTo(r * 0.12, r * 0.12, 0, r); ctx.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0); ctx.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r); ctx.fill();
  ctx.restore();
}

// ---------- Quầy Sò ----------
export function drawStall(ctx, t, { w = 180, h = 120, lvl = 1, items = [], night = 0 } = {}) {
  groundShadow(ctx, w / 2, h - 4, w * 0.52, 10, 0.28);
  // tường sau
  rr(ctx, 12, 28, w - 24, 54, 6); ctx.fillStyle = lin(ctx, 0, 28, 0, 82, [[0, '#d9b79a'], [1, '#b98e70']]); ctx.fill(); ctx.strokeStyle = '#6a4a38'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); rr(ctx, 12, 28, w - 24, 54, 6); ctx.clip(); ctx.strokeStyle = 'rgba(90,60,40,.3)'; ctx.lineWidth = 1.4;
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) { ctx.strokeRect(12 + c * 22 + (r % 2) * 11 - 11, 28 + r * 14, 22, 14); } ctx.restore();
  // kệ trên (cấp 2+)
  if (lvl >= 2) { planks(ctx, 24, 46, w - 48, 8, WOOD, 1, 2); for (let i = 0; i < 5; i++) { rr(ctx, 32 + i * 28, 32, 14, 14, 4); ctx.fillStyle = ['#7ee0c4', '#ffb48a', '#d4a8ff', '#ffe27a', '#8ed0ff'][i]; ctx.fill(); ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 1.6; ctx.stroke(); } }
  // quầy
  planks(ctx, 6, 70, w - 12, h - 78, WOOD, 4, 6);
  rr(ctx, 2, 62, w - 4, 12, 5); ctx.fillStyle = lin(ctx, 0, 62, 0, 74, [[0, '#e8b27a'], [1, '#b98250']]); ctx.fill(); ctx.strokeStyle = WOOD.edge; ctx.lineWidth = 2.4; ctx.stroke();
  if (lvl >= 3) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 3; rr(ctx, 2, 62, w - 4, 12, 5); ctx.stroke(); }
  // hàng trên quầy
  items.slice(0, 5).forEach((id, i) => drawItem(ctx, id, 28 + i * ((w - 56) / 4), 54, 26));
  // trụ + mái
  for (const px of [8, w - 14]) planks(ctx, px, 12, 7, h - 30, WOOD, 2, 2);
  scallopAwning(ctx, 0, 2, w, 22, '#ff6b6b', '#fff4e0', Math.round(w / 30));
  lantern(ctx, t, 12, 40, night); lantern(ctx, t, w - 12, 40, night);
  if (lvl >= 3) { for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ffd34a', '#7ee0c4', '#ff8fb3'][i % 3]; ctx.beginPath(); ctx.moveTo(14 + i * 28, 28); ctx.lineTo(24 + i * 28, 28); ctx.lineTo(19 + i * 28, 40); ctx.fill(); } }
  sign(ctx, w / 2, -4, 74, 20, 'Quầy Sò', 13);
}

// ---------- Quán Ăn Sò Điệp ----------
export function drawDiner(ctx, t, { w = 240, h = 180, lvl = 1, night = 0, cooking = false } = {}) {
  groundShadow(ctx, w / 2, h - 6, w * 0.5, 14, 0.3);
  rr(ctx, 6, h - 30, w - 12, 24, 10); ctx.fillStyle = lin(ctx, 0, h - 30, 0, h - 6, [[0, '#e8d5b0'], [1, '#c8aa7a']]); ctx.fill(); ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2.4; ctx.stroke();
  const shellCol = '#ffb7a0';
  // vỏ dưới
  ctx.beginPath(); ctx.moveTo(14, h - 28); ctx.bezierCurveTo(6, 70, w - 6, 70, w - 14, h - 28); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 70, 0, h - 28, [[0, shade(shellCol, 0.3)], [1, shade(shellCol, -0.1)]]); ctx.fill(); ctx.strokeStyle = '#a05a48'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = rgba('#a05a48', 0.5); ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(w / 2, h - 28); ctx.quadraticCurveTo(w / 2 + i * 14, 110, w / 2 + i * 22, 60); ctx.stroke(); } ctx.restore();
  // nội thất sáng đèn
  ctx.save(); ctx.beginPath(); ctx.moveTo(34, h - 30); ctx.quadraticCurveTo(w / 2, 72, w - 34, h - 30); ctx.closePath(); ctx.clip();
  ctx.fillStyle = lin(ctx, 0, 70, 0, h, [[0, '#ffe7a8'], [1, '#ffb866']]); ctx.fillRect(0, 60, w, h);
  ctx.fillStyle = 'rgba(80,40,20,.55)'; for (const tx of [64, 120, 176]) { ell(ctx, tx, h - 52, 14, 6); ctx.fill(); rr(ctx, tx - 3, h - 70, 6, 18, 2); ctx.fill(); }
  ctx.restore();
  // cửa
  ctx.beginPath(); ctx.moveTo(100, h - 6); ctx.lineTo(100, h - 52); ctx.quadraticCurveTo(120, h - 76, 140, h - 52); ctx.lineTo(140, h - 6); ctx.closePath();
  ctx.fillStyle = rad(ctx, 120, h - 16, 2, 40, [[0, '#fff2c0'], [1, '#e89a48']]); ctx.fill(); ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 3; ctx.stroke();
  // vỏ trên (nắp mái) mở nhẹ
  ctx.save(); ctx.translate(w - 22, 80); ctx.rotate(-0.12 + Math.sin(t * 0.8) * 0.01); ctx.translate(-(w - 22), -80);
  ctx.beginPath(); ctx.moveTo(8, 82); ctx.bezierCurveTo(10, 8, w - 10, 8, w - 8, 82); ctx.quadraticCurveTo(w / 2, 62, 8, 82); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 10, 0, 82, [[0, shade(shellCol, 0.5)], [1, shade(shellCol, 0.05)]]); ctx.fill(); ctx.strokeStyle = '#a05a48'; ctx.lineWidth = 3; ctx.stroke();
  ctx.save(); ctx.clip(); ctx.strokeStyle = rgba('#a05a48', 0.45); ctx.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { ctx.beginPath(); ctx.moveTo(w / 2, 84); ctx.quadraticCurveTo(w / 2 + i * 12, 40, w / 2 + i * 21, 10); ctx.stroke(); } ctx.restore();
  ctx.restore();
  // ngọc trai
  const pr = lvl >= 3 ? 17 : 13;
  glow(ctx, w / 2, 36, 46 + night * 40, '#ffffff', 0.4 + night * 0.3);
  ctx.beginPath(); ctx.arc(w / 2, 36, pr, 0, TAU); ctx.fillStyle = rad(ctx, w / 2 - 4, 31, 1, pr, [[0, '#fff'], [0.6, '#f1e9ff'], [1, '#c3b4ea']]); ctx.fill(); ctx.strokeStyle = '#8a7ab8'; ctx.lineWidth = 2; ctx.stroke();
  // cửa sổ tròn
  for (const sx of [58, w - 58]) { ctx.beginPath(); ctx.arc(sx, h - 70, 10, 0, TAU); ctx.fillStyle = rad(ctx, sx, h - 70, 1, 10, [[0, '#fff6c8'], [1, '#ffb050']]); ctx.fill(); ctx.strokeStyle = '#7a4a24'; ctx.lineWidth = 2.4; ctx.stroke(); }
  if (lvl >= 2) { for (let i = 0; i < 7; i++) { ctx.fillStyle = ['#ff6b6b', '#ffd34a', '#7ee0c4', '#8ed0ff'][i % 4]; const bx = 20 + i * ((w - 40) / 6); ctx.beginPath(); ctx.moveTo(bx - 7, 96 + Math.sin(i) * 3); ctx.lineTo(bx + 7, 96 + Math.sin(i) * 3); ctx.lineTo(bx, 110 + Math.sin(i) * 3); ctx.fill(); } }
  if (lvl >= 3) { ctx.strokeStyle = '#ffcf4a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(8, 82); ctx.bezierCurveTo(10, 8, w - 10, 8, w - 8, 82); ctx.stroke(); }
  // bàn ngoài + hơi nước
  for (const tx of [26, w - 26]) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ell(ctx, tx, h - 8, 16, 6); ctx.fill(); ell(ctx, tx, h - 20, 15, 7); ctx.fillStyle = '#fff4dc'; ctx.fill(); ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 2; ctx.stroke(); rr(ctx, tx - 2, h - 20, 4, 14, 1); ctx.fillStyle = '#a07a40'; ctx.fill(); }
  if (cooking) for (let i = 0; i < 4; i++) { const k = ((t * 0.5 + i * 0.25) % 1); ctx.fillStyle = `rgba(255,255,255,${0.5 * (1 - k)})`; ctx.beginPath(); ctx.arc(w / 2 + 30 + Math.sin(k * 6 + i) * 6, 70 - k * 50, 4 + k * 6, 0, TAU); ctx.fill(); }
  lantern(ctx, t, 30, 100, night); lantern(ctx, t, w - 30, 100, night);
  sign(ctx, w / 2, h - 82, 96, 20, 'Sò Điệp', 13, '#8a3a2a');
}

// ---------- Vườn Rong (công viên) ----------
export function drawPark(ctx, t, { w = 240, h = 180, lvl = 1, night = 0 } = {}) {
  rr(ctx, 0, 6, w, h - 8, 26); ctx.fillStyle = lin(ctx, 0, 6, 0, h, [[0, '#78d98a'], [1, '#3fae6a']]); ctx.fill(); ctx.strokeStyle = '#2a7a4a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.save(); rr(ctx, 0, 6, w, h - 8, 26); ctx.clip(); ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) { ctx.beginPath(); ctx.moveTo(i * 20, 0); ctx.quadraticCurveTo(i * 20 + 12, 80, i * 20 - 6, h); ctx.stroke(); }
  // lối đi cát
  ctx.fillStyle = '#ecd7a0'; ctx.beginPath(); ctx.moveTo(w / 2 - 18, h); ctx.quadraticCurveTo(w / 2 - 30, 130, w / 2 - 6, 96); ctx.lineTo(w / 2 + 6, 96); ctx.quadraticCurveTo(w / 2 + 30, 130, w / 2 + 18, h); ctx.fill(); ctx.restore();
  for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; drawRock(ctx, { x: w / 2 + Math.cos(a) * (w / 2 - 6), y: h / 2 + 4 + Math.sin(a) * (h / 2 - 8), w: 14, h: 9, seed: 40 + i, tone: '#9fb4c4' }); }
  // đài phun bong bóng
  const fx = w / 2, fy = 80;
  ell(ctx, fx, fy + 10, 44, 18); ctx.fillStyle = '#98a8b8'; ctx.fill(); ctx.strokeStyle = '#4a5a6a'; ctx.lineWidth = 2.4; ctx.stroke();
  ell(ctx, fx, fy + 8, 37, 14); ctx.fillStyle = lin(ctx, 0, fy, 0, fy + 20, [[0, '#7fe0ff'], [1, '#3a9ad8']]); ctx.fill();
  rr(ctx, fx - 5, fy - 22, 10, 30, 4); ctx.fillStyle = '#b4c2cf'; ctx.fill(); ctx.stroke();
  for (let i = 0; i < 9; i++) { const k = (t * 0.45 + i / 9) % 1; const bx = fx + Math.sin(i * 2.1 + t) * (4 + k * 14), by = fy - 20 - k * 44; ctx.beginPath(); ctx.arc(bx, by, 2.4 + (i % 3) * 1.2, 0, TAU); ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; ctx.fill(); ctx.strokeStyle = `rgba(180,230,255,${0.8 * (1 - k)})`; ctx.lineWidth = 1.2; ctx.stroke(); }
  // ghế vỏ sò
  for (const bx of [38, w - 38]) { ctx.save(); ctx.translate(bx, 122); rr(ctx, -18, 0, 36, 7, 3); ctx.fillStyle = '#a56a38'; ctx.fill(); ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 2; ctx.stroke(); drawScallop(ctx, { x: 0, y: 0, size: 34, color: '#ffd1b8' }); ctx.restore(); }
  // hoa san hô
  const cols = ['#ff7aa8', '#ffd34a', '#b78bff', '#7ee0c4'];
  for (let i = 0; i < (lvl >= 3 ? 10 : 6); i++) { const px = 22 + ((i * 53) % (w - 44)), py = 36 + ((i * 37) % 36); drawCoral(ctx, t, { x: px, y: py + (i % 2) * 70, type: i % 3 === 0 ? 'anemone' : 'branch', seed: 90 + i, color: cols[i % 4], size: 0.5 }); }
  drawSeaweed(ctx, t, { x: 20, y: 40, h: 34, seed: 71, blades: 3 }); drawSeaweed(ctx, t, { x: w - 20, y: 40, h: 38, seed: 72, color: '#4ab87a', blades: 3 });
  // cột đèn
  rr(ctx, w - 70, 46, 5, 40, 2); ctx.fillStyle = '#6a7a8a'; ctx.fill(); lantern(ctx, t, w - 67, 44, night, '#fff0a0', 9);
  if (lvl >= 2) { ctx.strokeStyle = '#d9a35a'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(w / 2 - 36, 28); ctx.quadraticCurveTo(w / 2, -12, w / 2 + 36, 28); ctx.stroke(); ctx.strokeStyle = '#ffe0a0'; ctx.lineWidth = 2; ctx.stroke(); }
  if (lvl >= 3) { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(10, 24); ctx.quadraticCurveTo(w / 2, 60, w - 10, 24); ctx.stroke(); for (let i = 1; i < 9; i++) { const k = i / 9; glow(ctx, 10 + (w - 20) * k, 24 + Math.sin(k * Math.PI) * 18, 7, ['#ffd34a', '#ff8fb3', '#7ee0c4'][i % 3], 0.8); } }
  sign(ctx, w / 2, h - 8, 82, 18, 'Vườn Rong', 12, '#2a7a4a');
}

// ---------- Tiệm tạp hóa Cua Càng ----------
export function drawCrabShop(ctx, t, { w = 360, h = 200, night = 0 } = {}) {
  groundShadow(ctx, w / 2, h - 6, w * 0.5, 14, 0.3);
  drawRock(ctx, { x: 40, y: h - 10, w: 90, h: 70, seed: 51, tone: '#7a8fa0' }); drawRock(ctx, { x: w - 44, y: h - 10, w: 100, h: 80, seed: 52, tone: '#7a8fa0', moss: true });
  planks(ctx, 50, 56, w - 100, h - 74, { top: '#d49a62', mid: '#b4753f', bot: '#82502a', edge: '#4a2a12' }, 7, 8);
  scallopAwning(ctx, 36, 40, w - 72, 26, '#ff8a3a', '#fff0d0', 9);
  // kệ + hũ
  planks(ctx, 74, 106, w - 148, 8, WOOD, 1, 2);
  ['#7ee0c4', '#ffb48a', '#d4a8ff', '#ffe27a', '#8ed0ff', '#ff8fb3', '#9be07a'].forEach((c, i) => { rr(ctx, 82 + i * 28, 88, 18, 20, 5); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = '#3a4a5a'; ctx.lineWidth = 1.8; ctx.stroke(); rr(ctx, 85 + i * 28, 84, 12, 6, 2); ctx.fillStyle = '#b98250'; ctx.fill(); });
  // quầy + hàng
  planks(ctx, 64, h - 66, w - 128, 34, WOOD, 3, 5);
  ['plankton', 'seaweed', 'clam', 'shrimp'].forEach((id, i) => drawItem(ctx, id, 108 + i * 48, h - 78, 34));
  // thùng
  for (const bx of [24, w - 24]) { ell(ctx, bx, h - 30, 20, 8); ctx.fillStyle = '#8a5a30'; ctx.fill(); rr(ctx, bx - 20, h - 30, 40, 30, 5); ctx.fillStyle = lin(ctx, bx - 20, 0, bx + 20, 0, [[0, '#7a4a24'], [0.5, '#b4753f'], [1, '#7a4a24']]); ctx.fill(); ctx.strokeStyle = '#3a200c'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = '#caa65a'; ctx.beginPath(); ctx.moveTo(bx - 20, h - 22); ctx.lineTo(bx + 20, h - 22); ctx.moveTo(bx - 20, h - 8); ctx.lineTo(bx + 20, h - 8); ctx.stroke(); ell(ctx, bx, h - 30, 20, 7); ctx.fillStyle = '#4a8aa8'; ctx.fill(); }
  // lưới + vỏ sò treo
  ctx.strokeStyle = 'rgba(255,240,200,.5)'; ctx.lineWidth = 1.4; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(w - 96 + i * 8, 62); ctx.lineTo(w - 100 + i * 8, 96); ctx.stroke(); } 
  drawScallop(ctx, { x: w - 74, y: 100, size: 16, color: '#ffc7a8' });
  // biển hiệu càng cua
  ctx.save(); ctx.translate(w / 2, 22);
  ctx.beginPath(); ctx.moveTo(-70, 18); ctx.lineTo(70, 18); ctx.lineTo(70, -10); ctx.lineTo(-70, -10); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, -10, 0, 18, [[0, '#c0452e'], [1, '#8a2a1a']]); ctx.fill(); ctx.strokeStyle = '#3a120a'; ctx.lineWidth = 3; ctx.stroke();
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 86, 4); ctx.scale(s, 1); ctx.beginPath(); ctx.moveTo(0, 12); ctx.bezierCurveTo(14, 8, 18, -16, 4, -22); ctx.bezierCurveTo(2, -10, -8, -2, 0, 12); ctx.fillStyle = '#e8553a'; ctx.fill(); ctx.stroke(); ctx.restore(); }
  text(ctx, 'Tạp Hóa Cua Càng', 0, 4, { size: 15, color: '#fff2c4', stroke: 'rgba(40,10,5,.85)' }); ctx.restore();
  lantern(ctx, t, 54, 82, night); lantern(ctx, t, w - 54, 82, night);
}

// ---------- Hội thương gia Mực Tím ----------
export function drawSquidPost(ctx, t, { w = 360, h = 200, night = 0, orders = 0 } = {}) {
  groundShadow(ctx, w / 2, h - 6, w * 0.5, 14, 0.3);
  drawRock(ctx, { x: 38, y: h - 8, w: 80, h: 64, seed: 61, tone: '#7a8aa8' }); drawRock(ctx, { x: w - 36, y: h - 8, w: 84, h: 70, seed: 62, tone: '#7a8aa8' });
  rr(ctx, 46, 60, w - 92, h - 76, 10); ctx.fillStyle = lin(ctx, 0, 60, 0, h, [[0, '#8a6ac0'], [1, '#5a3a90']]); ctx.fill(); ctx.strokeStyle = '#2a1850'; ctx.lineWidth = 3; ctx.stroke();
  // màn tím viền vàng
  for (let i = 0; i < 9; i++) { const x0 = 40 + i * ((w - 80) / 9); ctx.beginPath(); ctx.moveTo(x0, 36); ctx.quadraticCurveTo(x0 + (w - 80) / 18, 74, x0 + (w - 80) / 9, 36); ctx.lineTo(x0 + (w - 80) / 9, 36); ctx.fillStyle = i % 2 ? '#a07ae0' : '#7a52c0'; ctx.fill(); ctx.strokeStyle = '#2a1850'; ctx.lineWidth = 2; ctx.stroke(); }
  rr(ctx, 36, 28, w - 72, 12, 6); ctx.fillStyle = lin(ctx, 0, 28, 0, 40, [[0, '#ffe08a'], [1, '#d9a02a']]); ctx.fill(); ctx.strokeStyle = '#6a4a10'; ctx.lineWidth = 2.4; ctx.stroke();
  // bảng đơn hàng
  planks(ctx, w / 2 - 90, 84, 180, 78, { top: '#d49a62', mid: '#b4753f', bot: '#82502a', edge: '#4a2a12' }, 4, 6);
  for (let i = 0; i < 3; i++) { const sx = w / 2 - 70 + i * 56, on = i < orders; ctx.save(); ctx.translate(sx, 96); ctx.rotate((i - 1) * 0.06); rr(ctx, 0, 0, 44, 52, 3); ctx.fillStyle = on ? '#fff3d6' : 'rgba(255,243,214,.25)'; ctx.fill(); ctx.strokeStyle = on ? '#9a7a4a' : 'rgba(154,122,74,.4)'; ctx.lineWidth = 1.8; ctx.stroke();
    if (on) { ctx.strokeStyle = 'rgba(100,70,30,.5)'; ctx.lineWidth = 1.6; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(6, 12 + k * 8); ctx.lineTo(38, 12 + k * 8); ctx.stroke(); } ctx.fillStyle = '#d83a3a'; ctx.beginPath(); ctx.arc(22, 44, 6, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a1a1a'; ctx.stroke(); }
    ctx.fillStyle = '#c04a4a'; ctx.beginPath(); ctx.arc(22, 3, 3, 0, TAU); ctx.fill(); ctx.restore(); }
  // quầy + lọ mực + bình
  planks(ctx, 70, h - 50, w - 140, 24, { top: '#a58ad8', mid: '#7a5ab8', bot: '#4a3088', edge: '#241048' }, 2, 5);
  [['ink', 100], ['ink', 160], ['ink', w - 160], ['ink', w - 100]].forEach(([id, x]) => drawItem(ctx, id, x, h - 62, 30));
  for (const bx of [28, w - 28]) { ctx.beginPath(); ctx.moveTo(bx - 10, h - 64); ctx.quadraticCurveTo(bx - 26, h - 36, bx - 12, h - 8); ctx.lineTo(bx + 12, h - 8); ctx.quadraticCurveTo(bx + 26, h - 36, bx + 10, h - 64); ctx.closePath(); ctx.fillStyle = lin(ctx, bx - 24, 0, bx + 24, 0, [[0, '#c0743a'], [0.5, '#e89a5a'], [1, '#a05a2a']]); ctx.fill(); ctx.strokeStyle = '#4a2410'; ctx.lineWidth = 2.6; ctx.stroke(); rr(ctx, bx - 10, h - 70, 20, 8, 3); ctx.fillStyle = '#c0743a'; ctx.fill(); ctx.stroke(); }
  lantern(ctx, t, 60, 56, night, '#ffb0f0'); lantern(ctx, t, w - 60, 56, night, '#ffb0f0');
  sign(ctx, w / 2, 14, 170, 22, 'Hội Thương Gia Mực Tím', 12, '#4a2a88');
}

// ---------- Trường học bỏ hoang (đang khóa) ----------
export function drawSchool(ctx, t, { w = 360, h = 220, night = 0 } = {}) {
  groundShadow(ctx, w / 2, h - 6, w * 0.5, 14, 0.3);
  ctx.save();
  ctx.beginPath(); ctx.moveTo(10, h - 40); ctx.bezierCurveTo(10, 90, 60, 66, w / 2, 66); ctx.bezierCurveTo(w - 60, 66, w - 10, 90, w - 10, h - 40); ctx.quadraticCurveTo(w / 2, h + 10, 10, h - 40); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, 66, 0, h, [[0, '#7a5a3a'], [1, '#4a3220']]); ctx.fill(); ctx.strokeStyle = '#2a1a0c'; ctx.lineWidth = 4; ctx.stroke();
  ctx.clip(); ctx.strokeStyle = 'rgba(30,18,8,.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(0, 80 + i * 22); ctx.quadraticCurveTo(w / 2, 60 + i * 22 + 10, w, 80 + i * 22); ctx.stroke(); }
  ctx.fillStyle = 'rgba(70,160,100,.45)'; for (let i = 0; i < 9; i++) { ell(ctx, 30 + i * 36, 74 + (i % 3) * 10, 16, 7); ctx.fill(); }
  ctx.restore();
  for (const px of [90, w / 2, w - 90]) { ctx.beginPath(); ctx.arc(px, 132, 17, 0, TAU); ctx.fillStyle = rad(ctx, px, 132, 1, 17, [[0, night > 0.2 ? '#fff0a8' : '#6a8aa0'], [1, '#1a2a38']]); ctx.fill(); ctx.strokeStyle = '#c9a050'; ctx.lineWidth = 4; ctx.stroke(); }
  ctx.save(); ctx.translate(w - 70, 66); ctx.rotate(0.35); planks(ctx, -4, -70, 8, 76, WOOD, 3, 2); ctx.strokeStyle = 'rgba(220,210,170,.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(-40, -44, -60, -10); ctx.stroke(); ctx.restore();
  drawSeaweed(ctx, t, { x: 60, y: 76, h: 56, seed: 81, blades: 4 }); drawSeaweed(ctx, t, { x: w - 120, y: 70, h: 48, seed: 82, color: '#3aa87a', blades: 3 });
  drawCoral(ctx, t, { x: 30, y: h - 20, type: 'tube', seed: 83, color: '#ffb64a', size: 0.9 });
  ctx.strokeStyle = '#6a6a72'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(w / 2 - 70, 10); ctx.lineTo(w / 2 - 62, 40); ctx.moveTo(w / 2 + 70, 10); ctx.lineTo(w / 2 + 62, 40); ctx.stroke();
  sign(ctx, w / 2, 40, 150, 26, 'Trường Học · sắp mở', 12, '#5a5a62');
}

// ---------- Biển rao bán đất ----------
export function drawForSale(ctx, t, { price = 0, buyable = true } = {}) {
  ctx.save();
  groundShadow(ctx, 0, 6, 30, 7, 0.28);
  planks(ctx, -4, -52, 8, 58, WOOD, 3, 2);
  const sway = Math.sin(t * 1.5) * 0.02; ctx.rotate(sway);
  rr(ctx, -52, -92, 104, 46, 10); ctx.fillStyle = lin(ctx, 0, -92, 0, -46, [[0, buyable ? '#e8c07a' : '#9aa0a8'], [1, buyable ? '#c08a40' : '#6a7078']]); ctx.fill(); ctx.strokeStyle = '#4a2a12'; ctx.lineWidth = 3; ctx.stroke();
  text(ctx, buyable ? 'Đất rao bán' : 'Chưa mở', 0, -78, { size: 12, color: '#fff7dc', stroke: 'rgba(60,30,10,.85)' });
  if (buyable) { drawCoin(ctx, -22, -58, 18); text(ctx, String(price), 8, -58, { size: 16, color: '#fff7dc', stroke: 'rgba(60,30,10,.85)', align: 'left' }); }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-44, -88, 4, 0, TAU); ctx.arc(44, -88, 4, 0, TAU); ctx.fill();
  ctx.restore();
}
