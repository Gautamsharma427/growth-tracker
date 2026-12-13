import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDatabase } from './db.js';
import { createApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dbPath = process.env.TRACKER_DB_PATH || path.join(rootDir, 'data', 'tracker.db');
const staticDir = process.env.NODE_ENV === 'production' ? path.join(rootDir, 'dist') : null;
const port = Number(process.env.PORT || 3001);

const db = createDatabase(dbPath);
const app = createApp(db, { staticDir });

app.listen(port, '0.0.0.0', () => {
  console.log(`31-Day Personal Growth Tracker API listening on http://localhost:${port}`);
});
