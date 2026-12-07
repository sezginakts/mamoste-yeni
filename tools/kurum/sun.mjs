// Kurum paneli (tools/kurum/panel.html) için yerel sunucu: http://localhost:8095 — launch "kurum-panel".
// supabase-js uygulamanın node_modules'undan verilir (dış CDN yok). Yalnız bu bilgisayarda açılır.
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const DIZIN = path.dirname(fileURLToPath(import.meta.url));
const PORT = +process.env.PORT || 8095;
const DOSYALAR = {
  '/': [path.join(DIZIN, 'panel.html'), 'text/html; charset=utf-8'],
  '/supabase.js': [path.resolve(DIZIN, '../../node_modules/@supabase/supabase-js/dist/umd/supabase.js'), 'text/javascript; charset=utf-8'],
};

http
  .createServer((req, res) => {
    const d = DOSYALAR[new URL(req.url, 'http://x').pathname];
    if (!d || !fs.existsSync(d[0])) {
      res.writeHead(404);
      res.end('yok');
      return;
    }
    res.writeHead(200, { 'Content-Type': d[1], 'Cache-Control': 'no-store' });
    fs.createReadStream(d[0]).pipe(res);
  })
  .listen(PORT, '127.0.0.1', () => console.log(`Kurum paneli: http://localhost:${PORT}/`));
