import { useEffect, useRef } from 'react';
import { game } from '../game/game.js';
import { NPCS } from '../game/data.js';
import { closeDialogue } from '../game/actions.js';
import { drawCrab, drawSquid, drawTurtle } from '../game/art_creatures.js';
import { drawOc } from '../game/art_buildings.js';
import { Btn, useRaf, useStore, useTypewriter } from './Kit.jsx';

function Portrait({ who }) {
  const ref = useRef(null);
  useRaf((t) => {
    const c = ref.current;
    if (!c) return;
    const g = c.getContext('2d');
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.clearRect(0, 0, 100, 100);
    g.save();
    if (who === 'crab') { g.translate(50, 70); drawCrab(g, t, { scale: 0.62, talk: 1 }); }
    else if (who === 'squid') { g.translate(50, 62); drawSquid(g, t, { scale: 0.56, talk: 1 }); }
    else if (who === 'turtle') { g.translate(46, 62); drawTurtle(g, t, { scale: 0.58 }); }
    else if (who === 'shell') { g.translate(50, 52); drawOc(g, t, { scale: 0.85 }); }
    g.restore();
  });
  return <canvas ref={ref} width={200} height={200} className="portrait" />;
}

export function Dialogue() {
  const { ui } = useStore();
  const d = ui.dialogue;
  const line = d.lines[d.i];
  const pitch = NPCS[line.who]?.voice ?? 200;
  const [shown, done, skip] = useTypewriter(line.text, { onChar: () => game.audio.play('talk', { pitch }) });
  const last = d.i >= d.lines.length - 1;
  const advance = () => {
    if (!done) return skip();
    if (!last) { game.audio.play('click'); game.store.setUI({ dialogue: { ...d, i: d.i + 1 } }); }
    else if (!d.choices) { game.audio.play('close'); closeDialogue(); }
  };
  const adv = useRef(advance);
  adv.current = advance;
  useEffect(() => {
    const k = (e) => { if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'e') { e.preventDefault(); adv.current(); } if (e.key === 'Escape' && !d.choices) closeDialogue(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [d.choices]);
  return (
    <div className="dlg-wrap" onPointerDown={(e) => { if (e.target.closest('.btn')) return; advance(); }}>
      <div className="dlg">
        <Portrait who={line.who} />
        <div className="dlg-main">
          <div className="dlg-name">{NPCS[line.who]?.name}<small>{NPCS[line.who]?.title}</small></div>
          <p>{shown}<span className="caret" style={{ opacity: done ? 1 : 0 }}>▾</span></p>
          {done && last && d.choices && <div className="dlg-choices">{d.choices.map((c, i) => <Btn key={i} variant={i === 0 ? 'primary' : 'ghost'} onClick={() => closeDialogue(c)}>{c.label}</Btn>)}</div>}
        </div>
      </div>
    </div>
  );
}
