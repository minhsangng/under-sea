import { TAU, ell, glow, groundShadow, lin, rad, rgba, rr, shade, smooth } from './art_core.js';

// ---------- Bảng màu cá ----------
export const PAL = {
  clown: { style: 'clown', top: '#ffa23f', mid: '#ff7410', bot: '#e24d00', fin: '#ff8a1f', edge: '#9c3300' },
  blue: { style: 'tang', top: '#5fd0ff', mid: '#2a8fe6', bot: '#1c5fb8', fin: '#ffd23a', edge: '#123d7a' },
  yellow: { style: 'plain', top: '#fff08a', mid: '#ffd21f', bot: '#e8a500', fin: '#ffb300', edge: '#8a5a00' },
  pink: { style: 'spots', top: '#ffc2dd', mid: '#ff7fb2', bot: '#d6477f', fin: '#ff9cc4', edge: '#8a2a52' },
  purple: { style: 'plain', top: '#d9b3ff', mid: '#a56cf0', bot: '#6c3fc0', fin: '#c79bff', edge: '#3d2278' },
  green: { style: 'spots', top: '#b8f58a', mid: '#58cf5c', bot: '#2a9440', fin: '#8bec7a', edge: '#17582a' },
};

/**
 * Vẽ một chú cá nhìn nghiêng. Gốc toạ độ ở giữa thân, mũi hướng +x (dir=-1 thì lật). Chiều dài khoảng 96px.
 * swim: 0..1 cường độ vẫy đuôi.
 */
