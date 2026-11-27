// Ders zili sesleri (assets/sounds/zil_*.wav) — kodla üretilir, dışarıdan ses dosyası yok (telif sorunu olmasın).
// Çalıştır: node tools/ses/zil-sesleri.mjs   → assets/sounds/zil_dingdong.wav, zil_melodi.wav, zil_yumusak.wav
// Klasik zil (zil.wav) eskisi gibi kalır. Biçim: 44,1 kHz, mono, 16 bit PCM (iOS/Android bildirim sesi olarak geçerli,
// iOS sınırı 30 sn). Ses eklenince: src/utils/bell.js → ZIL_SESLERI + app.json expo-notifications "sounds" (YENİ DERLEME).
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const HZ = 44100;

// Çan benzeri nota: temel + kısmi titreşimler, üstel sönüm, yumuşak başlangıç.
function nota(buf, bas, frek, sure, { kismi = [[1, 1], [2, 0.35], [3, 0.15], [4.2, 0.08]], sonum = 2.2, hacim = 1, atak = 0.006 } = {}) {
  const i0 = Math.round(bas * HZ);
  const n = Math.round(sure * HZ);
  for (let i = 0; i < n && i0 + i < buf.length; i++) {
    const t = i / HZ;
    const zarf = Math.min(1, t / atak) * Math.exp(-sonum * t);
    let v = 0;
    for (const [oran, guc] of kismi) v += guc * Math.sin(2 * Math.PI * frek * oran * t) * Math.exp(-sonum * (oran - 1) * 0.6 * t);
    buf[i0 + i] += v * zarf * hacim;
  }
}

function wavYaz(dosya, buf) {
  let tepe = 0;
  for (const v of buf) tepe = Math.max(tepe, Math.abs(v));
  const k = tepe ? 0.85 / tepe : 1;
  const veri = Buffer.alloc(buf.length * 2);
  // Sonda 30 ms sessizliğe in (tık sesi olmasın).
  const kuyruk = Math.round(0.03 * HZ);
  buf.forEach((v, i) => {
    const son = buf.length - i < kuyruk ? (buf.length - i) / kuyruk : 1;
    veri.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(v * k * son * 32767))), i * 2);
  });
  const h = Buffer.alloc(44);
  h.write('RIFF', 0);
  h.writeUInt32LE(36 + veri.length, 4);
  h.write('WAVE', 8);
  h.write('fmt ', 12);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(HZ, 24);
  h.writeUInt32LE(HZ * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write('data', 36);
  h.writeUInt32LE(veri.length, 40);
  const yol = path.join(ROOT, 'assets/sounds', dosya);
  fs.writeFileSync(yol, Buffer.concat([h, veri]));
  console.log(`✓ ${dosya}  ${(buf.length / HZ).toFixed(1)} sn  ${Math.round((44 + veri.length) / 1024)} KB`);
}

const bos = (sn) => new Float64Array(Math.round(sn * HZ));

// 1) Ding-dong: iki nota (Mi5 → Do5), kapı zili gibi.
{
  const b = bos(2.2);
  nota(b, 0, 659.25, 1.2, { sonum: 2.4 });
  nota(b, 0.55, 523.25, 1.6, { sonum: 2.0 });
  wavYaz('zil_dingdong.wav', b);
}

// 2) Melodi: Do5 – Mi5 – Sol5 – Do6, ksilofon gibi kısa ve neşeli.
{
  const b = bos(2.0);
  const ksilofon = { kismi: [[1, 1], [3.9, 0.25], [9.2, 0.05]], sonum: 4.5 };
  [523.25, 659.25, 783.99].forEach((f, i) => nota(b, i * 0.22, f, 0.6, ksilofon));
  nota(b, 0.66, 1046.5, 1.3, { ...ksilofon, sonum: 2.6 });
  wavYaz('zil_melodi.wav', b);
}

// 3) Yumuşak: tek, sakin çan (La5), uzun sönüm, yavaş başlangıç.
{
  const b = bos(2.6);
  nota(b, 0, 880, 2.6, { kismi: [[1, 1], [2.76, 0.12], [5.4, 0.03]], sonum: 1.4, atak: 0.03 });
  wavYaz('zil_yumusak.wav', b);
}
