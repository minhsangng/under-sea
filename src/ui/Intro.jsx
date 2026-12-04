import { useEffect, useRef, useState } from 'react';
import { game } from '../game/game.js';
import { INTRO_SCENES, NAME_DEFAULT } from '../game/data.js';
import { PAL, drawFish } from '../game/art_creatures.js';
import { drawCoral, drawSeaweed, drawRock } from '../game/art_world.js';
import { drawCave, drawOc, star4 } from '../game/art_buildings.js';
import { TAU, glow, lin, mulberry32 } from '../game/art_core.js';
import { Btn, useTypewriter } from './Kit.jsx';

const lerp = (a, b, t) => a + (b - a) * Math.max(0, Math.min(1, t));
function sky(ctx, w, h, c0, c1, c2) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, h, [[0, c0], [0.6, c1], [1, c2]]);
  ctx.fillRect(0, 0, w, h);
}
function rays(ctx, w, h, t, a = 0.14) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) {
    const x0 = (i * 0.24 - 0.04 + Math.sin(t * 0.2 + i) * 0.03) * w;
    ctx.fillStyle = lin(ctx, x0, 0, x0 + h * 0.5, h, [[0, `rgba(190,240,255,${a})`], [1, 'rgba(190,240,255,0)']]);
    ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x0 + 90, 0); ctx.lineTo(x0 + 90 + h * 0.5, h); ctx.lineTo(x0 + h * 0.5 - 40, h); ctx.fill();
  }
  ctx.restore();
}
function bubbles(ctx, w, h, t, n = 18) {
  const r = mulberry32(3);
  for (let i = 0; i < n; i++) {
    const x = r() * w, sp = 14 + r() * 26, y = h - ((t * sp + r() * h) % (h + 40)) + 20, s = 2 + r() * 5;
    ctx.beginPath(); ctx.arc(x + Math.sin(t + i) * 8, y, s, 0, TAU); ctx.strokeStyle = 'rgba(230,248,255,.7)'; ctx.lineWidth = 1.4; ctx.stroke();
  }
}
function floor(ctx, w, h, u, t, night) {
  ctx.fillStyle = lin(ctx, 0, h * 0.78, 0, h, [[0, night ? '#2a3a5a' : '#e2c88f'], [1, night ? '#162036' : '#b89a62']]);
  ctx.beginPath(); ctx.moveTo(0, h * 0.82); ctx.quadraticCurveTo(w * 0.5, h * 0.74, w, h * 0.84); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const x = (i + 0.5) * (w / 9), y = h * 0.86 + (i % 3) * 8;
    if (i % 3 === 0) drawCoral(ctx, t, { x, y, type: ['branch', 'fan', 'brain'][i % 3 === 0 ? (i / 3) % 3 : 0], seed: i + 2, color: ['#ff6f91', '#b46bff', '#e8a24a'][(i / 3) % 3], size: 1.6 * u });
    else drawSeaweed(ctx, t, { x, y, h: 120 * u, seed: i, blades: 4, color: night ? '#1f6a5a' : '#2fa86a' });
  }
}
const scenes = [
  (ctx, t, w, h, u) => { // 1: gia đình cá hề ban ngày
    sky(ctx, w, h, '#53d2ee', '#1c93c6', '#0c5e90'); rays(ctx, w, h, t); floor(ctx, w, h, u, t, false); bubbles(ctx, w, h, t);
    const cx = w * 0.5, cy = h * 0.46;
    drawFish(ctx, t, { x: cx - 170 * u + Math.sin(t * 0.7) * 22, y: cy + Math.sin(t * 1.1) * 12, scale: 1.3 * u, dir: 1, swim: 0.3, mood: 1 });
    drawFish(ctx, t + 1, { x: cx + 110 * u + Math.sin(t * 0.6 + 1) * 22, y: cy - 20 * u + Math.sin(t * 0.9) * 12, scale: 1.45 * u, dir: 1, swim: 0.3, mood: 1 });
    drawFish(ctx, t + 2, { x: cx - 30 * u + Math.sin(t * 0.8) * 28, y: cy + 70 * u + Math.sin(t * 1.4) * 10, scale: 0.7 * u, dir: 1, swim: 0.5, mood: 1 });
  },
  (ctx, t, w, h, u) => { // 2: đêm, cánh cổng sao
    sky(ctx, w, h, '#0a1a46', '#0b2a66', '#0a2250'); rays(ctx, w, h, t, 0.04); floor(ctx, w, h, u, t, true);
    const gx = w * 0.82, gy = h * 0.28;
    glow(ctx, gx, gy, 260 * u, '#c9a8ff', 0.5 + Math.sin(t * 2) * 0.08); glow(ctx, gx, gy, 120 * u, '#ffffff', 0.7);
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(t * 0.2); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3 * u; ctx.beginPath(); ctx.ellipse(0, 0, 70 * u, 90 * u, 0, 0, TAU); ctx.stroke(); ctx.restore();
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + t * 0.3; star4(ctx, gx + Math.cos(a) * 100 * u, gy + Math.sin(a) * 120 * u, (5 + (i % 3) * 3) * u, '#fff', 0.5 + 0.5 * Math.sin(t * 3 + i)); }
    bubbles(ctx, w, h, t, 10);
    drawFish(ctx, t, { x: w * 0.3, y: h * 0.42 + Math.sin(t) * 6, scale: 1.3 * u, dir: 1, swim: 0.2 });
    drawFish(ctx, t + 1, { x: w * 0.55, y: h * 0.38 + Math.sin(t * 1.1) * 6, scale: 1.45 * u, dir: 1, swim: 0.2 });
    drawFish(ctx, t + 2, { x: w * 0.2, y: h * 0.7, scale: 0.8 * u, dir: 1, swim: 0.3 });
  },
  (ctx, t, w, h, u) => { // 3: ba mẹ bơi đi, để lại Ốc
    sky(ctx, w, h, '#0a1a46', '#14307a', '#0a2250'); floor(ctx, w, h, u, t, true);
    const gx = w * 0.88, gy = h * 0.28;
    glow(ctx, gx, gy, 300 * u, '#c9a8ff', 0.6); glow(ctx, gx, gy, 130 * u, '#ffffff', 0.85);
    bubbles(ctx, w, h, t, 12);
    const p = Math.min(1, t / 6.5), e = p * p * (3 - 2 * p);
    for (const [k, dy, base] of [[0, 0, 1.3], [1, -50, 1.45]]) {
      ctx.save(); ctx.globalAlpha = 1 - e * 0.85;
      drawFish(ctx, t + k, { x: lerp(w * 0.4 + k * 130 * u, gx - 40 * u, e), y: lerp(h * 0.45 + dy * u, gy + 20 * u, e), scale: base * u * (1 - e * 0.65), dir: 1, swim: 0.7, ang: -0.18 * e });
      ctx.restore();
    }
    drawOc(ctx, t, { x: w * 0.22, y: h * 0.66, scale: 1.3 * u, night: 1 });
    drawFish(ctx, t + 3, { x: w * 0.34, y: h * 0.72 + Math.sin(t) * 5, scale: 0.85 * u, dir: 1, swim: 0.2, mood: 0 });
  },
  (ctx, t, w, h, u) => { // 4: bình minh, chú cá nhỏ tự đứng lên
    sky(ctx, w, h, '#ffc58f', '#6fcbe0', '#1b8dbd'); rays(ctx, w, h, t, 0.2); floor(ctx, w, h, u, t, false); bubbles(ctx, w, h, t, 16);
    ctx.save(); ctx.translate(w * 0.24, h * 0.58); ctx.scale(1.15 * u, 1.15 * u); drawCave(ctx, t, { night: 0 }); ctx.restore();
    drawOc(ctx, t, { x: w * 0.64, y: h * 0.64, scale: 1.4 * u });
    drawFish(ctx, t, { x: w * 0.5, y: h * 0.52 + Math.sin(t * 1.3) * 10, scale: 1.3 * u, dir: 1, swim: 0.3, mood: 1 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 10; i++) star4(ctx, w * (0.3 + 0.4 * ((i * 0.37) % 1)), h * (0.2 + 0.3 * ((i * 0.61) % 1)), (4 + (i % 3) * 3) * u, '#fff3b0', 0.4 + 0.4 * Math.sin(t * 2 + i)); ctx.restore();
  },
];