export function drawFish(ctx, t, { x = 0, y = 0, dir = 1, ang = 0, scale = 1, swim = 0.3, pal = PAL.clown, blink = 0, mood = 0 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir * scale, scale);
  ctx.rotate(ang);
  const w = Math.sin(t * (4 + swim * 9)) * (0.14 + swim * 0.3);
  const body = new Path2D();
  body.moveTo(48, 2);
  body.bezierCurveTo(46, -16, 26, -32, -2, -30);
  body.bezierCurveTo(-22, -28, -36, -14, -40, -6);
  body.lineTo(-40, 6);
  body.bezierCurveTo(-36, 16, -20, 28, -2, 30);
  body.bezierCurveTo(26, 32, 46, 18, 48, 2);
  body.closePath();

  // đuôi (vẫy)
  ctx.save();
  ctx.translate(-36, 0);
  ctx.rotate(w);
  ctx.beginPath();
  ctx.moveTo(4, 0);
  ctx.bezierCurveTo(-8, -10, -30, -30, -46, -26);
  ctx.bezierCurveTo(-40, -12, -38, -4, -36, 0);
  ctx.bezierCurveTo(-38, 4, -40, 12, -46, 26);
  ctx.bezierCurveTo(-30, 30, -8, 10, 4, 0);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 4, 0, -46, 0, [[0, pal.mid], [1, pal.fin]]);
  ctx.fill();
  ctx.strokeStyle = pal.style === 'clown' ? '#1a0f08' : pal.edge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.35)';
  ctx.lineWidth = 1.2;
  for (const a of [-0.35, 0, 0.35]) {
    ctx.beginPath();
    ctx.moveTo(2, 0);
    ctx.lineTo(-40, a * 50);
    ctx.stroke();
  }
  ctx.restore();

  // vây lưng + vây bụng
  const fl = Math.sin(t * 5 + 1) * 3;
  ctx.beginPath();
  ctx.moveTo(24, -27);
  ctx.bezierCurveTo(20, -48 - fl, -2, -52 - fl, -14, -48);
  ctx.bezierCurveTo(-20, -40, -26, -34, -30, -26);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -52, 0, -26, [[0, pal.fin], [1, pal.mid]]);
  ctx.fill();
  ctx.strokeStyle = pal.style === 'clown' ? '#1a0f08' : pal.edge;
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(10, 27);
  ctx.quadraticCurveTo(2, 42 + fl * 0.5, -12, 36);
  ctx.quadraticCurveTo(-6, 32, -8, 28);
  ctx.closePath();
  ctx.fillStyle = pal.fin;
  ctx.fill();
  ctx.stroke();

  // thân
  ctx.fillStyle = lin(ctx, 0, -32, 0, 32, [[0, pal.top], [0.45, pal.mid], [1, pal.bot]]);
  ctx.fill(body);
  ctx.save();
  ctx.clip(body);
  if (pal.style === 'clown') {
    for (const [bx, bw] of [[24, 9], [-4, 15], [-31, 7]]) {
      ctx.beginPath();
      ctx.moveTo(bx - bw / 2, -40);
      ctx.lineTo(bx + bw / 2, -40);
      ctx.quadraticCurveTo(bx + bw / 2 + (bx > 0 ? 4 : -2), 0, bx + bw / 2 + 2, 40);
      ctx.lineTo(bx - bw / 2 - 2, 40);
      ctx.quadraticCurveTo(bx - bw / 2 + (bx > 0 ? 4 : -2), 0, bx - bw / 2, -40);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, -30, 0, 30, [[0, '#ffffff'], [1, '#e9f0f6']]);
      ctx.fill();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = '#1a0f08';
      ctx.stroke();
    }
  } else if (pal.style === 'spots') {
    ctx.fillStyle = rgba(pal.edge, 0.28);
    for (const [sx, sy, sr] of [[10, -10, 4], [-6, 8, 5], [24, 8, 3], [-18, -8, 3.4], [2, -20, 2.6], [-26, 4, 2.6]]) {
      ell(ctx, sx, sy, sr, sr);
      ctx.fill();
    }
  } else if (pal.style === 'tang') {
    ctx.beginPath();
    ctx.moveTo(-34, -2);
    ctx.bezierCurveTo(-18, -26, 14, -26, 30, -8);
    ctx.bezierCurveTo(14, -14, -8, -8, -34, 6);
    ctx.fillStyle = '#12306a';
    ctx.fill();
  }
  // đổ bóng bụng + sáng bóng lưng
  ctx.fillStyle = lin(ctx, 0, 6, 0, 32, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(60,10,0,.28)']]);
  ctx.fillRect(-45, 6, 95, 28);
  ctx.restore();
  ctx.strokeStyle = pal.style === 'clown' ? '#1a0f08' : pal.edge;
  ctx.lineWidth = 2.6;
  ctx.lineJoin = 'round';
  ctx.stroke(body);
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ell(ctx, 8, -19, 24, 5, -0.12);
  ctx.fill();
  ctx.restore();

  // mang + vây ngực
  ctx.strokeStyle = rgba(pal.edge, 0.7);
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(18, 2, 15, -0.9, 0.9);
  ctx.stroke();
  ctx.save();
  ctx.translate(12, 8);
  ctx.rotate(Math.sin(t * 6) * 0.35 + 0.25);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(-8, 8, -22, 12);
  ctx.quadraticCurveTo(-14, 0, 0, -2);
  ctx.fillStyle = pal.fin;
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = pal.style === 'clown' ? '#1a0f08' : pal.edge;
  ctx.stroke();
  ctx.restore();

  // mắt + miệng
  const eyeY = -6;
  ctx.fillStyle = '#fff';
  ell(ctx, 32, eyeY, 7.6, blink > 0.5 ? 1.4 : 7.6);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.strokeStyle = '#1a0f08';
  ctx.stroke();
  if (blink <= 0.5) {
    ctx.fillStyle = '#111';
    ell(ctx, 34, eyeY + 0.5, 4.2, 4.6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ell(ctx, 32.6, eyeY - 1.8, 1.7, 1.7);
    ctx.fill();
    ell(ctx, 35.6, eyeY + 2, 0.9, 0.9);
    ctx.fill();
  }
  ctx.strokeStyle = '#7a2300';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (mood > 0) ctx.arc(44, 6, 5, 0.1, 1.5);
  else ctx.arc(45, 7, 3, 0.2, 1.4);
  ctx.stroke();
  if (mood > 0) {
    ctx.fillStyle = 'rgba(255,90,120,.35)';
    ell(ctx, 28, 8, 5, 3);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Cua Càng ----------
export function drawCrab(ctx, t, { x = 0, y = 0, scale = 1, talk = 0, face = 1, color = '#e8553a', apron = true } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);
  groundShadow(ctx, 0, 34, 52, 11);
  const bob = Math.sin(t * 2) * 1.5;
  ctx.translate(0, bob);
  // chân
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const wig = Math.sin(t * 3 + i * 1.7 + s) * 2.5;
    const bx = s * 30, by = 12 + i * 7;
    ctx.beginPath();
    ctx.moveTo(bx * 0.85, by - 4);
    ctx.lineTo(bx + s * 16, by - 8 + wig);
    ctx.lineTo(bx + s * 24, by + 14 + wig);
    ctx.strokeStyle = shade(color, -0.35);
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.6;
    ctx.stroke();
  }
  // càng
  const wave = talk ? Math.sin(t * 9) * 0.35 : Math.sin(t * 1.4) * 0.08;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 36, -2);
    const arm = s === 1 ? wave : -wave * 0.3;
    ctx.rotate(s * (-0.5 - arm));
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(s * 14, -22);
    ctx.strokeStyle = shade(color, -0.35);
    ctx.lineWidth = 9;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.translate(s * 14, -22);
    ctx.rotate(s * 0.25);
    const claw = (open) => {
      ctx.save();
      ctx.rotate(s * open);
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.bezierCurveTo(s * 30, 2, s * 36, -34, s * 8, -48);
      ctx.bezierCurveTo(s * 4, -30, -s * 14, -16, 0, 4);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, -34, 0, 2, [[0, shade(color, 0.25)], [1, color]]);
      ctx.fill();
      ctx.strokeStyle = shade(color, -0.45);
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.restore();
    };
    claw(0.12);
    claw(-0.08);
    ctx.restore();
  }
  // mai
  ctx.beginPath();
  ctx.ellipse(0, 4, 46, 33, 0, 0, TAU);
  ctx.fillStyle = rad(ctx, -10, -12, 4, 52, [[0, shade(color, 0.35)], [0.6, color], [1, shade(color, -0.35)]]);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = shade(color, -0.55);
  ctx.stroke();
  ctx.fillStyle = rgba('#7a1a08', 0.22);
  for (const [px, py, pr] of [[-18, -2, 5], [14, -8, 4], [24, 10, 5], [-26, 14, 3.5], [0, 16, 4], [-6, -18, 3]]) {
    ell(ctx, px, py, pr, pr * 0.8);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,.22)';
  ell(ctx, -14, -16, 17, 5, -0.4);
  ctx.fill();
  // mắt cuống
  for (const s of [-1, 1]) {
    ctx.strokeStyle = shade(color, -0.2);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(s * 12, -22);
    ctx.lineTo(s * 14, -36);
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s * 14, -40, 9, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3a1308';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(s * 14 + 1.5, -39, 4.4, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(s * 14 + 0.2, -41, 1.5, 0, TAU);
    ctx.fill();
  }
  // miệng
  ctx.strokeStyle = '#4a1209';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  if (talk) ctx.ellipse(0, -8, 7, 3 + Math.abs(Math.sin(t * 12)) * 3, 0, 0, TAU);
  else ctx.arc(0, -10, 8, 0.15, Math.PI - 0.15);
  ctx.stroke();
  if (apron) {
    rr(ctx, -20, 6, 40, 26, 6);
    ctx.fillStyle = lin(ctx, 0, 6, 0, 32, [[0, '#fff7e3'], [1, '#e3d4ae']]);
    ctx.fill();
    ctx.strokeStyle = '#9a8359';
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, -11, 17, 22, 11, 3);
    ctx.fillStyle = '#e8d5a0';
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath();
    ctx.arc(0, 22, 3.4, 0, TAU);
    ctx.fill();
  }
  ctx.restore();
}

