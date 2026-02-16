// ============================================================
// key-license-manager — Server Entry Point
// ============================================================
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { getDatabase, closeDatabase } from './database';
import { initController } from './server/license.controller';
import licenseRoutes from './server/license.routes';

const PORT = Number(process.env.PORT) || 3001;
const SIGNING_SECRET = process.env.LICENSE_SIGNING_SECRET || 'change-me-in-production-k3y!';
const DB_PATH = process.env.LICENSE_DB_PATH || undefined;

// Inicializa banco
getDatabase(DB_PATH);

// Inicializa controller com segredo de assinatura
initController(SIGNING_SECRET);

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// API routes
app.use('/api', licenseRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Serve frontend estático (se existir)
const publicDir = path.join(__dirname, '..', 'public');
app.use(express.static(publicDir));

// SPA fallback
app.get('{*path}', (_req, res) => {
  const indexPath = path.join(publicDir, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      res.status(404).json({ error: 'Not found' });
    }
  });
});

// Start
const server = app.listen(PORT, () => {
  console.log(`🔑 License Server rodando em http://localhost:${PORT}`);
  console.log(`📁 Database: ${DB_PATH || 'data/licenses.db'}`);
});

// Graceful shutdown
function shutdown() {
  console.log('\n🛑 Encerrando servidor...');
  server.close(() => {
    closeDatabase();
    console.log('✅ Servidor encerrado.');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

export { app };