export function Intro({ onDone }) {
  const cv = useRef(null);
  const [i, setI] = useState(0);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState(NAME_DEFAULT);
  const t0 = useRef(performance.now());
  const text = INTRO_SCENES[i].text;
  const [shown, done, skip] = useTypewriter(text, { speed: 34, onChar: () => game.audio.play('talk', { pitch: 210 }) });
  useEffect(() => { t0.current = performance.now(); }, [i]);
  useEffect(() => {
    let id;
    const c = cv.current, g = c.getContext('2d');
    const draw = (now) => {
      id = requestAnimationFrame(draw);
      const r = c.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
      if (c.width !== Math.round(r.width * dpr)) { c.width = Math.round(r.width * dpr); c.height = Math.round(r.height * dpr); }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = r.width, h = r.height, u = Math.min(w / 600, h / 380);
      scenes[naming ? 3 : i](g, (now - t0.current) / 1000, w, h, u);
    };
    id = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(id);
  }, [i, naming]);
  const next = () => {
    game.audio.resume(); game.audio.startAmbient(); game.audio.startMusic();
    if (!done) return skip();
    game.audio.play('click');
    if (i < INTRO_SCENES.length - 1) setI(i + 1); else setNaming(true);
  };
  const finish = () => { game.audio.play('fanfare'); onDone(name.trim() || NAME_DEFAULT); };
  return (
    <div className="intro" onPointerDown={(e) => { if (!naming && !e.target.closest('button')) next(); }}>
      <canvas ref={cv} key={naming ? 'n' : i} className="intro-cv" />
      <div className="vig" />
      {!naming ? (
        <>
          <div className="intro-text"><p>{shown}</p><div className="intro-nav"><span className="dots">{INTRO_SCENES.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</span><Btn variant="small" onClick={next}>{i < INTRO_SCENES.length - 1 ? 'Tiếp ▶' : 'Bắt đầu ▶'}</Btn></div></div>
          <button type="button" className="skip" onClick={() => { game.audio.play('click'); setNaming(true); }}>Bỏ qua ⏭</button>
        </>
      ) : (
        <div className="naming">
          <h2>Đặt tên cho chú cá nhỏ</h2>
          <input autoFocus value={name} maxLength={14} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && finish()} aria-label="Tên chú cá" />
          <Btn onClick={finish}>Bắt đầu hành trình 🐠</Btn>
        </div>
      )}
    </div>
  );
}
