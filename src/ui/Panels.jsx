import { useEffect, useMemo, useRef, useState } from 'react';
import { game } from '../game/game.js';
import { BAG_UPGRADES, BUILD_ORDER, BUILDINGS, CRAB_STOCK, DISH_ITEMS, ITEMS, RAW_ITEMS, RECIPES, landPrice } from '../game/data.js';
import * as S from '../game/state.js';
import * as A from '../game/actions.js';
import { acceptChance, itemPrice, shopItems } from '../game/economy.js';
import { paintBuilding } from '../game/render.js';
import { api } from '../net/api.js';
import { migrate } from '../game/state.js';
import { Btn, Coin, Item, Panel, Stepper, Tabs, sfx, useRaf, useStore } from './Kit.jsx';

// ---------- Túi ----------
export function BagPanel() {
  const { s } = useStore();
  const [sel, setSel] = useState(null);
  const ids = Object.keys(s.inv);
  const cur = sel && s.inv[sel] ? sel : ids[0];
  return (
    <Panel title="Túi lưới" icon="🎒 " onClose={A.closePanel}>
      <div className="capbar"><div style={{ width: `${(S.invTotal(s) / s.bag) * 100}%` }} /><span>{S.invTotal(s)} / {s.bag} món</span></div>
      {ids.length === 0 ? <p className="empty">Túi đang trống. Hãy chạm vào những chỗ lấp lánh dưới đáy biển để nhặt đồ!</p> : (
        <>
          <div className="grid">{ids.map((id) => <button type="button" key={id} className={`cell ${cur === id ? 'on' : ''}`} onClick={() => { sfx('click'); setSel(id); }}><Item id={id} size={46} n={s.inv[id]} /></button>)}</div>
          {cur && <div className="detail"><Item id={cur} size={54} /><div><h3>{ITEMS[cur].name}</h3><p>{ITEMS[cur].desc}</p><p className="muted">Giá gốc: <Coin n={ITEMS[cur].base} size={16} /></p></div></div>}
        </>
      )}
    </Panel>
  );
}

// ---------- Tiệm Cua Càng ----------
export function ShopPanel() {
  const { s } = useStore();
  const [tab, setTab] = useState('goods');
  const up = A.bagUpgradeInfo(s);
  return (
    <Panel title="Tạp Hóa Cua Càng" icon="🦀 " onClose={A.closePanel}>
      <div className="wallet"><Coin n={s.so} /><span className="muted">Túi {S.invTotal(s)}/{s.bag}</span></div>
      <Tabs tabs={[['goods', 'Nguyên liệu'], ['bp', 'Bản vẽ'], ['bag', 'Túi lưới']]} value={tab} onChange={setTab} />
      {tab === 'goods' && <ul className="rows">{CRAB_STOCK.map((id) => (
        <li key={id}><Item id={id} size={42} /><div className="grow"><b>{ITEMS[id].name}</b><small>Bạn có {S.invCount(s, id)}</small></div><Btn variant="small" onClick={() => A.buyItem(id, 1)} disabled={s.so < A.buyPrice(id)}>Mua 1 · <Coin n={A.buyPrice(id)} size={16} /></Btn><Btn variant="small ghost" onClick={() => A.buyItem(id, 5)} disabled={s.so < A.buyPrice(id) * 5}>×5</Btn></li>
      ))}</ul>}
      {tab === 'bp' && <ul className="rows">{BUILD_ORDER.map((t) => { const d = BUILDINGS[t]; return (
        <li key={t}><div className="bp-ic"><BuildingPreview type={t} /></div><div className="grow"><b>{d.name}</b><small>{d.desc}</small></div>{s.bp[t] ? <span className="tag ok">Đã có</span> : <Btn variant="small" onClick={() => A.buyBlueprint(t)} disabled={s.so < d.blueprint}>Mua · <Coin n={d.blueprint} size={16} /></Btn>}</li>
      ); })}</ul>}
      {tab === 'bag' && <div className="upgrade"><h3>Túi lưới</h3><p>Sức chứa hiện tại: <b>{s.bag}</b> món.</p>{up ? <><p>Nâng cấp lên <b>{up.cap}</b> món:</p><Btn onClick={A.buyBag} disabled={s.so < up.cost}>Nâng cấp · <Coin n={up.cost} size={18} /></Btn></> : <p className="muted">Túi đã ở cấp cao nhất.</p>}</div>}
    </Panel>
  );
}

