// Geliştirme: tahta-site/ klasörünü http://localhost:8091'de sunar (CORS açık). Web'de localhost'tan açılan uygulama
// içeriği (planlar, sesler, okul listesi) yayın sitesi yerine buradan okur (src/utils/icerik.js). Launch: "icerik".
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const KOK = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../tahta-site');
const PORT = +process.env.PORT || 8091;
const TUR = { '.json': 'application/json; charset=utf-8', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript' };

http
  .createServer((req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    const dosya = path.normalize(path.join(KOK, yol));
    if (!dosya.startsWith(KOK) || !fs.existsSync(dosya) || fs.statSync(dosya).isDirectory()) {
      res.writeHead(404);
      res.end('yok');
      return;
    }
    res.writeHead(200, { 'Content-Type': TUR[path.extname(dosya)] || 'application/octet-stream' });
    fs.createReadStream(dosya).pipe(res);
  })
  .listen(PORT, () => console.log(`icerik sunucusu: http://localhost:${PORT}/ → ${KOK}`));
