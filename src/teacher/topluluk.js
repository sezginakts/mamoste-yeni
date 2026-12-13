// Öğretmen topluluğu (2026-12-11, DENEME — sunucu: migration 20261211000000_topluluk.sql, yalnız deneme sunucusunda).
// YALNIZ giriş yapmış öğretmenler. İki pano: 'zumre' (aynı okul + aynı branş) ve 'brans' (bütün Türkiye, aynı branş).
// Yalnız yazı; bağlantı, resim, video yok. Tek resim: öğretmenin profil fotoğrafı — yalnız öğretmenler görür
// (özel Storage kovası "topluluk-foto", imzalı kısa süreli adres). Öğrencinin gördüğü avatar (emoji) değişmez.
import { Platform } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase, rpc } from '../lib/supabase';

const KOVA = 'topluluk-foto';
const MAX_FOTO = 1024 * 1024; // kovanın sınırı (1 MB)

// Seviyeler (panolar): hepsi öğretmenin topluluktaki branşıyla. Okul = okul zümresi, İlçe / İl = ilçe / il zümresi,
// Tüm branşlar = Türkiye'deki bütün branşların öğretmenleri (branş süzgeci yok; kimlik 'turkiye' kaldı).
export const SEVIYELER = [
  { id: 'okul', ad: 'Okul', simge: '🏫' },
  { id: 'ilce', ad: 'İlçe', simge: '📍' },
  { id: 'il', ad: 'İl', simge: '🗺️' },
  { id: 'turkiye', ad: 'Tüm branşlar', simge: '🌍' },
];

// Sunucu "profil-yok" derse okul + branş seçilmemiş demektir.
export const profilYokMu = (e) => /profil-yok/.test(String((e && e.message) || e || ''));

const tek = (r) => (Array.isArray(r) ? r[0] : r);
export const toplulukBenim = async () => {
  const row = tek(await rpc('topluluk_benim'));
  return {
    okulKodu: (row && row.okul_kodu) || '',
    okulAdi: (row && row.okul_adi) || '',
    il: (row && row.il) || '',
    ilce: (row && row.ilce) || '',
    brans: (row && row.brans) || '',
    foto: (row && row.foto) || '',
    kurallar: !!(row && row.kurallar),
    mesajKapali: !!(row && row.mesaj_kapali),
    // Profil öbür öğretmenlere görünüyor mu? Varsayılan gizli; öğretmen "Topluluğu aktif et" ile açar.
    aktif: !!(row && row.aktif),
    // Kestirme doğrulama: 90 günlük deneme süresinde topluluk dışında 7 farklı gün kullanım → doğrulanır.
    dogrulandi: !!(row && row.dogrulandi),
    kilitli: !!(row && row.kilitli),
    denemeKalanGun: row && row.deneme_kalan_gun != null ? row.deneme_kalan_gun : null,
    kullanimGun: (row && row.kullanim_gun) || 0,
    gerekenGun: (row && row.gereken_gun) || 7,
  };
};
// Okul + il + ilçe + branş (zümre kimliği).
export const toplulukProfilKaydet = ({ okulKodu, okulAdi, il, ilce, brans }) =>
  rpc('topluluk_profil_kaydet', { p_okul_kodu: okulKodu || null, p_okul_adi: okulAdi || null, p_il: il || null, p_ilce: ilce || null, p_brans: brans || null });
export const toplulukFotoKaydet = (foto) => rpc('topluluk_foto_kaydet', { p_foto: foto || null });
export const toplulukMesajAyari = (kapali) => rpc('topluluk_mesaj_ayari', { p_kapali: !!kapali });
export const toplulukKurallariKabul = () => rpc('topluluk_kurallari_kabul');
// Aktif et (kuralların kabulü de sayılır) / topluluktan çık (profil, mesajlar, sohbetler gizlenir, silinmez).
export const toplulukAktifEt = (aktif) => rpc('topluluk_aktif_et', { p_aktif: !!aktif });
export const aktifDegilMi = (e) => /aktif-degil/.test(String((e && e.message) || e || ''));
// Grup (pano) mesajları WhatsApp gibi: yanıt, düzenle, benden / herkesten sil (migration 20261213000000).
// Sunucuda yeni işlevler yoksa (PGRST202) eski akışa düşülür; o zaman bu üç seçenek görünmez (panoIslevVar = false).
const fonksiyonYok = (e) => /PGRST202|Could not find the function/.test(String((e && (e.code || '') + ' ' + (e.message || '')) || ''));
export let panoIslevVar = true;
export const toplulukAkis = async (kanal, once = null, limit = 50) => {
  if (panoIslevVar) {
    try {
      return (await rpc('topluluk_akis2', { p_kanal: kanal, p_once: once, p_limit: limit })) || [];
    } catch (e) {
      if (!fonksiyonYok(e)) throw e;
      panoIslevVar = false;
    }
  }
  return (await rpc('topluluk_akis', { p_kanal: kanal, p_once: once, p_limit: limit })) || [];
};
export const toplulukYaz = (kanal, metin, yanit = null) =>
  panoIslevVar ? rpc('topluluk_yaz2', { p_kanal: kanal, p_metin: metin, p_yanit: yanit || null }) : rpc('topluluk_yaz', { p_kanal: kanal, p_metin: metin });
