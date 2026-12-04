import { TAU, ell, glow, groundShadow, lin, mulberry32, rad, rgba, rr, shade, smooth } from './art_core.js';

// ---------- Rong biển ----------
export function drawSeaweed(ctx, t, { x, y, h = 90, seed = 1, color = '#2fa86a', blades = 4, sway = 1 }) {
  const rnd = mulberry32(seed * 977);
  ctx.save();
  ctx.translate(x, y);
  for (let b = 0; b < blades; b++) {
    const bx = (b - (blades - 1) / 2) * 9 + (rnd() - 0.5) * 6;
    const hh = h * (0.65 + rnd() * 0.5);
    const ww = 5 + rnd() * 4;
    const ph = rnd() * 6;
    const L = [], R = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      const cx = bx + Math.sin(t * 1.3 + ph + k * 2.2) * k * k * hh * 0.2 * sway;
      const w = ww * (1 - k * 0.88) + 0.6;
      L.push([cx - w, -k * hh]);
      R.push([cx + w, -k * hh]);
    }
    ctx.beginPath();
    ctx.moveTo(L[0][0], L[0][1]);
    for (const p of L) ctx.lineTo(p[0], p[1]);
    for (let i = R.length - 1; i >= 0; i--) ctx.lineTo(R[i][0], R[i][1]);
    ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 0, 0, -hh, [[0, shade(color, -0.45)], [0.5, color], [1, shade(color, 0.35)]]);
    ctx.fill();
    ctx.strokeStyle = shade(color, -0.55);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.22)';
    ctx.beginPath();
    for (let i = 0; i <= 10; i++) i ? ctx.lineTo((L[i][0] + R[i][0]) / 2, L[i][1]) : ctx.moveTo((L[0][0] + R[0][0]) / 2, 0);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- San hô ----------
