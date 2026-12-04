import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { game } from '../game/game.js';
import { coinURL, itemURL } from './icons.js';

export function useStore() {
  useSyncExternalStore(game.store.subscribe, game.store.getVersion);
  return { s: game.store.state, ui: game.store.ui };
}
export const sfx = (n, o) => game.audio.play(n, o);

/** Nút bấm có âm thanh (di chuột + bấm). */
export function Btn({ variant = 'primary', onClick, children, className = '', disabled, sound = 'click', ...rest }) {
  return (
    <button
      type="button"
      className={`btn ${variant} ${className}`}
      disabled={disabled}
      onPointerEnter={(e) => e.pointerType === 'mouse' && !disabled && sfx('hover')}
      onClick={(e) => { game.audio.resume(); if (!disabled) sfx(sound); onClick?.(e); }}
      {...rest}
    >
      {children}
    </button>
  );
}
export const Coin = ({ n, size = 20 }) => (
  <span className="coin"><img src={coinURL(size)} width={size} height={size} alt="Sò" />{n}</span>
);
export const Item = ({ id, size = 40, n }) => (
  <span className="item-ic" style={{ width: size, height: size }}>
    <img src={itemURL(id, size)} width={size} height={size} alt={id} draggable="false" />
    {n != null && <b className="cnt">{n}</b>}
  </span>
);

export function Panel({ title, onClose, children, wide = false, icon }) {
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="scrim" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <section className={`panel ${wide ? 'wide' : ''}`} role="dialog" aria-label={title}>
        <header>
          <h2>{icon}{title}</h2>
          <button type="button" className="x" aria-label="Đóng" onClick={() => { sfx('close'); onClose(); }}>✕</button>
        </header>
        <div className="body">{children}</div>
      </section>
    </div>
  );
}
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([id, label]) => (
        <button key={id} type="button" role="tab" aria-selected={value === id} className={value === id ? 'on' : ''} onClick={() => { sfx('tab'); onChange(id); }}>{label}</button>
      ))}
    </div>
  );
}
export function Stepper({ value, onDec, onInc, min = 0, max = 99, disabled }) {
  return (
    <span className="stepper">
      <button type="button" onClick={() => { sfx('click'); onDec(); }} disabled={disabled || value <= min}>−</button>
      <b>{value}</b>
      <button type="button" onClick={() => { sfx('click'); onInc(); }} disabled={disabled || value >= max}>+</button>
    </span>
  );
}

/** Gọi hàm mỗi frame khi component còn mount (dùng cho hình động trong giao diện). */
export function useRaf(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    let id;
    const loop = (t) => { ref.current(t / 1000); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []);
}

/** Hiện chữ từ từ; onChar được gọi mỗi vài ký tự (để phát tiếng nói). */
export function useTypewriter(str, { speed = 28, onChar } = {}) {
  const [n, setN] = useState(0);
  const cb = useRef(onChar);
  const timer = useRef(null);
  cb.current = onChar;
  useEffect(() => {
    setN(0);
    let i = 0;
    timer.current = setInterval(() => {
      i++;
      setN(i);
      if (i % 2 === 0) cb.current?.(i);
      if (i >= str.length) clearInterval(timer.current);
    }, speed);
    return () => clearInterval(timer.current);
  }, [str, speed]);
  const skip = useCallback(() => { clearInterval(timer.current); setN(str.length); }, [str]);
  return [str.slice(0, n), n >= str.length, skip];
}
