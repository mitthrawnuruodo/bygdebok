// Local editing tool for data/. It has no login and must never be deployed.
import { existsSync, readFileSync } from 'node:fs';
import { stripTypeScriptTypes } from 'node:module';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { isLocalRequest } from './security.ts';
import { readAll, SaveError, saveAliases, saveBook } from './storage.ts';

const HOST = '127.0.0.1';
const PORT = 5180;
const root = fileURLToPath(new URL('..', import.meta.url));
const dataDir = resolve(process.argv[2] ?? join(root, 'data'));

const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  if (!isLocalRequest(req.headers.host, req.headers.origin)) {
    res.status(403).send('Only local requests are allowed');
    return;
  }
  res.set({
    'Cache-Control': 'no-store',
    'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'",
  });
  next();
});

const pages = {
  '/': 'admin/index.html',
  '/admin.css': 'admin/admin.css',
  '/site.css': 'src/styles.css',
  '/favicon.svg': 'public/favicon.svg',
};
for (const [path, file] of Object.entries(pages)) {
  app.get(path, (_req, res) => res.sendFile(join(root, file)));
}

// Browsers cannot run TypeScript, so the types are removed on the way out.
app.get(/^\/(admin|shared)\/([a-z-]+\.ts)$/, (req, res, next) => {
  const file = join(root, req.params[0]!, req.params[1]!);
  if (!existsSync(file)) return next();
  res.type('text/javascript').send(stripTypeScriptTypes(readFileSync(file, 'utf8')));
});

app.use(express.json({ limit: '5mb' }));

app.get('/api/data', (_req, res) => {
  res.json(readAll(dataDir));
});

app.put('/api/books/:id', (req, res) => {
  res.json({ version: saveBook(dataDir, req.params.id, req.body?.data, req.body?.version) });
});

app.put('/api/aliases', (req, res) => {
  res.json({ version: saveAliases(dataDir, req.body?.data, req.body?.version) });
});

app.use((error: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  if (!(error instanceof SaveError)) console.error(error);
  res.status(error.status ?? 500).json({ error: error.message });
});

app.listen(PORT, HOST, (error) => {
  if (error) throw error;
  console.log(`Admin: http://${HOST}:${PORT}\nEditing ${dataDir}`);
});
