// Hàm serverless cho Vercel: mọi yêu cầu /api/* được vercel.json chuyển về đây.
import { createApiApp } from '../server/app.js';

let ready;
export default async function handler(req, res) {
  try {
    ready ??= createApiApp(); // khởi tạo 1 lần cho mỗi instance (tạo bảng Neon nếu chưa có)
    const { app } = await ready;
    return app(req, res);
  } catch (e) {
    ready = undefined; // lần sau thử khởi tạo lại
    console.error('[api] khởi tạo lỗi:', e);
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify({ ok: false, error: 'init_failed', message: String(e.message ?? e) }));
  }
}