// ---------- Mực Tím ----------
export function drawSquid(ctx, t, { x = 0, y = 0, scale = 1, talk = 0, face = 1 } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);
  groundShadow(ctx, 0, 46, 38, 9, 0.22);
  const bob = Math.sin(t * 1.6) * 3;
  ctx.translate(0, bob);
  const C = { top: '#d8a2ff', mid: '#9b5de0', bot: '#5e2fa8', dark: '#3a1b6e' };
  // xúc tu
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 9;
    const sw = Math.sin(t * 2.2 + i * 0.9) * 8;
    ctx.beginPath();
    ctx.moveTo(a * 0.6, 18);
    ctx.bezierCurveTo(a + sw, 32, a - sw, 42, a * 1.4 + sw * 0.6, 56 + (i % 2) * 4);
    ctx.strokeStyle = C.dark;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.strokeStyle = lin(ctx, 0, 18, 0, 58, [[0, C.mid], [1, '#c58cff']]);
    ctx.lineWidth = 5.4;
    ctx.stroke();
  }
  // vây + thân
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 14, -52);
    ctx.quadraticCurveTo(s * 40, -46 + Math.sin(t * 3 + s) * 3, s * 26, -22);
    ctx.quadraticCurveTo(s * 20, -34, s * 14, -30);
    ctx.fillStyle = C.mid;
    ctx.fill();
    ctx.strokeStyle = C.dark;
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(26, -64, 24, -26, 22, 8);
  ctx.bezierCurveTo(20, 24, -20, 24, -22, 8);
  ctx.bezierCurveTo(-24, -26, -26, -64, 0, -78);
  ctx.closePath();
  ctx.fillStyle = lin(ctx, 0, -78, 0, 24, [[0, C.top], [0.5, C.mid], [1, C.bot]]);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.dark;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.3)';
  ell(ctx, -8, -52, 4.5, 15, 0.1);
  ctx.fill();
  ctx.fillStyle = rgba('#ffffff', 0.16);
  for (const [px, py] of [[8, -40], [12, -20], [-6, -12], [4, -58]]) {
    ell(ctx, px, py, 3, 3);
    ctx.fill();
  }
  // mắt
  for (const s of [-1, 1]) {
    ctx.fillStyle = '#fffbe6';
    ell(ctx, s * 13, 2, 9.5, 11);
    ctx.fill();
    ctx.strokeStyle = C.dark;
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.fillStyle = '#1a0d33';
    ell(ctx, s * 13 + 1.5, 3.5, 5, 6.4);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ell(ctx, s * 13 - 0.5, 0, 1.8, 1.8);
    ctx.fill();
  }
  // kính một mắt + dây
  ctx.strokeStyle = '#e8b93a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(13, 2, 12.5, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(24, 6);
  ctx.quadraticCurveTo(34, 24, 22, 34);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.28)';
  ell(ctx, 9, -3, 3, 5, 0.6);
  ctx.fill();
  // miệng
  ctx.strokeStyle = C.dark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  if (talk) ctx.ellipse(0, 18, 4, 2 + Math.abs(Math.sin(t * 11)) * 2.5, 0, 0, TAU);
  else ctx.arc(0, 16, 5, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

// ---------- Rùa Già ----------
export function drawTurtle(ctx, t, { x = 0, y = 0, scale = 1, face = 1, sleepy = false } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);
  groundShadow(ctx, 0, 30, 60, 12);
  const bob = Math.sin(t * 1.2) * 1.4;
  ctx.translate(0, bob);
  const G = { top: '#a7d77a', mid: '#6fae4e', dark: '#35672a' };
  // chân + đuôi + đầu
  ctx.fillStyle = G.mid;
  ctx.strokeStyle = G.dark;
  ctx.lineWidth = 2.6;
  for (const [fx, fy, rot] of [[-34, 20, 0.5], [30, 22, -0.4], [-30, -18, -0.6], [32, -16, 0.5]]) {
    ell(ctx, fx, fy, 16, 9, rot);
    ctx.fill();
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-52, 4);
  ctx.quadraticCurveTo(-68, 8, -62, 16);
  ctx.quadraticCurveTo(-56, 12, -50, 10);
  ctx.fill();
  ctx.stroke();
  const hx = 58 + Math.sin(t * 1.5) * 2;
  ell(ctx, hx, 0, 19, 15);
  ctx.fillStyle = G.top;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ell(ctx, hx + 6, -4, 5.4, sleepy ? 1.2 : 5.4);
  ctx.fill();
  ctx.lineWidth = 1.8;
  ctx.stroke();
  if (!sleepy) {
    ctx.fillStyle = '#222';
    ell(ctx, hx + 7.2, -3.5, 2.6, 2.8);
    ctx.fill();
  }
  // kính tròn
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(hx + 6, -4, 8, 0, TAU);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 2, -5);
  ctx.lineTo(hx - 14, -8);
  ctx.stroke();
  ctx.strokeStyle = G.dark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(hx + 12, 6, 5, 0.3, 1.5);
  ctx.stroke();
  // mai
  ctx.beginPath();
  ctx.ellipse(0, 2, 50, 36, 0, 0, TAU);
  ctx.fillStyle = rad(ctx, -12, -14, 4, 60, [[0, '#c6944f'], [0.55, '#8d6030'], [1, '#553717']]);
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3a230d';
  ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = 'rgba(40,22,6,.55)';
  ctx.lineWidth = 2.4;
  for (const [cx, cy] of [[0, 2], [-26, -4], [26, -4], [-14, 22], [14, 22], [-14, -20], [14, -20]]) {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5;
      const px = cx + Math.cos(a) * 15, py = cy + Math.sin(a) * 13;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(255,255,255,.2)';
  ell(ctx, -14, -22, 20, 5, -0.3);
  ctx.fill();
  ctx.restore();
}