export function drawCoral(ctx, t, { x, y, type = 'branch', seed = 1, color = '#ff7a8a', size = 1 }) {
  const rnd = mulberry32(seed * 7919);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  groundShadow(ctx, 0, 4, 34, 9, 0.2);
  if (type === 'branch') {
    const branch = (bx, by, ang, len, d) => {
      const sw = Math.sin(t * 1.1 + d * 0.8 + seed) * 0.05;
      const ex = bx + Math.cos(ang + sw) * len, ey = by + Math.sin(ang + sw) * len;
      ctx.lineCap = 'round';
      ctx.strokeStyle = shade(color, -0.35);
      ctx.lineWidth = d * 3.2 + 3;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.strokeStyle = shade(color, 0.12 + (3 - d) * 0.06);
      ctx.lineWidth = d * 3.2 + 0.8;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke();
      if (d <= 1) {
        ctx.fillStyle = shade(color, 0.5);
        ctx.beginPath(); ctx.arc(ex, ey, 3.2, 0, TAU); ctx.fill();
        return;
      }
      const n = 2 + (rnd() > 0.55 ? 1 : 0);
      for (let i = 0; i < n; i++) branch(ex, ey, ang + (i - (n - 1) / 2) * (0.6 + rnd() * 0.3), len * (0.68 + rnd() * 0.12), d - 1);
    };
    for (let i = 0; i < 3; i++) branch((i - 1) * 9, 0, -Math.PI / 2 + (i - 1) * 0.4, 22 + rnd() * 8, 3);
  } else if (type === 'brain') {
    const r = 30;
    ctx.beginPath(); ctx.ellipse(0, 0, r + 3, r * 0.62, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = shade(color, -0.4); ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, -2, r, r * 0.72, 0, Math.PI, 0); ctx.closePath();
    ctx.fillStyle = rad(ctx, -8, -r * 0.5, 2, r * 1.2, [[0, shade(color, 0.45)], [0.5, color], [1, shade(color, -0.3)]]);
    ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = shade(color, -0.4); ctx.lineWidth = 1.8;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      const yy = -4 - i * 4.4;
      for (let k = -r; k <= r; k += 4) {
        const w = Math.sin(k * 0.34 + i * 2 + seed) * 2.6;
        k === -r ? ctx.moveTo(k, yy + w) : ctx.lineTo(k, yy + w);
      }
      ctx.stroke();
    }
    ctx.restore();
  } else if (type === 'fan') {
    const sway = Math.sin(t * 1 + seed) * 0.05;
    ctx.save(); ctx.rotate(sway);
    ctx.strokeStyle = shade(color, -0.3); ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, 2); ctx.lineTo(0, -10); ctx.stroke();
    for (let i = -7; i <= 7; i++) {
      const a = -Math.PI / 2 + i * 0.13;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(Math.cos(a) * 46, -10 + Math.sin(a) * 46);
      ctx.strokeStyle = shade(color, i % 2 ? 0.1 : -0.15); ctx.lineWidth = 2.2; ctx.stroke();
    }
    for (let ring = 1; ring <= 4; ring++) {
      ctx.beginPath();
      ctx.arc(0, -10, ring * 11, -Math.PI / 2 - 0.95, -Math.PI / 2 + 0.95);
      ctx.strokeStyle = rgba(shade(color, 0.3), 0.7); ctx.lineWidth = 1.4; ctx.stroke();
    }
    ctx.restore();
  } else if (type === 'tube') {
    for (let i = 0; i < 5; i++) {
      const tx = (i - 2) * 11 + (rnd() - 0.5) * 4, th = 26 + rnd() * 24;
      ctx.beginPath(); ctx.moveTo(tx - 6, 0); ctx.lineTo(tx - 5, -th); ctx.lineTo(tx + 5, -th); ctx.lineTo(tx + 6, 0); ctx.closePath();
      ctx.fillStyle = lin(ctx, tx - 6, 0, tx + 6, 0, [[0, shade(color, -0.3)], [0.5, shade(color, 0.2)], [1, shade(color, -0.2)]]);
      ctx.fill();
      ell(ctx, tx, -th, 5.5, 2.6); ctx.fillStyle = shade(color, 0.3); ctx.fill();
      ell(ctx, tx, -th, 3.6, 1.7); ctx.fillStyle = '#2b1230'; ctx.fill();
    }
  } else if (type === 'anemone') {
    ell(ctx, 0, -4, 17, 9); ctx.fillStyle = shade(color, -0.4); ctx.fill();
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU, r0 = 3 + (i % 3) * 3;
      const bx = Math.cos(a) * r0, by = -6 + Math.sin(a) * r0 * 0.4;
      const tipx = bx + Math.cos(a) * 12 + Math.sin(t * 2 + i) * 4;
      const tipy = by - 20 - (i % 3) * 5 + Math.cos(t * 2 + i) * 2;
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + Math.sin(t * 2 + i) * 6, (by + tipy) / 2, tipx, tipy);
      ctx.strokeStyle = color; ctx.lineWidth = 3.6; ctx.lineCap = 'round'; ctx.stroke();
      ctx.fillStyle = '#fff6c2'; ctx.beginPath(); ctx.arc(tipx, tipy, 2.6, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
}