// ---------- Thương gia Mực Tím ----------
export function TradePanel() {
  const { s } = useStore();
  const [tab, setTab] = useState('sell');
  const ids = Object.keys(s.inv);
  const total = ids.reduce((a, id) => a + A.sellPrice(id) * s.inv[id], 0);
  return (
    <Panel title="Hội Thương Gia Mực Tím" icon="🦑 " onClose={A.closePanel}>
      <div className="wallet"><Coin n={s.so} /></div>
      <Tabs tabs={[['sell', 'Bán đồ'], ['orders', `Đơn hàng (${s.orders.length})`]]} value={tab} onChange={setTab} />
      {tab === 'sell' && (ids.length === 0 ? <p className="empty">Túi đang trống, chưa có gì để bán.</p> : (
        <>
          <ul className="rows">{ids.map((id) => (
            <li key={id}><Item id={id} size={42} n={s.inv[id]} /><div className="grow"><b>{ITEMS[id].name}</b><small>Mua giá <Coin n={A.sellPrice(id)} size={14} /> / món</small></div><Btn variant="small" onClick={() => A.sellItem(id, 1)}>Bán 1</Btn><Btn variant="small ghost" onClick={() => A.sellItem(id, s.inv[id])}>Bán hết</Btn></li>
          ))}</ul>
          <Btn variant="wide" onClick={A.sellAllRaw}>Bán tất cả · <Coin n={total} size={18} /></Btn>
        </>
      ))}
      {tab === 'orders' && <ul className="orders">{s.orders.map((o) => { const ok = A.canFill(o); return (
        <li key={o.id} className={ok ? 'ready' : ''}>
          <div className="needs">{Object.entries(o.needs).map(([id, n]) => <span key={id} className={S.invCount(s, id) >= n ? 'have' : 'lack'}><Item id={id} size={34} n={`${Math.min(S.invCount(s, id), n)}/${n}`} /></span>)}</div>
          <div className="reward"><Coin n={o.so} size={18} />{o.bonus && <Item id="ink" size={26} n="+1" />}</div>
          <Btn variant="small" disabled={!ok} onClick={() => A.completeOrder(o.id)}>Giao hàng</Btn>
        </li>
      ); })}</ul>}
    </Panel>
  );
}

// ---------- Menu xây dựng ----------
export function BuildingPreview({ type }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current, g = c.getContext('2d'), d = BUILDINGS[type];
    const W = d.w * 60, H = d.h * 60 + 14;
    c.width = 160 * 2; c.height = 110 * 2;
    g.scale(2, 2);
    const k = Math.min(160 / (W + 20), 106 / (H + 8));
    g.translate((160 - W * k) / 2, 8 + (100 - H * k) / 2 + 10);
    g.scale(k, k);
    paintBuilding(g, 0.4, { type, lvl: 1, stock: { plankton: 3, clam: 2, seaweed: 2 }, cook: null }, d, 0);
  }, [type]);
  return <canvas ref={ref} style={{ width: 80, height: 55 }} />;
}
export function BuildMenuPanel() {
  const { s } = useStore();
  return (
    <Panel title="Xây dựng" icon="🔨 " onClose={A.closePanel}>
      <div className="wallet"><Coin n={s.so} /></div>
      <ul className="rows build">{BUILD_ORDER.map((t) => { const d = BUILDINGS[t]; const have = s.bp[t]; return (
        <li key={t} className={have ? '' : 'locked'}>
          <div className="bp-ic"><BuildingPreview type={t} /></div>
          <div className="grow"><b>{d.name}</b><small>{d.desc}</small><small className="muted">Kích thước {d.w}×{d.h} ô · đã xây {S.countBuildings(s, t)}</small></div>
          {have ? <Btn variant="small" onClick={() => game.engine.startBuild(t)} disabled={s.so < d.cost}>Xây · <Coin n={d.cost} size={16} /></Btn> : <span className="tag">Cần bản vẽ<br /><small>Cua Càng · {d.blueprint} Sò</small></span>}
        </li>
      ); })}</ul>
      <p className="muted tip">Chọn công trình, kéo trên bản đồ để chọn chỗ (ô xanh = đặt được) rồi bấm ✔.</p>
    </Panel>
  );
}

