// Oturma planı (saf JS). Sınıf düzeni: sütun (sıra dizisi) × sıra (önden arkaya) × sırada kişi.
// Koltuk kimliği 'r-c-k': r = sıra (0 = tahtaya en yakın), c = sütun (0 = soldaki, tahtaya bakarken), k = sıradaki yer.
// cls.oturma = { duzen: { sutun, sira, kisi }, yer: { [ogrenciId]: koltukId } } — yalnız cihazda. Ekranda hep öğretmen gözüyle çizilir.
// Yeni eklenen ya da yeri kalmayan öğrenci ilk boş koltuğa numara sırasıyla yerleşir (öndeki sıradan başlayarak).

export const VARSAYILAN_SUTUN = 3;
export const VARSAYILAN_KISI = 2;

const byNo = (a, b) => (parseInt(a.no, 10) || 0) - (parseInt(b.no, 10) || 0) || String(a.no).localeCompare(String(b.no));

// Öğrenci sayısına göre varsayılan düzen: 3 sütun ikili sıra, yetecek kadar sıra (en az 4).
export function varsayilanDuzen(ogrenciSayisi) {
  const sira = Math.max(4, Math.ceil((ogrenciSayisi || 0) / (VARSAYILAN_SUTUN * VARSAYILAN_KISI)));
  return { sutun: VARSAYILAN_SUTUN, sira, kisi: VARSAYILAN_KISI };
}

// Koltuklar yerleşme sırasıyla: önden arkaya, soldan sağa.
export function koltuklar(duzen) {
  const out = [];
  for (let r = 0; r < duzen.sira; r++) for (let c = 0; c < duzen.sutun; c++) for (let k = 0; k < duzen.kisi; k++) out.push(`${r}-${c}-${k}`);
  return out;
}
export const koltukVar = (duzen, id) => {
  const [r, c, k] = String(id).split('-').map(Number);
  return r >= 0 && r < duzen.sira && c >= 0 && c < duzen.sutun && k >= 0 && k < duzen.kisi;
};

// Geçerli yerleşim: silinmiş öğrenci ve düzen dışında kalan koltuk temizlenir, yeri olmayanlar boşlara yerleşir.
// Döner: { duzen, yer, degisti } — degisti true ise kaydedilmeli.
export function yerlesim(cls) {
  const ogrenciler = Object.values(cls.students || {}).sort(byNo);
  const o = cls.oturma || {};
  let duzen = o.duzen || varsayilanDuzen(ogrenciler.length);
  const kapasite = duzen.sira * duzen.sutun * duzen.kisi;
  // Öğrenci koltuktan fazlaysa arkaya sıra eklenir (kimse dışarıda kalmasın).
  if (kapasite < ogrenciler.length) duzen = { ...duzen, sira: Math.ceil(ogrenciler.length / (duzen.sutun * duzen.kisi)) };
  const yer = {};
  const dolu = new Set();
  ogrenciler.forEach((s) => {
    const k = (o.yer || {})[s.id];
    if (k && koltukVar(duzen, k) && !dolu.has(k)) {
      yer[s.id] = k;
      dolu.add(k);
    }
  });
  const bos = koltuklar(duzen).filter((k) => !dolu.has(k));
  ogrenciler.forEach((s) => {
    if (!yer[s.id]) yer[s.id] = bos.shift();
  });
  const eski = o.yer || {};
  const degisti =
    !o.duzen ||
    duzen !== o.duzen ||
    Object.keys(yer).length !== Object.keys(eski).length ||
    Object.entries(yer).some(([id, k]) => eski[id] !== k);
  return { duzen, yer, degisti };
}

// Öğrenciyi koltuğa taşı; koltukta biri varsa yer değiştirirler.
export function tasi(yer, ogrenciId, koltuk) {
  const next = { ...yer };
  const oradaki = Object.keys(next).find((id) => next[id] === koltuk);
  const eskiYer = next[ogrenciId];
  next[ogrenciId] = koltuk;
  if (oradaki && oradaki !== ogrenciId) {
    if (eskiYer) next[oradaki] = eskiYer;
    else delete next[oradaki];
  }
  return next;
}

// Herkesi numara sırasıyla baştan yerleştir.
export function numaraSirasiyla(cls, duzen) {
  const ogrenciler = Object.values(cls.students || {}).sort(byNo);
  const ks = koltuklar(duzen);
  return Object.fromEntries(ogrenciler.map((s, i) => [s.id, ks[i]]));
}