// ---------- Đá ----------
export function drawRock(ctx, { x, y, w = 80, h = 56, seed = 1, tone = '#7d93a8', moss = false }) {
  const rnd = mulberry32(seed * 131);
  ctx.save();
  ctx.translate(x, y);
  groundShadow(ctx, 0, 4, w * 0.58, h * 0.16, 0.26);
  const n = 9;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI;
    const r = 0.85 + rnd() * 0.2;
    pts.push([Math.cos(a) * w * 0.5 * r, Math.sin(a) * h * r * (i === 0 || i === n - 1 ? 0.15 : 1)]);
  }
  pts.push([w * 0.5, 2], [-w * 0.5, 2]);
  smooth(ctx, pts, true);
  ctx.fillStyle = lin(ctx, -w * 0.3, -h, w * 0.4, 4, [[0, shade(tone, 0.4)], [0.5, tone], [1, shade(tone, -0.42)]]);
  ctx.fill();
  ctx.strokeStyle = shade(tone, -0.6); ctx.lineWidth = 2.4; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ell(ctx, -w * 0.12, -h * 0.62, w * 0.28, h * 0.12, -0.25); ctx.fill();
  ctx.strokeStyle = rgba(shade(tone, -0.6), 0.5); ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo((rnd() - 0.5) * w * 0.6, -h * (0.2 + rnd() * 0.4)); ctx.lineTo((rnd() - 0.5) * w * 0.7, -h * 0.05); ctx.stroke();
  }
  if (moss) {
    ctx.fillStyle = 'rgba(70,170,100,.7)';
    for (let i = 0; i < 4; i++) { ell(ctx, (rnd() - 0.5) * w * 0.7, -h * (0.55 + rnd() * 0.3), 8 + rnd() * 8, 4 + rnd() * 3); ctx.fill(); }
  }
  ctx.restore();
  ctx.restore();
}

// ---------- Đồ trang trí nhỏ ----------
export function drawScallop(ctx, { x, y, size = 22, rot = 0, color = '#ffc7a8' }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size / 22, size / 22);
  groundShadow(ctx, 0, 5, 18, 5, 0.2);
  ctx.beginPath(); ctx.moveTo(0, 6);
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; ctx.quadraticCurveTo(Math.cos(a - 0.2) * 26, Math.sin(a - 0.2) * 26 + 6, Math.cos(a) * 21, Math.sin(a) * 21 + 6); }
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -16, 0, 8, [[0, shade(color, 0.35)], [1, color]]); ctx.fill();
  ctx.strokeStyle = shade(color, -0.45); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 6; i++) { const a = Math.PI + (i / 6) * Math.PI; ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(Math.cos(a) * 20, Math.sin(a) * 20 + 6); ctx.stroke(); }
  ctx.fillStyle = shade(color, -0.3); rr(ctx, -6, 4, 12, 6, 2); ctx.fill();
  ctx.restore();
}
export function drawConch(ctx, { x, y, size = 20, rot = 0, color = '#f6d3b0' }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size / 20, size / 20);
  groundShadow(ctx, 0, 6, 16, 4.5, 0.2);
  ctx.beginPath(); ctx.moveTo(-16, 4); ctx.quadraticCurveTo(-4, -22, 14, -10); ctx.quadraticCurveTo(20, 2, 8, 8); ctx.quadraticCurveTo(-4, 12, -16, 4); ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -20, 0, 12, [[0, shade(color, 0.3)], [1, shade(color, -0.12)]]); ctx.fill();
  ctx.strokeStyle = shade(color, -0.5); ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = shade(color, -0.3); ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(6 - i * 3, -2, 8 - i * 1.6, -1.4, 1.2); ctx.stroke(); }
  ctx.fillStyle = '#ff9aa8'; ell(ctx, 8, 3, 5, 3.4, 0.4); ctx.fill();
  ctx.restore();
}
export function drawStarfish(ctx, { x, y, size = 18, rot = 0, color = '#ff8a5c' }) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(size / 18, size / 18);
  groundShadow(ctx, 0, 3, 16, 5, 0.18);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = i % 2 ? 6 : 18; i ? ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.lineJoin = 'round';
  ctx.fillStyle = rad(ctx, -3, -4, 1, 20, [[0, shade(color, 0.35)], [1, color]]); ctx.fill();
  ctx.strokeStyle = shade(color, -0.5); ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = shade(color, 0.55);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; for (const r of [8, 13]) { ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.3, 0, TAU); ctx.fill(); } }
  ctx.restore();
}
export function drawUrchin(ctx, t, { x, y, size = 16, color = '#5b2f8f' }) {
  ctx.save(); ctx.translate(x, y); ctx.scale(size / 16, size / 16);
  groundShadow(ctx, 0, 8, 14, 4, 0.2);
  ctx.strokeStyle = shade(color, -0.2); ctx.lineWidth = 1.8; ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) { const a = Math.PI + (i / 21) * Math.PI; const l = 15 + (i % 3) * 3 + Math.sin(t * 2 + i) * 0.8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 7, Math.sin(a) * 7); ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); ctx.stroke(); }
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.closePath();
  ctx.fillStyle = rad(ctx, -3, -4, 1, 10, [[0, shade(color, 0.4)], [1, shade(color, -0.2)]]); ctx.fill();
  ctx.restore();
}
export function drawPebbles(ctx, { x, y, seed = 1, tone = '#aab8c4' }) {
  const rnd = mulberry32(seed * 313);
  ctx.save(); ctx.translate(x, y);
  for (let i = 0; i < 4; i++) {
    const px = (rnd() - 0.5) * 30, py = (rnd() - 0.5) * 10, r = 3 + rnd() * 4;
    ell(ctx, px, py, r * 1.3, r); ctx.fillStyle = lin(ctx, px, py - r, px, py + r, [[0, shade(tone, 0.3)], [1, shade(tone, -0.25)]]); ctx.fill();
    ctx.strokeStyle = shade(tone, -0.5); ctx.lineWidth = 1; ctx.stroke();
  }
  ctx.restore();
}