// Herkesten sil: yeni sunucuda yerinde "Bu mesaj silindi" kalır; eskide mesaj kalkar.
export const toplulukSil = (id, herkesten = true) =>
  panoIslevVar ? rpc('topluluk_pano_sil', { p_id: id, p_herkesten: !!herkesten }) : rpc('topluluk_sil', { p_id: id });
export const toplulukDuzenle = (id, metin) => rpc('topluluk_pano_duzenle', { p_id: id, p_metin: metin });
export const toplulukUyeler = async (kanal) => (await rpc('topluluk_uyeler', { p_kanal: kanal })) || [];
export const toplulukUye = async (userId) => tek(await rpc('topluluk_uye', { p_user: userId })) || null;
export const toplulukBildir = (mesajId, neden) => rpc('topluluk_bildir', { p_mesaj: mesajId, p_neden: neden || null });
export const toplulukProfilBildir = (userId, neden) => rpc('topluluk_profil_bildir', { p_user: userId, p_neden: neden || null });
export const toplulukEngelle = (userId) => rpc('topluluk_engelle', { p_user: userId });
export const toplulukEngelKaldir = (userId) => rpc('topluluk_engel_kaldir', { p_user: userId });
export const toplulukEngellediklerim = async () => (await rpc('topluluk_engellediklerim')) || [];

// Sohbet (birebir, yalnız yazı).
export const sohbetGonder = (alici, metin, yanit = null) => rpc('topluluk_dm_gonder', { p_alici: alici, p_metin: metin, p_yanit: yanit || null });
// WhatsApp gibi: herkesten / benden sil, ilk 15 dk düzenle.
export const sohbetSil = (id, herkesten) => rpc('topluluk_dm_sil', { p_id: id, p_herkesten: !!herkesten });
export const sohbetDuzenle = (id, metin) => rpc('topluluk_dm_duzenle', { p_id: id, p_metin: metin });
export const sohbetlerim = async () => (await rpc('topluluk_dm_sohbetler')) || [];
export const sohbetMesajlari = async (diger) => (await rpc('topluluk_dm_mesajlar', { p_diger: diger })) || [];
export const sohbetOkunmamis = async () => (await rpc('topluluk_dm_okunmamis')) || 0;
export const sohbetBildir = (id, neden) => rpc('topluluk_dm_bildir', { p_id: id, p_neden: neden || null });

// Fotoğraf adresleri: kova özel, adres imzalı (1 saat). Oturum boyunca bellekte tutulur.
const adresler = new Map(); // yol → { url, bitis }
export async function fotoAdresleri(yollar) {
  const simdi = Date.now();
  const eksik = [...new Set(yollar.filter(Boolean))].filter((y) => !(adresler.get(y) && adresler.get(y).bitis > simdi + 60000));
  if (eksik.length && supabase) {
    const { data } = await supabase.storage.from(KOVA).createSignedUrls(eksik, 3600);
    (data || []).forEach((d) => {
      if (d && d.signedUrl && d.path) adresler.set(d.path, { url: d.signedUrl, bitis: simdi + 3600 * 1000 });
    });
  }
  const sonuc = {};
  yollar.filter(Boolean).forEach((y) => {
    if (adresler.get(y)) sonuc[y] = adresler.get(y).url;
  });
  return sonuc;
}

// Web: seçilen resmi tuvalde 512 px kareye küçültür (JPEG). Telefonda seçici kırpıp sıkıştırır.
async function webKucult(uri) {
  const img = await new Promise((res, rej) => {
    const i = new window.Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error('Resim açılamadı.'));
    i.src = uri;
  });
  const k = Math.min(img.width, img.height);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  c.getContext('2d').drawImage(img, (img.width - k) / 2, (img.height - k) / 2, k, k, 0, 0, 512, 512);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/jpeg', 0.85));
}