// ---------- Quản lý công trình ----------
function PriceRow({ b, id }) {
  const p = itemPrice(b, id), base = ITEMS[id].base;
  const chance = Math.round(acceptChance(p, base) * 100);
  return (
    <li>
      <Item id={id} size={40} n={b.stock[id]} />
      <div className="grow"><b>{ITEMS[id].name}</b><small>Giá gốc {base} · khách mua ~{chance}%</small></div>
      <Stepper value={p} min={1} max={base * 3} onDec={() => A.setPrice(b.id, id, p - 1)} onInc={() => A.setPrice(b.id, id, p + 1)} />
      <Btn variant="small ghost" onClick={() => A.moveStock(b.id, id, -(b.stock[id]), 'stock')}>Lấy ra</Btn>
    </li>
  );
}
export function BuildingPanel({ id }) {
  const { s } = useStore();
  const b = S.buildingById(s, id);
  const [tab, setTab] = useState('stock');
  const [confirm, setConfirm] = useState(false);
  if (!b) return null;
  const d = BUILDINGS[b.type];
  const sellsRaw = b.type === 'stall';
  const cashCap = S.levelCap(b, 'cash');
  const up = S.upgradeCost(b);
  const tabs = b.type === 'park' ? [['info', 'Công viên']] : b.type === 'diner' ? [['stock', 'Món ăn'], ['ing', 'Nguyên liệu']] : [['stock', 'Hàng bán']];
  const cur = tabs.some(([k]) => k === tab) ? tab : tabs[0][0];
  const invRaw = RAW_ITEMS.filter((i) => s.inv[i]);
  const invIng = ['plankton', 'seaweed', 'clam', 'shrimp'].filter((i) => s.inv[i]);
  return (
    <Panel title={`${d.name} · Cấp ${b.lvl}`} onClose={A.closePanel} wide>
      <div className="cashbox">
        <div><small>Két tiền</small><div className="capbar gold"><div style={{ width: `${(b.cash / cashCap) * 100}%` }} /><span>{b.cash} / {cashCap}</span></div></div>
        <Btn onClick={() => A.collectCash(b.id)} disabled={b.cash <= 0}>Thu Sò</Btn>
      </div>
      <Tabs tabs={tabs} value={cur} onChange={setTab} />
      {sellsRaw && cur === 'stock' && (
        <>
          <p className="sub">Kho {S.stockTotal(b)}/{S.levelCap(b, 'stock')}. Đặt giá hợp lý: rẻ thì khách đông, đắt thì khách bỏ đi.</p>
          <ul className="rows">{shopItems(b).map((i) => <PriceRow key={i} b={b} id={i} />)}</ul>
          {shopItems(b).length === 0 && <p className="empty">Quầy đang trống. Bỏ hàng từ túi vào bên dưới!</p>}
          <h4>Bỏ hàng vào quầy</h4>
          {invRaw.length === 0 ? <p className="muted">Túi không có nguyên liệu nào.</p> : <div className="chips">{invRaw.map((i) => <span key={i} className="chip"><Item id={i} size={34} n={s.inv[i]} /><Btn variant="small" onClick={() => A.moveStock(b.id, i, 1)}>+1</Btn><Btn variant="small ghost" onClick={() => A.moveStock(b.id, i, 99)}>Tất cả</Btn></span>)}</div>}
        </>
      )}
      {b.type === 'diner' && cur === 'stock' && (
        <>
          <p className="sub">Quán tự nấu khi có đủ nguyên liệu. Món có sẵn {S.stockTotal(b)}/{S.levelCap(b, 'stock')}.</p>
          {b.cook?.recipe && <div className="cooking"><Item id={b.cook.recipe} size={34} /><div className="capbar gold"><div style={{ width: `${(b.cook.t / RECIPES[b.cook.recipe].time) * 100}%` }} /><span>Đang nấu {ITEMS[b.cook.recipe].name}…</span></div></div>}
          <ul className="rows">{shopItems(b).map((i) => <PriceRow key={i} b={b} id={i} />)}</ul>
          {shopItems(b).length === 0 && <p className="empty">Chưa có món nào. Bỏ nguyên liệu ở thẻ bên cạnh.</p>}
          <h4>Công thức</h4>
          <ul className="recipes">{DISH_ITEMS.map((dsh) => <li key={dsh}><Item id={dsh} size={34} /><b>{ITEMS[dsh].name}</b><span>{Object.entries(RECIPES[dsh].needs).map(([k, n]) => `${n} ${ITEMS[k].name}`).join(' + ')}</span></li>)}</ul>
        </>
      )}
      {b.type === 'diner' && cur === 'ing' && (
        <>
          <p className="sub">Kho nguyên liệu {S.ingTotal(b)}/{S.levelCap(b, 'ing')}.</p>
          <ul className="rows">{Object.keys(b.ing).map((i) => <li key={i}><Item id={i} size={40} n={b.ing[i]} /><div className="grow"><b>{ITEMS[i].name}</b></div><Btn variant="small ghost" onClick={() => A.moveStock(b.id, i, -b.ing[i], 'ing')}>Lấy ra</Btn></li>)}</ul>
          <h4>Bỏ nguyên liệu vào bếp</h4>
          {invIng.length === 0 ? <p className="muted">Túi không có nguyên liệu phù hợp.</p> : <div className="chips">{invIng.map((i) => <span key={i} className="chip"><Item id={i} size={34} n={s.inv[i]} /><Btn variant="small" onClick={() => A.moveStock(b.id, i, 1, 'ing')}>+1</Btn><Btn variant="small ghost" onClick={() => A.moveStock(b.id, i, 99, 'ing')}>Tất cả</Btn></span>)}</div>}
        </>
      )}
      {b.type === 'park' && <p className="sub">Vườn Rong kéo thêm khách đến làng (+35% mỗi công viên, tối đa 3) và nhận tiền boa vào két. Đẹp thì khách ở lại lâu!</p>}
      <div className="foot">
        {up != null ? <Btn onClick={() => A.upgradeBuilding(b.id)} disabled={s.so < up}>Nâng cấp lên cấp {b.lvl + 1} · <Coin n={up} size={16} /></Btn> : <span className="tag ok">Cấp tối đa</span>}
        {confirm ? <><Btn variant="danger" onClick={() => A.demolish(b.id)}>Chắc chắn dỡ bỏ</Btn><Btn variant="ghost" onClick={() => setConfirm(false)}>Hủy</Btn></> : <Btn variant="ghost" onClick={() => setConfirm(true)}>Dỡ bỏ</Btn>}
      </div>
    </Panel>
  );
}

