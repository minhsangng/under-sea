// API: mã người chơi lưu trong cookie HttpOnly (không dùng localStorage); mọi tiến độ nằm ở server.
import express from 'express';
import { createHmac, randomBytes } from 'node:crypto';

const COOKIE = 'ov_id';
const MAX_BODY = 300_000;
const MAX_SAVE_BYTES = 250_000;
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford: bỏ I L O U cho dễ đọc

function makeCode() {
  const bytes = randomBytes(10); // 80 bit
  let bits = '';
  for (const b of bytes) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i < 80; i += 5) out += B32[parseInt(bits.slice(i, i + 5), 2)];
  return out.match(/.{4}/g).join('-'); // XXXX-XXXX-XXXX-XXXX
}

const normalize = (code) =>
  String(code ?? '')
    .toUpperCase()
    .replace(/O/g, '0')
    .replace(/[IL]/g, '1')
    .replace(/[^0-9A-Z]/g, '');

/** Đọc thân yêu cầu JSON. Trên Vercel, req.body có thể đã được đọc sẵn; chạy thường thì đọc từ luồng. */
async function readJson(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') { try { return JSON.parse(req.body || '{}'); } catch { return {}; } }
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BODY) throw Object.assign(new Error('too_large'), { status: 413 });
    chunks.push(c);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

function readCookie(req, name) {
  const m = (req.headers.cookie ?? '').split(/;\s*/).find((c) => c.startsWith(name + '='));
  return m ? decodeURIComponent(m.slice(name.length + 1)) : null;
}

export function createApi(store, env = process.env) {
  const pepper = env.KEY_PEPPER || 'dev-pepper-doi-di';
  if (!env.KEY_PEPPER) console.warn('[api] CHƯA có KEY_PEPPER: đang dùng giá trị mặc định (hãy đặt biến này khi deploy).');
  const hashOf = (code) => createHmac('sha256', pepper).update(normalize(code)).digest('hex');

  const setCookie = (req, res, code) => {
    const secure = req.secure || req.headers['x-forwarded-proto'] === 'https';
    res.setHeader(
      'Set-Cookie',
      `${COOKIE}=${encodeURIComponent(code)}; Path=/; Max-Age=${60 * 60 * 24 * 365 * 2}; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}`,
    );
  };

  // giới hạn thử mã khôi phục: 10 lần / 10 phút / IP
  const tries = new Map();
  const tooMany = (ip) => {
    const now = Date.now();
    const arr = (tries.get(ip) ?? []).filter((t) => now - t < 600_000);
    arr.push(now);
    tries.set(ip, arr);
    return arr.length > 10;
  };

  const wrap = (fn) => async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      await fn(req, res);
    } catch (e) {
      console.error('[api]', e);
      res.status(500).json({ ok: false, error: 'server_error' });
    }
  };

  const router = express.Router();
  router.use(async (req, res, next) => {
    try { req.body = await readJson(req); next(); } catch (e) { res.status(e.status ?? 400).json({ ok: false, error: e.message }); }
  });

  router.get('/health', (req, res) => res.json({ ok: true, store: store.kind }));

  // Mở phiên: có cookie hợp lệ -> trả bản lưu; chưa có -> tạo người chơi mới.
  router.post(
    '/session',
    wrap(async (req, res) => {
      const code = readCookie(req, COOKIE);
      let id = code ? await store.findByHash(hashOf(code)) : null;
      let newCode = null;
      if (!id) {
        newCode = makeCode();
        id = await store.createPlayer(hashOf(newCode));
        setCookie(req, res, newCode);
      }
      const save = await store.load(id);
      res.json({ ok: true, isNew: !!newCode, code: newCode ?? code, data: save?.data ?? null, version: save?.version ?? 0 });
    }),
  );

  // Lưu có kiểm tra phiên bản (tối ưu "ai ghi trước"); 409 = thiết bị khác đã lưu mới hơn.
  router.post(
    '/save',
    wrap(async (req, res) => {
      const code = readCookie(req, COOKIE);
      const id = code ? await store.findByHash(hashOf(code)) : null;
      if (!id) return res.status(401).json({ ok: false, error: 'no_session' });
      const { data, base } = req.body ?? {};
      if (!data || typeof data !== 'object' || !Number.isInteger(base) || base < 0) return res.status(400).json({ ok: false, error: 'bad_request' });
      if (JSON.stringify(data).length > MAX_SAVE_BYTES) return res.status(413).json({ ok: false, error: 'too_large' });
      let r = await store.save(id, data, base);
      // Xung đột nhưng bản đang lưu cũng do chính phiên (sid) này ghi: chỉ là 2 yêu cầu chồng nhau -> ghi tiếp trên phiên bản mới nhất.
      if (!r.ok && r.conflict && data.sid && r.data?.sid === data.sid) r = await store.save(id, data, r.version);
      if (!r.ok) return res.status(409).json({ ok: false, conflict: true, data: r.data, version: r.version });
      res.json({ ok: true, version: r.version });
    }),
  );

  // Đăng nhập bằng mã khôi phục (chuyển sang máy khác).
  router.post(
    '/login',
    wrap(async (req, res) => {
      if (tooMany(req.ip)) return res.status(429).json({ ok: false, error: 'too_many' });
      const code = String(req.body?.code ?? '');
      if (normalize(code).length !== 16) return res.status(400).json({ ok: false, error: 'bad_code' });
      const id = await store.findByHash(hashOf(code));
      if (!id) return res.status(404).json({ ok: false, error: 'not_found' });
      const pretty = normalize(code).match(/.{4}/g).join('-');
      setCookie(req, res, pretty);
      const save = await store.load(id);
      res.json({ ok: true, code: pretty, data: save?.data ?? null, version: save?.version ?? 0 });
    }),
  );

  return router;
}
