// Launch "web-ogretmen": uygulamayı 8082'de (evrakların / verilerin olduğu adres)
// ve yerel içerik sunucusunu (8091, evraklar + MEB planları) birlikte açar.
// İçerik sunucusu zaten açıksa ikincisi sessizce kapanır.
import { spawn } from 'node:child_process';

const cocuklar = [
  // PORT'u önizleme 8082 diye verir; içerik sunucusu ona bakmasın, 8091'de kalsın.
  spawn('node', ['tools/icerik/sun.mjs'], { stdio: 'inherit', shell: true, env: { ...process.env, PORT: '8091' } }),
  spawn('npx', ['expo', 'start', '--web', '--port', '8082', '--clear'], { stdio: 'inherit', shell: true }),
];

const kapat = () => { for (const c of cocuklar) { try { c.kill(); } catch {} } process.exit(0); };
process.on('SIGINT', kapat);
process.on('SIGTERM', kapat);
cocuklar[1].on('exit', kapat);
