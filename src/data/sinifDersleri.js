// Sınıf öğretmeninin dersleri (ilkokul 1–4). Sınıf öğretmeni TEK sınıfa (ör. 3-A) bütün dersleri girer ve her ders
// için AYRI yıllık plan kullanır (Türkçe, Matematik, Hayat Bilgisi… — MEB çerçeve planları da ders ders yayımlanır).
// Uygulamada: branş 'sinif' (Sınıf Öğretmeni) + ders programı hücresinde alt ders (`lesson.alt`, ör. 'turkce');
// yıllık plan alt derse göre ayrı tutulur (PlanContext: plan.alt), ana kart o saatteki alt dersin planını açar.
// Sınıf ve öğrenci listesi tek kalır (ödev, puan, evrak hepsi o sınıfta).
// grades: dersin okutulduğu sınıflar (MEB ilkokul haftalık ders çizelgesi, kullanıcının listesi 2026-11-15):
// 1: Türkçe, Matematik, Hayat Bilgisi, Görsel, Müzik, Beden, Rehberlik, Serbest Etkinlikler · 2: + İngilizce
// 3: + Fen Bilimleri · 4: Hayat Bilgisi yerine Sosyal Bilgiler; + DKAB, İnsan Hakları…, Trafik Güvenliği.
// SIRA = seçim ekranındaki sıra (kullanıcı isteği): Türkçe, Matematik, Fen, Sosyal, Görsel, Müzik, Beden, sonra diğerleri.
// id'ler programdaki hücrelere ve planlara yazılı — DEĞİŞTİRME (yeni ders = yeni id).
export const SINIF_DERSLERI = [
  { id: 'turkce', short: 'TÜR', name: 'Türkçe', grades: [1, 2, 3, 4] },
  { id: 'matematik', short: 'MAT', name: 'Matematik', grades: [1, 2, 3, 4] },
  { id: 'fen', short: 'FEN', name: 'Fen Bilimleri', grades: [3, 4] },
  { id: 'sosyal', short: 'SB', name: 'Sosyal Bilgiler', grades: [4] },
  { id: 'gorsel', short: 'GS', name: 'Görsel Sanatlar', grades: [1, 2, 3, 4] },
  { id: 'muzik', short: 'MÜZ', name: 'Müzik', grades: [1, 2, 3, 4] },
  { id: 'beden', short: 'BEO', name: 'Beden Eğitimi ve Oyun', grades: [1, 2, 3, 4] },
  { id: 'hayat', short: 'HB', name: 'Hayat Bilgisi', grades: [1, 2, 3] },
  { id: 'ingilizce', short: 'İNG', name: 'İngilizce', grades: [2, 3, 4] },
  { id: 'din', short: 'DKAB', name: 'Din Kültürü ve Ahlak Bilgisi', grades: [4] },
  { id: 'ihvd', short: 'İHVD', name: 'İnsan Hakları, Vatandaşlık ve Demokrasi', grades: [4] },
  { id: 'trafik', short: 'TG', name: 'Trafik Güvenliği', grades: [4] },
  { id: 'rehberlik', short: 'RHB', name: 'Rehberlik', grades: [1, 2, 3, 4] },
  { id: 'serbest', short: 'SE', name: 'Serbest Etkinlikler', grades: [1, 2, 3, 4] },
];
const BY_ID = Object.fromEntries(SINIF_DERSLERI.map((d) => [d.id, d]));
export const altDersOf = (id) => (id ? BY_ID[id] || null : null);
// O sınıf düzeyinde okutulan dersler (düzey bilinmiyorsa hepsi).
export const altDerslerFor = (grade) => SINIF_DERSLERI.filter((d) => !grade || d.grades.includes(grade));
// Branş alt derslerle mi çalışıyor (yalnız Sınıf Öğretmeni).
export const altDersli = (branchOrId) => (typeof branchOrId === 'string' ? branchOrId : branchOrId && branchOrId.id) === 'sinif';

// Rehberlik ve Yönlendirme (ortaokul 7. sınıf + lise): branştan bağımsız, sınıfın rehber öğretmeni girer. Ayrı branş
// değil — ders programı hücresinde öğretmenin kendi dersi + alt 'rehberlik' (sınıf öğretmenliğindeki alt ders yapısı):
// hücrede RHB yazar, plan ayrı tutulur (plan.alt = 'rehberlik'). MEB'in çerçeve planı yok (2026-11-15 aranıp
// bulunamadı), öğretmen yükler.
export const REHBERLIK = 'rehberlik';
export const REHBERLIK_SINIFLARI = [7, 9, 10, 11, 12];
// Branş öğretmeni için bu düzeyde Rehberlik seçeneği var mı (sınıf öğretmeninde zaten alt ders listesinde).
export const rehberlikSecilir = (branchOrId, grade) => !altDersli(branchOrId) && REHBERLIK_SINIFLARI.includes(grade);
