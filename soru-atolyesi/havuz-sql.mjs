// Havuz JSON'u → sunucuya yüklenecek SQL (insert … on conflict: aynı kimlik güncellenir).
// Kullanım: node soru-atolyesi/havuz-sql.mjs soru-atolyesi/havuz/8.json > soru-atolyesi/havuz/8.sql
import fs from 'node:fs';
const list = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
// Satır sonu SQL'e ham yazılmaz: editöre yapıştırınca LF → CRLF olup metne \r giriyordu (2026-11-07).
const s = (v) => (v == null ? 'null' : `'${String(v).replace(/'/g, "''").replace(/\r?\n/g, "' || chr(10) || '")}'`);
// catisir sütunu migration 20261110000000_question_conflicts.sql ile gelir.
const dizi = (a) => `'{${(a || []).map((x) => `"${x}"`).join(',')}}'::text[]`;
const rows = list.map((q) =>
  `(${s(q.id)}, ${s(q.ders)}, ${q.sinif}, ${q.unite ?? 'null'}, ${s(q.cikti)}, ${q.zorluk || 2}, ${s(q.amac || 'deneme')}, ${s(q.metin || '')}, ${s(q.soru)}, ${s(JSON.stringify(q.siklar))}::jsonb, ${q.cevap}, ${s(q.kaynak)}, ${dizi(q.catisir)})`);
console.log(`-- Soru havuzu: ${list.length} soru (${process.argv[2]})
insert into public.questions (id, ders, sinif, unite, cikti, zorluk, amac, metin, soru, siklar, cevap, kaynak, catisir) values
${rows.join(',\n')}
on conflict (id) do update set ders = excluded.ders, sinif = excluded.sinif, unite = excluded.unite, cikti = excluded.cikti,
  zorluk = excluded.zorluk, amac = excluded.amac, metin = excluded.metin, soru = excluded.soru, siklar = excluded.siklar, cevap = excluded.cevap, kaynak = excluded.kaynak,
  catisir = excluded.catisir;`);