// ---------- Mua đất ----------
export function LandPanel({ id }) {
  const { s } = useStore();
  const price = landPrice(s.bought);
  return (
    <Panel title="Mảnh đất rao bán" icon="🪧 " onClose={A.closePanel}>
      <p className="sub">Mở rộng ngôi làng: có thêm chỗ xây quán, công viên… Trang trí hoang dã trên đất sẽ được dọn sạch.</p>
      <div className="upgrade"><Coin n={price} size={26} /><p className="muted">Bạn đang có <Coin n={s.so} size={16} /></p><Btn onClick={() => A.buyPlot(id)} disabled={s.so < price}>Mua mảnh đất này</Btn></div>
    </Panel>
  );
}

// ---------- Cài đặt ----------
export function SettingsPanel() {
  const { s, ui } = useStore();
  const [name, setName] = useState(s.name);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const slider = (key, label) => <label className="slider"><span>{label}</span><input type="range" min="0" max="1" step="0.05" value={s.settings[key]} onChange={(e) => A.setSettings({ [key]: Number(e.target.value) })} onPointerUp={() => sfx('click')} /></label>;
  const login = async () => {
    setMsg('Đang kiểm tra…');
    const r = await api.login(code);
    if (r.ok && r.json?.ok && r.json.data) {
      const st = migrate(r.json.data);
      game.saver.resume(r.json.version);
      game.store.load(st);
      game.store.setUI({ code: r.json.code, panel: null });
      game.store.toast('Đã tải tiến độ từ mã khôi phục!', 'good');
    } else setMsg(r.status === 404 ? 'Không tìm thấy mã này.' : r.json?.data === null ? 'Mã đúng nhưng chưa có tiến độ lưu.' : 'Mã không hợp lệ.');
  };
  return (
    <Panel title="Cài đặt" icon="⚙️ " onClose={A.closePanel}>
      <h4>Âm thanh</h4>
      <label className="check"><input type="checkbox" checked={s.settings.muted} onChange={(e) => { A.setSettings({ muted: e.target.checked }); sfx('toggle'); }} /> Tắt toàn bộ âm thanh</label>
      {slider('master', 'Tổng')}{slider('music', 'Nhạc nền')}{slider('sfx', 'Hiệu ứng')}{slider('amb', 'Tiếng nước')}
      <h4>Chú cá</h4>
      <div className="inline"><input value={name} maxLength={14} onChange={(e) => setName(e.target.value)} aria-label="Tên chú cá" /><Btn variant="small" onClick={() => { A.rename(name); game.store.toast('Đã đổi tên!', 'good'); }}>Đổi tên</Btn></div>
      <h4>Mã khôi phục</h4>
      <p className="sub">Tiến độ tự động lưu lên máy chủ. Để chơi tiếp trên máy khác, nhập mã này ở mục “Đã có mã” khi mở game. Hãy cất mã ở nơi an toàn.</p>
      <div className="code"><code>{ui.code ?? '—'}</code><Btn variant="small" onClick={() => { navigator.clipboard?.writeText(ui.code ?? ''); game.store.toast('Đã chép mã!', 'good'); }}>Chép</Btn></div>
      <h4>Đổi sang tiến độ khác</h4>
      <div className="inline"><input value={code} placeholder="XXXX-XXXX-XXXX-XXXX" onChange={(e) => setCode(e.target.value)} aria-label="Mã khôi phục" /><Btn variant="small" onClick={login} disabled={code.replace(/[^0-9a-z]/gi, '').length < 16}>Tải</Btn></div>
      {msg && <p className="muted">{msg}</p>}
      <p className="muted credits">Làng Đáy Biển · phiên bản 0.1 · toàn bộ hình ảnh và âm thanh được tạo bằng code.</p>
    </Panel>
  );
}
