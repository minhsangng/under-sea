// Gọi server + tự động lưu MỌI thay đổi lên Neon (không dùng localStorage).
async function post(path, body, opts = {}) {
  const r = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}), credentials: 'same-origin', cache: 'no-store', ...opts });
  let json = null;
  try { json = await r.json(); } catch { /* không phải JSON (vd: server đang khởi động) */ }
  return { status: r.status, ok: r.ok, json };
}

export const api = {
  session: () => post('session'),
  login: (code) => post('login', { code }),
  save: (data, base, keepalive = false) => post('save', { data, base }, { keepalive }),
};

/**
 * Gom các thay đổi liên tiếp rồi lưu (chờ 0,7s sau thay đổi cuối, tối đa 3s).
 * Chỉ một yêu cầu lưu chạy tại một thời điểm; lỗi mạng thì tự thử lại với độ trễ tăng dần.
 */
export class AutoSaver {
  constructor({ getData, onStatus, onConflict }) {
    Object.assign(this, { getData, onStatus, onConflict, base: 0, dirty: false, saving: false, again: false, timer: null, maxTimer: null, retry: 0, dead: false });
  }
  setBase(v) { this.base = v; }
  markDirty() {
    if (this.dead) return;
    this.dirty = true;
    this.onStatus('dirty');
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.flush(), 700);
    if (!this.maxTimer) this.maxTimer = setTimeout(() => this.flush(), 3000);
  }
  async flush(keepalive = false) {
    clearTimeout(this.timer);
    clearTimeout(this.maxTimer);
    this.timer = this.maxTimer = null;
    if (!this.dirty || this.dead) return;
    if (this.saving) { this.again = true; return; }
    this.saving = true;
    this.dirty = false;
    this.onStatus('saving');
    try {
      const r = await api.save(this.getData(), this.base, keepalive);
      if (r.ok && r.json?.ok) { this.base = r.json.version; this.retry = 0; }
      else if (r.status === 409) { this.dead = true; this.onConflict(r.json); return; }
      else throw new Error(`save ${r.status}`);
      this.onStatus(this.dirty ? 'dirty' : 'saved');
    } catch {
      this.dirty = true;
      this.retry++;
      this.onStatus('error');
      this.timer = setTimeout(() => this.flush(), Math.min(15000, 1500 * 2 ** Math.min(this.retry, 4)));
    } finally {
      this.saving = false;
      if (this.again && this.dirty) { this.again = false; this.markDirty(); }
    }
  }
  /** Gọi khi đóng tab / ẩn trang: gửi ngay, kể cả khi trang đang đóng. */
  flushNow() { return this.flush(true); }
  resume(base) { this.base = base; this.dead = false; this.dirty = false; this.onStatus('saved'); }
}
