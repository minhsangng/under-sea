import 'dotenv/config';
import express from 'express';
import compression from 'compression';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStore } from './store.js';
import { createApi } from './api.js';
import { startKeepAlive } from './cron.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '..', 'dist');
const PORT = process.env.PORT || 5001;

const app = express();
app.set('trust proxy', 1);
app.use(compression());
app.use(express.json({ limit: '300kb' }));

const store = await createStore();
app.use('/api', createApi(store));
app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'not_found' }));

// File có mã băm trong tên (Vite) cache 1 năm; index.html KHÔNG cache để bản mới có hiệu lực ngay.
app.use('/assets', express.static(path.join(dist, 'assets'), { maxAge: '1y', immutable: true }));
app.use('/assets', (req, res) => res.sendStatus(404));
app.use(
  express.static(dist, {
    maxAge: '1h',
    setHeaders(res, file) {
      if (file.endsWith('.html')) res.setHeader('Cache-Control', 'no-cache');
    },
  }),
);
app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(dist, 'index.html'), { headers: { 'Cache-Control': 'no-cache' } }));

app.listen(PORT, () => console.log(`Server chạy ở cổng ${PORT} (lưu: ${store.kind})`));
startKeepAlive();