// ---------- Điểm thu hoạch ----------
export function drawSpot(ctx, t, { x, y, kind, ready = true, seed = 1 }) {
  ctx.save();
  ctx.translate(x, y);
  if (ready) glow(ctx, 0, -8, 40, kind === 'plankton' ? '#7df9ff' : '#fff3b0', 0.16 + Math.sin(t * 3 + seed) * 0.05);
  if (kind === 'plankton') {
    const n = ready ? 14 : 3;
    for (let i = 0; i < n; i++) {
      const a = t * (0.5 + (i % 3) * 0.2) + i * 2.4, r = 8 + (i % 5) * 5;
      const px = Math.cos(a) * r, py = -10 + Math.sin(a * 1.3) * r * 0.55;
      glow(ctx, px, py, 7, '#8ff7ff', ready ? 0.7 : 0.25);
      ctx.fillStyle = ready ? '#ffffff' : 'rgba(255,255,255,.5)';
      ctx.beginPath(); ctx.arc(px, py, 1.7, 0, TAU); ctx.fill();
    }
  } else if (kind === 'seaweed') {
    groundShadow(ctx, 0, 3, 18, 5, 0.2);
    drawSeaweed(ctx, t, { x: 0, y: 2, h: ready ? 44 : 14, seed, color: ready ? '#34b873' : '#4d8a6a', blades: ready ? 4 : 2 });
  } else if (kind === 'clam' || kind === 'oyster') {
    const big = kind === 'oyster' ? 1.45 : 1;
    groundShadow(ctx, 0, 4, 22 * big, 6, 0.24);
    ell(ctx, 0, 3, 24 * big, 8 * big); ctx.fillStyle = '#e8cf9a'; ctx.fill();
    const open = ready ? 0.35 + Math.sin(t * 1.4 + seed) * 0.12 : 0.02;
    const col = kind === 'oyster' ? '#b9c3d6' : '#f2b6c8';
    for (const up of [1, 0]) {
      ctx.save(); ctx.translate(0, -3); ctx.scale(big, big);
      if (up) ctx.rotate(-open);
      ctx.beginPath(); ctx.moveTo(-17, 0);
      ctx.bezierCurveTo(-17, up ? -26 : 14, 17, up ? -26 : 14, 17, 0);
      ctx.quadraticCurveTo(0, up ? 6 : -6, -17, 0); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, up ? -24 : 0, 0, up ? 0 : 14, [[0, shade(col, up ? 0.4 : 0)], [1, shade(col, -0.2)]]); ctx.fill();
      ctx.strokeStyle = shade(col, -0.5); ctx.lineWidth = 1.8; ctx.stroke();
      if (up) { ctx.strokeStyle = rgba(shade(col, -0.35), 0.6); ctx.lineWidth = 1.2; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 2, -1); ctx.quadraticCurveTo(i * 5, -12, i * 9, -17); ctx.stroke(); } }
      ctx.restore();
    }
    if (ready) {
      ctx.fillStyle = kind === 'oyster' ? '#fff' : '#ffe9f0';
      ctx.beginPath(); ctx.arc(0, -5 * big, kind === 'oyster' ? 5 : 3, 0, TAU); ctx.fill();
      glow(ctx, 0, -6, kind === 'oyster' ? 20 : 10, '#ffffff', 0.7);
    }
  } else if (kind === 'shrimp') {
    groundShadow(ctx, 0, 4, 20, 6, 0.22);
    ell(ctx, 0, 2, 20, 7); ctx.fillStyle = '#c9b184'; ctx.fill();
    ell(ctx, 3, 1, 11, 4); ctx.fillStyle = '#4a3a24'; ctx.fill();
    if (ready) {
      const pop = (Math.sin(t * 1.6 + seed) + 1) / 2;
      ctx.save(); ctx.beginPath(); ctx.rect(-30, -40, 60, 40); ctx.clip();
      ctx.translate(3, 3 - pop * 8); ctx.scale(0.62, 0.62); ctx.rotate(-0.8);
      ctx.fillStyle = '#ff9e8a'; ctx.strokeStyle = '#a04a3a'; ctx.lineWidth = 2;
      ell(ctx, 0, -4, 10, 12); ctx.fill(); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---------- Biểu tượng vật phẩm + đồng Sò ----------
export function drawCoin(ctx, x, y, s = 24) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s / 24, s / 24);
  ctx.beginPath(); ctx.moveTo(0, 11);
  for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI; ctx.quadraticCurveTo(Math.cos(a - 0.2) * 14.5, Math.sin(a - 0.2) * 14.5 + 11, Math.cos(a) * 11.5, Math.sin(a) * 11.5 + 11); }
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -12, 0, 12, [[0, '#fff2a8'], [0.5, '#ffcc33'], [1, '#d98e0c']]); ctx.fill();
  ctx.strokeStyle = '#8a5200'; ctx.lineWidth = 1.8; ctx.stroke();
  ctx.strokeStyle = 'rgba(138,82,0,.55)'; ctx.lineWidth = 1.1;
  for (let i = 0; i <= 5; i++) { const a = Math.PI + (i / 5) * Math.PI; ctx.beginPath(); ctx.moveTo(0, 11); ctx.lineTo(Math.cos(a) * 10.5, Math.sin(a) * 10.5 + 11); ctx.stroke(); }
  ctx.fillStyle = '#d98e0c'; rr(ctx, -4.5, 9, 9, 5, 1.6); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.55)'; ell(ctx, -4, -4, 3, 1.6, -0.6); ctx.fill();
  ctx.restore();
}

