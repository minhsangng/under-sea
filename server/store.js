// Lớp lưu trữ: Neon (Postgres) khi có DATABASE_URL, ngược lại dùng file JSON (chỉ để thử trên máy).
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';

export async function createStore(env = process.env) {
  if (env.DATABASE_URL) {
    const { neon } = await import('@neondatabase/serverless');
    const store = new NeonStore(neon(env.DATABASE_URL));
    await store.init();
    return store;
  }
  if (env.VERCEL) throw new Error('Thiếu biến môi trường DATABASE_URL (chuỗi kết nối Neon). Vào Vercel → Settings → Environment Variables, thêm rồi Redeploy.');
  console.warn('[store] CHƯA có DATABASE_URL: đang lưu tạm vào .data/store.json (đừng dùng khi deploy).');
  return new FileStore(path.resolve('.data/store.json'));
}

export class NeonStore {
  kind = 'neon';
  constructor(sql) {
    this.sql = sql;
  }

  async init() {
    const sql = this.sql;
    await sql`create table if not exists ov_players (
      id uuid primary key default gen_random_uuid(),
      key_hash text not null unique,
      created_at timestamptz not null default now(),
      last_seen timestamptz not null default now()
    )`;
    await sql`create table if not exists ov_saves (
      player_id uuid primary key references ov_players(id) on delete cascade,
      data jsonb not null,
      version integer not null default 1,
      updated_at timestamptz not null default now()
    )`;
  }

  async createPlayer(hash) {
    const rows = await this.sql`insert into ov_players (key_hash) values (${hash}) returning id`;
    return rows[0].id;
  }

  async findByHash(hash) {
    const rows = await this.sql`update ov_players set last_seen = now() where key_hash = ${hash} returning id`;
    return rows[0]?.id ?? null;
  }

  async load(id) {
    const rows = await this.sql`select data, version from ov_saves where player_id = ${id}`;
    return rows[0] ? { data: rows[0].data, version: rows[0].version } : null;
  }

  /** Ghi có kiểm tra phiên bản. base = phiên bản client đang giữ (0 = chưa từng lưu). */
  async save(id, data, base) {
    const json = JSON.stringify(data);
    if (base === 0) {
      const ins = await this.sql`insert into ov_saves (player_id, data, version) values (${id}, ${json}::jsonb, 1)
        on conflict (player_id) do nothing returning version`;
      if (ins[0]) return { ok: true, version: ins[0].version };
    } else {
      const upd = await this.sql`update ov_saves set data = ${json}::jsonb, version = version + 1, updated_at = now()
        where player_id = ${id} and version = ${base} returning version`;
      if (upd[0]) return { ok: true, version: upd[0].version };
    }
    const cur = await this.load(id);
    return { ok: false, conflict: true, ...(cur ?? { data: null, version: 0 }) };
  }
}

class FileStore {
  kind = 'file';
  constructor(file) {
    this.file = file;
    this.db = { players: {}, saves: {} };
    try {
      this.db = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch {
      /* file chưa có */
    }
  }

  flush() {
    fs.mkdirSync(path.dirname(this.file), { recursive: true });
    fs.writeFileSync(this.file, JSON.stringify(this.db));
  }

  async createPlayer(hash) {
    const id = randomUUID();
    this.db.players[id] = { hash };
    this.flush();
    return id;
  }

  async findByHash(hash) {
    return Object.keys(this.db.players).find((id) => this.db.players[id].hash === hash) ?? null;
  }

  async load(id) {
    const s = this.db.saves[id];
    return s ? { data: s.data, version: s.version } : null;
  }

  async save(id, data, base) {
    const cur = this.db.saves[id];
    const curV = cur?.version ?? 0;
    if (curV !== base) return { ok: false, conflict: true, data: cur?.data ?? null, version: curV };
    this.db.saves[id] = { data, version: curV + 1 };
    this.flush();
    return { ok: true, version: curV + 1 };
  }
}
