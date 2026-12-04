// Giữ server Render (gói free) khỏi "ngủ": tự gọi /api/health mỗi 14 phút. Chỉ chạy khi có RENDER_EXTERNAL_URL.
export function startKeepAlive(env = process.env) {
  const base = env.RENDER_EXTERNAL_URL;
  if (!base) return;
  setInterval(async () => {
    try {
      const r = await fetch(`${base}/api/health`, { signal: AbortSignal.timeout(20_000) });
      console.log('[keepalive]', r.status);
    } catch (e) {
      console.warn('[keepalive] lỗi:', e.message);
    }
  }, 14 * 60 * 1000).unref();
}