// Galeriden kare fotoğraf seç, kovaya yükle. Döner: yeni yol (iptalde null).
export async function profilFotografiSecYukle(userId) {
  if (!userId) throw new Error('Önce giriş yap.');
  if (Platform.OS !== 'web') {
    const izin = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!izin.granted) throw new Error('Galeri izni verilmedi.');
  }
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.5 });
  if (r.canceled || !r.assets || !r.assets[0]) return null;
  const a = r.assets[0];
  let govde;
  let tur = 'image/jpeg';
  if (Platform.OS === 'web') govde = await webKucult(a.uri);
  else {
    govde = await (await fetch(a.uri)).arrayBuffer();
    tur = a.mimeType && /png|webp|jpeg/.test(a.mimeType) ? a.mimeType : 'image/jpeg';
  }
  const boy = govde.byteLength != null ? govde.byteLength : govde.size;
  if (boy > MAX_FOTO) throw new Error('Fotoğraf çok büyük (en çok 1 MB). Başka bir fotoğraf seç.');
  const yol = `${userId}/${Date.now()}.${tur === 'image/png' ? 'png' : tur === 'image/webp' ? 'webp' : 'jpg'}`;
  const { error } = await supabase.storage.from(KOVA).upload(yol, govde, { contentType: tur, upsert: false });
  if (error) throw new Error(error.message);
  return yol;
}

export async function profilFotografiSil(yol) {
  if (yol && supabase) await supabase.storage.from(KOVA).remove([yol]);
}

// Moderatör: bildirilen içeriğin sebebi ve uygulamayla ilgili geri bildirim bu adrese e-postayla gider
// (öğretmenin kendi e-posta uygulaması açılır; uygulama kendisi e-posta göndermez, sunucuya bir şey gitmez).
export const MODERATOR_EPOSTA = 'moderator.okul@gmail.com';
export async function moderatoreYaz(konu, govde = '') {
  const { Linking } = require('react-native');
  const adres = `mailto:${MODERATOR_EPOSTA}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(govde)}`;
  try {
    await Linking.openURL(adres);
    return true;
  } catch (e) {
    return false;
  }
}
// Bildirimden sonra: şikâyet sebebini (isteğe bağlı) moderatöre yazma metni. kod: bildirilen mesajın / profilin kimliği.
export const bildirimEpostasi = (tur, kod) => ({
  konu: `Topluluk bildirimi: ${tur}`,
  govde: `Bildirim kodu: ${tur} · ${kod}\n(Bu kodu silme; moderatör bildirilen içeriği bununla bulur.)\n\nŞikâyet sebebim:\n`,
});

// ---- Kestirme öğretmen doğrulaması ----
// Uygulama topluluk DIŞINDA bir ekran açıldığında günde bir kez sunucuya "bugün kullandı" der (yalnız tarih; ne yaptığı gitmez).
// Yalnız topluluğu aktif etmiş ve henüz doğrulanmamış öğretmende (bayrak ToplulukScreen'de yazılır); doğrulanınca bayrak silinir.
const BAYRAK = '@ingapp/topluluk/dogrulama-sayaci';
const bugun = () => {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};
export async function sayacBayragi(acik) {
  try {
    if (acik) await AsyncStorage.setItem(BAYRAK, '1');
    else await AsyncStorage.removeItem(BAYRAK);
  } catch (e) {}
}
// İsimsiz üye (2026-12-13, kullanıcı kararı): topluluğa hiç girmemiş öğretmen il zümresinde ve "Tüm branşlar"da
// "Diyarbakır · TVT öğretmeni" diye durur. Uygulama açılınca / ekran değişince günde bir kez (il, branş değişince hemen)
// evrak "Okul bilgileri"ndeki İL + öndeki ders sunucuya gider (topluluk_isimsiz_bildir). Başka bilgi gitmez.
// Topluluğa katılmış ya da gizlenmiş öğretmende sunucu kaydı siler. (Eski 7 gün sayacının yerine; o sunucuda kapalı.)
const ISIMSIZ_SON = '@ingapp/topluluk/isimsiz-son';
const EVRAK_BILGI = '@ingapp/teacher/v1/evrak-bilgi';
let bildiriliyor = false;
export async function kullanimiBildir(brans) {
  if (bildiriliyor || !brans) return;
  bildiriliyor = true;
  try {
    const { data } = await supabase.auth.getSession();
    if (!data || !data.session) return;
    let il = '';
    try {
      il = (JSON.parse((await AsyncStorage.getItem(EVRAK_BILGI)) || '{}') || {}).il || '';
    } catch (e) {}
    il = String(il).trim();
    if (!il) return;
    const imza = `${il}|${brans}|${bugun()}`;
    if ((await AsyncStorage.getItem(ISIMSIZ_SON)) === imza) return;
    await rpc('topluluk_isimsiz_bildir', { p_il: il, p_brans: brans });
    await AsyncStorage.setItem(ISIMSIZ_SON, imza);
  } catch (e) {
    // sunucuda yoksa ya da çevrimdışıysa sessiz; sonra yeniden dener
  } finally {
    bildiriliyor = false;
  }
}
// İsimsiz üyeler: [{ il, brans, sayi }] — yalnız 'il' ve 'turkiye' kanalında; sunucuda yoksa boş.
export const isimsizler = async (kanal) => {
  if (kanal !== 'il' && kanal !== 'turkiye') return [];
  try {
    return (await rpc('topluluk_isimsizler', { p_kanal: kanal })) || [];
  } catch (e) {
    return [];
  }
};