export function drawItem(ctx, id, cx, cy, size = 40) {
  ctx.save(); ctx.translate(cx, cy); ctx.scale(size / 100, size / 100);
  const stroke = (c = 'rgba(20,40,60,.55)', w = 3) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke(); };
  if (id === 'plankton') {
    for (const [x, y, r] of [[-22, 14, 9], [10, -4, 12], [28, 20, 8], [-6, -26, 8], [-30, -12, 6], [20, -30, 6]]) {
      glow(ctx, x, y, r * 2.8, '#7df9ff', 0.55);
      ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.3, 1, r, [[0, '#ffffff'], [1, '#6fe6f2']]); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); stroke('rgba(20,120,150,.6)', 2);
    }
  } else if (id === 'seaweed') {
    for (const [dx, hh, col] of [[-16, 70, '#2f9d62'], [0, 86, '#3dbb78'], [16, 64, '#2f9d62']]) {
      ctx.beginPath(); ctx.moveTo(dx - 8, 44); ctx.bezierCurveTo(dx - 20, 10, dx + 14, -10, dx + 2, 44 - hh);
      ctx.bezierCurveTo(dx + 24, -6, dx + 2, 20, dx + 8, 44); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 44, 0, 44 - hh, [[0, shade(col, -0.35)], [1, shade(col, 0.3)]]); ctx.fill(); stroke('rgba(10,70,40,.7)', 2.6);
    }
  } else if (id === 'clam' || id === 'pearl') {
    if (id === 'clam') {
      for (const up of [1, 0]) {
        ctx.beginPath(); ctx.moveTo(-40, 8); ctx.bezierCurveTo(-42, up ? -48 : 44, 42, up ? -48 : 44, 40, 8); ctx.quadraticCurveTo(0, up ? 22 : -4, -40, 8); ctx.closePath();
        ctx.fillStyle = lin(ctx, 0, up ? -40 : 8, 0, up ? 8 : 40, [[0, up ? '#ffd6e4' : '#f3a9c0'], [1, '#d97a9c']]); ctx.fill(); stroke('rgba(120,40,70,.7)', 3);
        if (up) { ctx.strokeStyle = 'rgba(150,50,90,.45)'; ctx.lineWidth = 2.4; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 3, 6); ctx.quadraticCurveTo(i * 9, -16, i * 13, -34); ctx.stroke(); } }
      }
    } else {
      glow(ctx, 0, 0, 56, '#ffffff', 0.5);
      ctx.fillStyle = rad(ctx, -9, -10, 2, 34, [[0, '#ffffff'], [0.55, '#e9eefc'], [1, '#aeb9e0']]); ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill(); stroke('rgba(90,100,160,.6)', 3);
      ctx.fillStyle = 'rgba(255,255,255,.9)'; ell(ctx, -10, -12, 8, 5, -0.6); ctx.fill();
    }
  } else if (id === 'shrimp') {
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const k = i / 5, x = 30 - k * 60, y = -Math.sin(k * 2.6) * 22 + k * k * 22;
      ell(ctx, x, y, 17 - k * 7, 15 - k * 6, -k * 0.5); ctx.fillStyle = lin(ctx, x, y - 14, x, y + 14, [[0, '#ffc4b4'], [1, '#ff8e78']]); ctx.fill(); stroke('rgba(150,50,40,.7)', 2.4);
    }
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(34, -10, 4, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#ff9e8a'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(40, -16); ctx.quadraticCurveTo(56, -34, 66, -18); ctx.stroke();
  } else if (id === 'ink') {
    rr(ctx, -22, -10, 44, 46, 14); ctx.fillStyle = lin(ctx, -22, 0, 22, 0, [[0, '#7b3fd0'], [0.5, '#a66bf0'], [1, '#5e2fa8']]); ctx.fill(); stroke('rgba(40,15,80,.75)', 3);
    rr(ctx, -10, -26, 20, 18, 4); ctx.fillStyle = '#e8c26a'; ctx.fill(); stroke('rgba(100,70,10,.7)', 2.6);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ell(ctx, -11, 8, 3.5, 12, 0.1); ctx.fill();
    ctx.fillStyle = '#d9b3ff'; ctx.beginPath(); ctx.moveTo(0, -4); ctx.quadraticCurveTo(10, 10, 0, 18); ctx.quadraticCurveTo(-10, 10, 0, -4); ctx.fill();
  } else if (id === 'salad' || id === 'soup') {
    ctx.beginPath(); ctx.moveTo(-42, 0); ctx.quadraticCurveTo(0, 56, 42, 0); ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 0, 0, 36, [[0, '#fff7e8'], [1, '#d9c7a4']]); ctx.fill(); stroke('rgba(100,80,40,.7)', 3);
    ell(ctx, 0, 0, 42, 10); ctx.fillStyle = id === 'salad' ? '#5fcf7a' : '#ffb25a'; ctx.fill(); stroke('rgba(100,80,40,.7)', 3);
    if (id === 'salad') {
      ctx.fillStyle = '#2f9d62'; for (const [x, y] of [[-18, -6], [0, -12], [16, -5], [-6, -4]]) { ell(ctx, x, y, 10, 5, 0.5); ctx.fill(); }
      ctx.fillStyle = '#ff8e78'; ctx.beginPath(); ctx.arc(10, -8, 4, 0, TAU); ctx.fill();
    } else {
      ctx.fillStyle = '#f2b6c8'; ell(ctx, -8, -4, 9, 6); ctx.fill(); stroke('rgba(150,50,80,.6)', 2);
      ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (const x of [-14, 0, 14]) { ctx.beginPath(); ctx.moveTo(x, -16); ctx.quadraticCurveTo(x + 7, -26, x, -36); ctx.stroke(); }
    }
  } else if (id === 'skewer') {
    ctx.strokeStyle = '#c99a5a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-44, 38); ctx.lineTo(46, -38); ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.save(); ctx.translate(-18 + i * 22, 20 - i * 19); ctx.rotate(-0.7);
      ell(ctx, 0, 0, 17, 12); ctx.fillStyle = lin(ctx, 0, -12, 0, 12, [[0, '#ffb29c'], [1, '#e8644a']]); ctx.fill(); stroke('rgba(120,35,20,.7)', 2.6);
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 8, 3.6, 5.2); ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

