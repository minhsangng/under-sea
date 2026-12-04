import { GameStore } from './store.js';
import { audio } from './audio.js';

/** Điểm truy cập chung (store, âm thanh, engine) cho giao diện và các hành động. */
export const game = { store: new GameStore(), audio, engine: null, saver: null };
if (typeof window !== 'undefined') window.__game = game; // phục vụ kiểm tra / gỡ lỗi