// ---------- Khách vãng lai ----------
export function drawSeahorse(ctx, t, { x = 0, y = 0, scale = 1, face = 1, color = '#ffb24a' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);
  const sway = Math.sin(t * 2) * 3;
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const k = i / 14;
    pts.push([Math.sin(k * 3) * (6 + k * 8) - k * 4 + sway * k, -34 + k * 70 + (k > 0.7 ? Math.sin((k - 0.7) * 10) * 3 : 0)]);
  }
  // đuôi cuộn
  const tail = [];
  for (let i = 0; i < 12; i++) {
    const a = 0.4 + i * 0.5;
    const r = 11 - i * 0.7;
    tail.push([pts[14][0] - 4 + Math.cos(a) * r, pts[14][1] + 8 + Math.sin(a) * r]);
  }
  const body = (r0, r1, col) => {
    ctx.fillStyle = col;
    for (let i = 0; i < pts.length; i++) {
      const k = i / (pts.length - 1);
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], r0 + (r1 - r0) * k * 0.2 + (1 - k) * 2 * (r1 - r0) * 0.1 + (k < 0.2 ? 3 : 0) + (k > 0.3 && k < 0.6 ? 4 : 0), 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < tail.length; i++) {
      ctx.beginPath();
      ctx.arc(tail[i][0], tail[i][1], Math.max(1.4, 5 - i * 0.34), 0, TAU);
      ctx.fill();
    }
  };
  body(9, 9, shade(color, -0.45));
  ctx.save();
  ctx.translate(-0.6, -0.6);
  body(7.6, 7.6, color);
  ctx.restore();
  // mõm, mào, vây
  ctx.fillStyle = color;
  ctx.strokeStyle = shade(color, -0.45);
  ctx.lineWidth = 2;
  ell(ctx, pts[0][0] + 12, pts[0][1] + 3, 10, 3.2, 0.12);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(pts[0][0] - 4, pts[0][1] - 6);
  ctx.lineTo(pts[0][0] - 8, pts[0][1] - 14);
  ctx.lineTo(pts[0][0] + 1, pts[0][1] - 9);
  ctx.fill();
  ctx.stroke();
  ctx.save();
  ctx.translate(pts[5][0] - 6, pts[5][1]);
  ctx.rotate(Math.sin(t * 14) * 0.2);
  ctx.beginPath();
  ctx.ellipse(0, 0, 4, 11, 0, 0, TAU);
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = shade(color, -0.25);
  ctx.lineWidth = 1.5;
  for (let i = 3; i < 12; i += 2) {
    ctx.beginPath();
    ctx.arc(pts[i][0], pts[i][1], 6, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(pts[0][0] + 4, pts[0][1] - 1, 4, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(pts[0][0] + 5, pts[0][1] - 1, 2.2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawJelly(ctx, t, { x = 0, y = 0, scale = 1, color = '#ff9ad5' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const pulse = Math.sin(t * 2.4);
  glow(ctx, 0, -4, 46, color, 0.28);
  ctx.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const bx = (i - 3) * 6;
    ctx.beginPath();
    ctx.moveTo(bx, 4);
    for (let k = 1; k <= 6; k++) ctx.lineTo(bx + Math.sin(t * 2.5 + i + k * 0.8) * (2 + k), 4 + k * 8 - pulse * 2);
    ctx.strokeStyle = rgba(color, 0.55);
    ctx.lineWidth = 2.4;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.bezierCurveTo(-28, -30 + pulse * 2, 28, -30 + pulse * 2, 26, 4);
  ctx.quadraticCurveTo(14, 10, 0, 6);
  ctx.quadraticCurveTo(-14, 10, -26, 4);
  ctx.closePath();
  ctx.fillStyle = rad(ctx, 0, -8, 2, 34, [[0, rgba('#ffffff', 0.85)], [0.5, rgba(color, 0.7)], [1, rgba(color, 0.4)]]);
  ctx.fill();
  ctx.strokeStyle = rgba(shade(color, -0.2), 0.9);
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  ell(ctx, -9, -14, 7, 3, -0.5);
  ctx.fill();
  ctx.fillStyle = '#4a2a55';
  ctx.beginPath();
  ctx.arc(-7, -2, 2, 0, TAU);
  ctx.arc(7, -2, 2, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export function drawShrimp(ctx, t, { x = 0, y = 0, scale = 1, face = 1, color = '#ff9e8a' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale * face, scale);
  const flick = Math.sin(t * 6) * 0.15;
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(color, 0.2);
  ctx.lineWidth = 1.4;
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(22, -6);
    ctx.quadraticCurveTo(38, -16 * s - 4, 52, -10 + s * 10 + Math.sin(t * 3) * 3);
    ctx.stroke();
  }
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(10 - i * 8, 8);
    ctx.lineTo(8 - i * 8 + Math.sin(t * 8 + i) * 2, 18);
    ctx.strokeStyle = shade(color, -0.2);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const k = i / (segs - 1);
    const px = 20 - k * 46;
    const py = -Math.sin(k * 2.6) * 12 + k * k * 12;
    ell(ctx, px, py, 10 - k * 4, 9 - k * 3, -k * 0.5);
    ctx.fillStyle = lin(ctx, px, py - 9, px, py + 9, [[0, shade(color, 0.3)], [1, color]]);
    ctx.fill();
    ctx.strokeStyle = shade(color, -0.4);
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.save();
  ctx.translate(-26, 4);
  ctx.rotate(flick);
  for (const a of [-0.5, 0, 0.5]) {
    ell(ctx, -8, a * 12, 9, 4, a * 0.6);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = '#111';
  ctx.beginPath();
  ctx.arc(26, -6, 3.2, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(25, -7, 1.1, 0, TAU);
  ctx.fill();
  ctx.restore();
}

export const CUSTOMER_KINDS = ['fish', 'fish', 'fish', 'seahorse', 'jelly', 'shrimp'];
export const CUSTOMER_PALS = ['blue', 'yellow', 'pink', 'purple', 'green'];
export function drawCustomer(ctx, t, c) {
  const o = { x: c.x, y: c.y, scale: c.scale ?? 1, face: c.face, dir: c.face };
  if (c.kind === 'seahorse') return drawSeahorse(ctx, t, { ...o, color: c.color });
  if (c.kind === 'jelly') return drawJelly(ctx, t, { ...o, color: c.color });
  if (c.kind === 'shrimp') return drawShrimp(ctx, t, { ...o, color: c.color });
  return drawFish(ctx, t, { ...o, scale: (c.scale ?? 1) * 0.62, swim: c.moving ? 0.6 : 0.2, pal: PAL[c.pal] ?? PAL.blue, ang: c.ang ?? 0 });
}