// ---------- Hạt giống nền: tấm cát + hoa văn ánh sáng dưới nước ----------
export function makeSandTile(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const rnd = mulberry32(42);
  g.fillStyle = '#e2c88f'; g.fillRect(0, 0, size, size);
  for (let i = 0; i < 520; i++) { const x = rnd() * size, y = rnd() * size, r = rnd() * 2 + 0.4; g.fillStyle = rnd() > 0.5 ? 'rgba(255,240,200,.28)' : 'rgba(150,115,60,.2)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  g.strokeStyle = 'rgba(160,120,64,.16)'; g.lineWidth = 3;
  for (let i = 0; i < 7; i++) { const y0 = (i / 7) * size + rnd() * 10; g.beginPath(); for (let x = 0; x <= size; x += 8) { const y = y0 + Math.sin(x * 0.05 + i) * 6; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  g.strokeStyle = 'rgba(255,248,220,.22)'; g.lineWidth = 2;
  for (let i = 0; i < 7; i++) { const y0 = (i / 7) * size + 8; g.beginPath(); for (let x = 0; x <= size; x += 8) { const y = y0 + Math.sin(x * 0.05 + i) * 6; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  return c;
}
export function makeCausticTile(size = 256) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'); const rnd = mulberry32(7); const pts = [];
  for (let i = 0; i < 26; i++) pts.push([rnd() * size, rnd() * size]);
  g.lineWidth = 2.4; g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineCap = 'round';
  for (const [px, py] of pts) for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) {
    const x = px + dx, y = py + dy; let best = [], d1 = 1e9;
    for (const [qx, qy] of pts) for (const ex of [-size, 0, size]) for (const ey of [-size, 0, size]) {
      const d = Math.hypot(qx + ex - x, qy + ey - y); if (d > 1 && d < 70 && best.length < 3) best.push([qx + ex, qy + ey]);
    }
    for (const [bx, by] of best) { g.beginPath(); g.moveTo(x, y); g.lineTo((x + bx) / 2 + (rnd() - 0.5) * 10, (y + by) / 2 + (rnd() - 0.5) * 10); g.stroke(); }
  }
  return c;
}
