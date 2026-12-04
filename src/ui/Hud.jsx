import { useEffect, useRef, useState } from 'react';
import { game } from '../game/game.js';
import * as A from '../game/actions.js';
import { stepLabel, currentStep } from '../game/quests.js';
import { Btn, Coin, sfx, useStore } from './Kit.jsx';

const SAVE_LABEL = { saved: ['#46e08a', 'Đã lưu'], dirty: ['#ffd34a', 'Chờ lưu…'], saving: ['#ffd34a', 'Đang lưu…'], error: ['#ff6a5a', 'Lỗi mạng, đang thử lại'] };

export function Hud() {
  const { s, ui } = useStore();
  const [goalOpen, setGoalOpen] = useState(true);
  const prev = useRef(s.so);
  const [pulse, setPulse] = useState(0);
  useEffect(() => { if (s.so !== prev.current) { setPulse(s.so > prev.current ? 1 : 2); prev.current = s.so; const t = setTimeout(() => setPulse(0), 500); return () => clearTimeout(t); } }, [s.so]);
  const step = currentStep(s);
  const [col, label] = SAVE_LABEL[ui.save] ?? SAVE_LABEL.saved;
  return (
    <>
      <div className="hud-tl">
        <div className={`pill money ${pulse === 1 ? 'up' : pulse === 2 ? 'down' : ''}`}><Coin n={s.so} size={26} /></div>
        <div className="pill name" title="Tên chú cá">🐠 {s.name}</div>
      </div>
      <div className="hud-tr">
        <div className="save" title={label}><i style={{ background: col }} /><span>{label}</span></div>
        <Btn variant="round sm" aria-label="Âm thanh" onClick={() => A.setSettings({ muted: !s.settings.muted })}>{s.settings.muted ? '🔇' : '🔊'}</Btn>
        <Btn variant="round sm" aria-label="Cài đặt" onClick={() => A.openPanel('settings')}>⚙️</Btn>
      </div>
      <button type="button" className={`goal ${goalOpen ? 'open' : ''}`} onClick={() => { sfx('tab'); setGoalOpen(!goalOpen); }} aria-expanded={goalOpen}>
        <b>🎯 Mục tiêu</b>
        {goalOpen && <span>{step ? stepLabel(s) : 'Tự do phát triển làng: xây thêm, mở rộng đất, nâng cấp!'}</span>}
      </button>
    </>
  );
}

export function Toasts() {
  const { ui } = useStore();
  return <div className="toasts" aria-live="polite">{ui.toasts.map((t) => <div key={t.id} className={`toast ${t.kind}`}>{t.msg}</div>)}</div>;
}
