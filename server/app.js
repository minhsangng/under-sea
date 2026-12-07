// Ứng dụng API dùng chung cho: máy chủ thường (Render / chạy local) và hàm serverless của Vercel (api/index.js).
import express from 'express';
import { createStore } from './store.js';
import { createApi } from './api.js';

export async function createApiApp() {
  const store = await createStore();
  const app = express();
  app.set('trust proxy', 1);
  app.use('/api', createApi(store));
  app.use('/api', (req, res) => res.status(404).json({ ok: false, error: 'not_found' }));
  return { app, store };
}
