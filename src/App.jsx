import { useEffect, useRef, useState } from 'react';
import { game } from './game/game.js';
import { Engine } from './game/engine.js';
import { NAME_DEFAULT } from './game/data.js';
import { migrate, newState } from './game/state.js';
import { ensureOrders, simulateOffline } from './game/economy.js';
import { AutoSaver, api } from './net/api.js';
import { Btn, Coin, useStore } from './ui/Kit.jsx';
import { Hud, Toasts } from './ui/Hud.jsx';
import { Controls } from './ui/Controls.jsx';
import { Dialogue } from './ui/Dialogue.jsx';
import { Intro } from './ui/Intro.jsx';
import { BagPanel, BuildMenuPanel, BuildingPanel, LandPanel, SettingsPanel, ShopPanel, TradePanel } from './ui/Panels.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openSession(onWait) {
  const delays = [0, 1200, 2500, 4000, 6000, 9000, 12000, 15000, 20000];
  for (let i = 0; i < delays.length; i++) {
    if (delays[i]) await sleep(delays[i]);
    try {
      const r = await api.session();
      if (r.ok && r.json?.ok) return r.json;
    } catch { /* mạng lỗi: thử lại */ }
    onWait(i);
  }
  return null;
}

function setupSaver() {
  const saver = new AutoSaver({
    getData: () => { const s = game.store.state; s.lastSeen = Date.now(); return s; },
    onStatus: (st) => { if (game.store.ui.save !== st) game.store.setUI({ save: st }); },
    onConflict: (j) => game.store.setUI({ conflict: j, save: 'error' }),
  });
  game.saver = saver;
  game.store.saver = saver;
  return saver;
}

function GameView() {
  const ref = useRef(null);
  const { ui } = useStore();
  useEffect(() => {
    const e = new Engine(ref.current);
    game.engine = e;
    e.init();
    return () => { e.destroy(); game.engine = null; };
  }, []);
  const p = ui.panel;
  return (
    <div className="game">
      <canvas ref={ref} className="world" />
      <Hud />
      <Controls />
      <Toasts />
      {p?.type === 'bag' && <BagPanel />}
      {p?.type === 'shop' && <ShopPanel />}
      {p?.type === 'trade' && <TradePanel />}
      {p?.type === 'buildmenu' && <BuildMenuPanel />}
      {p?.type === 'building' && <BuildingPanel id={p.id} />}
      {p?.type === 'land' && <LandPanel id={p.id} />}
      {p?.type === 'settings' && <SettingsPanel />}
      {ui.dialogue && <Dialogue />}
      {ui.offline && <OfflineCard o={ui.offline} />}
      {ui.conflict && <ConflictCard c={ui.conflict} />}
    </div>
  );
}

function OfflineCard({ o }) {
  return (
    <div className="scrim"><section className="panel small"><header><h2>🌊 Chào mừng trở lại!</h2></header><div className="body">
      <p>Trong lúc bạn vắng mặt, làng vẫn hoạt động:</p>
      <ul className="offline"><li>🐟 <b>{o.customers}</b> lượt khách ghé mua</li>{o.cooked > 0 && <li>🍲 <b>{o.cooked}</b> món đã nấu xong</li>}<li>💰 Thu được <Coin n={o.gain} size={18} /> vào két (nhớ thu nhé!)</li></ul>
      <Btn onClick={() => game.store.setUI({ offline: null })}>Tuyệt vời!</Btn>
    </div></section></div>
  );
}
function ConflictCard({ c }) {
  const useServer = () => { game.store.load(migrate(c.data)); game.saver.resume(c.version); game.store.setUI({ conflict: null }); };
  const keepMine = () => { game.saver.resume(c.version); game.saver.markDirty(); game.store.setUI({ conflict: null }); };
  return (
    <div className="scrim"><section className="panel small"><header><h2>⚠️ Tiến độ khác nhau</h2></header><div className="body">
      <p>Có thiết bị khác vừa lưu tiến độ mới hơn. Bạn muốn dùng bản nào?</p>
      <div className="foot"><Btn onClick={useServer}>Dùng bản mới nhất trên máy chủ</Btn><Btn variant="ghost" onClick={keepMine}>Giữ bản đang chơi (ghi đè)</Btn></div>
    </div></section></div>
  );
}

function Splash({ msg, retry }) {
  return (
    <div className="splash">
      <div className="bubbles">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${(i * 83) % 100}%`, animationDelay: `${(i * 0.7) % 5}s`, width: 8 + (i % 4) * 6, height: 8 + (i % 4) * 6 }} />)}</div>
      <div className="fishy">🐠</div>
      <h1>Làng Đáy Biển</h1>
      <p>{msg}</p>
      {retry && <Btn onClick={retry}>Thử lại</Btn>}
    </div>
  );
}

export default function App() {
  const [stage, setStage] = useState('boot');
  const [msg, setMsg] = useState('Đang kết nối đáy biển…');
  const booted = useRef(false);

  const boot = async () => {
    setStage('boot'); setMsg('Đang kết nối đáy biển…');
    const saver = setupSaver();
    game.store.ui.touch = matchMedia?.('(pointer: coarse)').matches ?? false;
    const j = await openSession((i) => setMsg(i < 2 ? 'Đang kết nối đáy biển…' : 'Đang đánh thức máy chủ… (có thể mất khoảng nửa phút)'));
    if (!j) { setStage('offline'); return; }
    let state = j.data ? migrate(j.data) : newState(NAME_DEFAULT);
    state.sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    game.store.ui.code = j.code;
    game.store.load(state);
    saver.setBase(j.version);
    ensureOrders(state);
    if (j.data) {
      const off = simulateOffline(state, (Date.now() - state.lastSeen) / 1000);
      if (off.gain > 0 || off.cooked > 0) game.store.ui.offline = off;
    }
    game.audio.setVolumes(state.settings);
    game.store.touch(); // lưu ngay: tạo bản lưu đầu tiên / cập nhật phiên
    setStage(state.flags.intro ? 'game' : 'intro');
  };

  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    boot();
    const flush = () => { const s = game.store.state; if (s && game.saver) { if (game.engine) s.pos = { x: Math.round(game.engine.fish.x), y: Math.round(game.engine.fish.y) }; game.saver.dirty = true; game.saver.flushNow(); } };
    const vis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', vis);
    window.addEventListener('pagehide', flush);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', flush); };
  }, []);

  if (stage === 'boot') return <Splash msg={msg} />;
  if (stage === 'offline') return <Splash msg="Không kết nối được máy chủ. Tiến độ chỉ lưu trên máy chủ nên cần có mạng để chơi." retry={() => { booted.current = false; boot(); }} />;
  if (stage === 'intro') return <Intro onDone={(name) => { game.store.commit((s) => { s.name = name; s.flags.intro = true; }); setStage('game'); }} />;
  return <GameView />;
}
