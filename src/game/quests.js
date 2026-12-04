import { TUTORIAL } from './data.js';
import { countBuildings } from './state.js';

const CHECK = {
  meet: (s) => s.flags.crab,
  forage: (s) => (s.stats.collected.plankton ?? 0) >= 5,
  sell: (s) => s.stats.sold >= 1,
  blueprint: (s) => !!s.bp.stall,
  build: (s) => countBuildings(s, 'stall') >= 1,
  stock: (s) => s.stats.stocked >= 1,
  cash: (s) => s.stats.cash >= 1,
  land: (s) => s.bought >= 1,
  grow: (s) => countBuildings(s, 'diner') + countBuildings(s, 'park') >= 1,
};

/** Hoàn thành tuần tự các bước hướng dẫn; trả về các bước vừa xong (đã cộng thưởng vào s.so). */
export function advanceQuests(s) {
  const done = [];
  while (s.q.step < TUTORIAL.length && CHECK[TUTORIAL[s.q.step].id](s)) {
    const st = TUTORIAL[s.q.step];
    s.so += st.reward;
    done.push(st);
    s.q.step++;
  }
  return done;
}
export const currentStep = (s) => TUTORIAL[s.q.step] ?? null;
export function stepLabel(s) {
  const st = currentStep(s);
  if (!st) return null;
  if (st.id === 'forage') return `${st.text} (${Math.min(5, s.stats.collected.plankton ?? 0)}/5)`;
  return st.text;
}
