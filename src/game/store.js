// Kho trạng thái: state (được lưu lên Neon) + ui (chỉ ở trình duyệt). Mọi thay đổi game phải đi qua commit().
export class GameStore {
  constructor() {
    this.state = null;
    this.ui = { panel: null, dialogue: null, toasts: [], build: null, touch: false, save: 'saved', hint: null, free: false, offline: null, conflict: null };
    this.ver = 0;
    this.listeners = new Set();
    this.saver = null;
    this._toastId = 1;
  }

  subscribe = (fn) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };
  getVersion = () => this.ver;
  emit() {
    this.ver++;
    for (const f of this.listeners) f();
  }

  load(state) {
    this.state = state;
    this.emit();
  }

  /** Thay đổi dữ liệu game -> tự động đánh dấu cần lưu lên server. */
  commit(fn) {
    fn(this.state);
    this.touch();
    this.emit();
  }

  /** Đánh dấu cần lưu mà không phát sự kiện giao diện (dùng cho tiến độ nấu ăn...). */
  touch() {
    this.state.updated = Date.now();
    this.state.lastSeen = Date.now();
    this.saver?.markDirty();
  }

  setUI(patch) {
    Object.assign(this.ui, typeof patch === 'function' ? patch(this.ui) : patch);
    this.emit();
  }

  toast(msg, kind = 'info', ms = 2600) {
    const id = this._toastId++;
    this.ui.toasts = [...this.ui.toasts.slice(-3), { id, msg, kind }];
    this.emit();
    setTimeout(() => {
      this.ui.toasts = this.ui.toasts.filter((t) => t.id !== id);
      this.emit();
    }, ms);
  }
}
