// Tiện ích vẽ dùng chung cho mọi hình trong game (toàn bộ hình ảnh đều được vẽ bằng code, không có file ảnh).
export const TAU = Math.PI * 2;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hexToRgb = (h) => {
  const n = parseInt(h.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Pha màu với trắng (amt>0) hoặc đen (amt<0). */
export function shade(hex, amt) {
  const [r, g, b] = hexToRgb(hex);
  const t = amt < 0 ? 0 : 255;
  const p = Math.abs(amt);
  const m = (c) => Math.round(c + (t - c) * p);
  return `rgb(${m(r)},${m(g)},${m(b)})`;
}
export const rgba = (hex, a) => {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
};

export function lin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
export function rad(ctx, x, y, r0, r1, stops, x1 = x, y1 = y) {
  const g = ctx.createRadialGradient(x, y, r0, x1, y1, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
export function ell(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU);
}
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
/** Bóng mờ dưới chân vật thể. */
export function groundShadow(ctx, x, y, rx, ry, a = 0.28) {
  ctx.save();
  ctx.fillStyle = `rgba(4,28,52,${a})`;
  ell(ctx, x, y, rx, ry);
  ctx.fill();
  ctx.restore();
}
/** Đường cong mượt qua danh sách điểm [x,y,...]. */
export function smooth(ctx, pts, close = false) {
  const n = pts.length;
  ctx.beginPath();
  if (n < 3) return;
  const get = (i) => pts[(i + n) % n];
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = close ? mid(get(0), get(1)) : pts[0];
  ctx.moveTo(start[0], start[1]);
  for (let i = close ? 1 : 1; i < (close ? n + 1 : n - 1); i++) {
    const p = get(i);
    const m = close ? mid(p, get(i + 1)) : mid(p, get(i + 1));
    ctx.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  if (!close) ctx.lineTo(pts[n - 1][0], pts[n - 1][1]);
  else ctx.closePath();
}
export function text(ctx, str, x, y, { size = 14, color = '#fff', weight = 800, align = 'center', stroke = null, font = 'Nunito, "Baloo 2", "Trebuchet MS", system-ui, sans-serif' } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = Math.max(2, size / 5);
    ctx.strokeStyle = stroke;
    ctx.lineJoin = 'round';
    ctx.strokeText(str, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}
/** Vòng sáng cộng màu (dùng cho đèn lồng, lấp lánh). */
export function glow(ctx, x, y, r, color = '#ffe9a8', a = 0.6) {
  // Khi engine bật ctx.__lights: gom đèn lại để vẽ SAU lớp tối ban đêm (đèn vẫn sáng rực)
  if (ctx.__lights) {
    ctx.__lights.push({ m: ctx.getTransform(), x, y, r, color, a });
    return;
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = rad(ctx, x, y, 0, r, [[0, rgba(color, a)], [0.4, rgba(color, a * 0.35)], [1, rgba(color, 0)]]);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.restore();
}
