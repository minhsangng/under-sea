import { useEffect, useRef } from 'react';
import { game } from '../game/game.js';
import * as A from '../game/actions.js';
import { BUILDINGS } from '../game/data.js';
import { Btn, sfx, useStore } from './Kit.jsx';

/** Cần gạt ảo (chỉ hiện trên thiết bị cảm ứng). Nghe move/up ở window và lọc theo pointerId: không dùng setPointerCapture. */
function Joystick() {
  const base = useRef(null), knob = useRef(null), zone = useRef(null);
  useEffect(() => {
    let pid = null, ox = 0, oy = 0;
    const R = 52;
    const z = zone.current;
    const down = (e) => {
      if (pid !== null) return;
      pid = e.pointerId;
      const r = z.getBoundingClientRect();
      ox = e.clientX - r.left; oy = e.clientY - r.top;
      base.current.style.cssText = `left:${ox}px;top:${oy}px;opacity:1`;
      z.classList.add('on');
      knob.current.style.transform = 'translate(0,0)';
      game.audio.resume();
      e.preventDefault();
    };
    const move = (e) => {
      if (e.pointerId !== pid) return;
      const r = z.getBoundingClientRect();
      let dx = e.clientX - r.left - ox, dy = e.clientY - r.top - oy;
      const d = Math.hypot(dx, dy);
      if (d > R) { dx *= R / d; dy *= R / d; }
      knob.current.style.transform = `translate(${dx}px,${dy}px)`;
      const m = Math.hypot(dx, dy) / R;
      if (m < 0.15) game.engine?.setStick(0, 0); else game.engine?.setStick(dx / R, dy / R);
    };
    const up = (e) => {
      if (e.pointerId !== pid) return;
      pid = null;
      base.current.style.opacity = 0;
      z.classList.remove('on');
      game.engine?.setStick(0, 0);
    };
    z.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => { z.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); game.engine?.setStick(0, 0); };
  }, []);
  return (
    <div className="stick-zone" ref={zone}>
      <div className="stick-hint" />
      <div className="stick-base" ref={base} style={{ opacity: 0 }}><div className="stick-knob" ref={knob} /></div>
    </div>
  );
}

export function BuildBar() {
  const { s, ui } = useStore();
  const b = ui.build;
  const def = BUILDINGS[b.type];
  return (
    <div className="buildbar">
      <div className="bb-info"><b>{def.name}</b><span className={b.valid ? 'ok' : 'bad'}>{b.valid ? 'Có thể đặt ở đây' : b.why}</span><small>Chạm / kéo trên bản đồ để chọn chỗ</small></div>
      <Btn variant="round ok" aria-label="Đặt" onClick={() => game.engine.confirmBuild()} disabled={!b.valid}>✔</Btn>
      <Btn variant="round no" aria-label="Hủy" onClick={() => game.engine.cancelBuild()}>✕</Btn>
    </div>
  );
}

export function Controls() {
  const { s, ui } = useStore();
  const e = () => game.engine;
  if (ui.build) return <BuildBar />;
  const hint = ui.hint;
  return (
    <>
      {ui.touch && !ui.panel && !ui.dialogue && <Joystick />}
      {!ui.panel && !ui.dialogue && (
        <div className={`actions ${ui.touch ? 'touch' : ''}`}>
          {hint && <Btn variant={`act ${ui.touch ? 'round big' : ''}`} onClick={() => e()?.interactNearest()} sound="pop"><span className="ico">✋</span>{ui.touch ? <small>{hint.label}</small> : <span className="lbl">{hint.label} <kbd>E</kbd></span>}</Btn>}
          <div className="mini">
            <Btn variant="round" aria-label="Túi" onClick={() => A.openPanel('bag')}>🎒{!ui.touch && <kbd>I</kbd>}</Btn>
            <Btn variant="round" aria-label="Xây dựng" onClick={() => A.openPanel('buildmenu')}>🔨{!ui.touch && <kbd>B</kbd>}</Btn>
          </div>
        </div>
      )}
      {!ui.panel && !ui.dialogue && (
        <div className="zoombar">
          {ui.free && <Btn variant="round sm" aria-label="Về chỗ cá" onClick={() => e()?.recenter()}>🎯</Btn>}
          <Btn variant="round sm" aria-label="Phóng to" onClick={() => e()?.zoomBy(1.25)}>＋</Btn>
          <Btn variant="round sm" aria-label="Thu nhỏ" onClick={() => e()?.zoomBy(0.8)}>－</Btn>
        </div>
      )}
      {!ui.touch && !ui.panel && !ui.dialogue && <div className="keyhint">WASD / ↑↓←→ bơi · chạm/nhấp để bơi tới · E tương tác · I túi · B xây · cuộn chuột để zoom</div>}
    </>
  );
}
