// Veli modu (2026-12-07, kullanıcı kararı): hesap / şifre yok. Öğrenci profilinden 10 dakikalık veli kodu
// üretir, veli kendi telefonunda kodu yazar → cihaza veli anahtarı verilir (sunucu: migration 20261207000000_veli).
// Veli ödev ayrıntısı görmez: her dersin genel durumu + öğretmen mesajları; mesaja yalnız BİR kez geri bildirim.
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { rpc as ham, cloudEnabled } from '../lib/supabase';

// Sunucuda veli fonksiyonları yoksa (migration uygulanmamış) anlaşılır hata.
const rpc = async (fn, args) => {
  try {
    return await ham(fn, args);
  } catch (e) {
    if (/could not find the function|schema cache/i.test(e.message)) throw new Error('Veli takibi sunucuda henüz açık değil.');
    throw e;
  }
};

const KEY = '@ingapp/veli/v1';
const FEED_KEY = '@ingapp/veli/feed/v1'; // son çekilen ekran (internet yokken gösterilir)

export const kodTemizle = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const kodGoster = (k) => (k && k.length > 4 ? `${k.slice(0, 4)}-${k.slice(4)}` : k || '');

export async function veliYukle() {
  try {
    const v = JSON.parse((await AsyncStorage.getItem(KEY)) || 'null');
    return v && v.token ? v : null;
  } catch (e) {
    return null;
  }
}

// Kodla bağlan. Bu telefon zaten veliyse aynı anahtara yeni çocuk eklenir.
export async function veliBaglan(kod) {
  if (!cloudEnabled) throw new Error('Sunucu bağlantısı yok.');
  const temiz = kodTemizle(kod);
  if (temiz.length !== 8) throw new Error('Kod 8 karakter olmalı (ör. K7MQ-4XPA).');
  const eski = await veliYukle();
  const rows = await rpc('parent_link', { p_code: temiz, p_parent_token: eski ? eski.token : null });
  const r = Array.isArray(rows) ? rows[0] : rows;
  if (!r || !r.token) throw new Error('Bağlanılamadı.');
  const v = { token: r.token, at: (eski && eski.at) || Date.now() };
  await AsyncStorage.setItem(KEY, JSON.stringify(v));
  veliBildirimKaydet(v.token).catch(() => {});
  return v;
}

export async function veliEkrani(token) {
  const data = await rpc('parent_feed', { p_token: token });
  const ekran = { dersler: (data && data.dersler) || [], mesajlar: (data && data.mesajlar) || [], at: Date.now() };
  AsyncStorage.setItem(FEED_KEY, JSON.stringify(ekran)).catch(() => {});
  return ekran;
}

export async function veliSonEkran() {
  try {
    return JSON.parse((await AsyncStorage.getItem(FEED_KEY)) || 'null');
  } catch (e) {
    return null;
  }
}

export const mesajGoruldu = (token, id) => rpc('parent_seen', { p_token: token, p_message_id: id });
export const geriBildirim = (token, id, metin) => rpc('parent_reply', { p_token: token, p_message_id: id, p_reply: metin });

// Bu telefondaki veli bağlantısını kaldır (sunucuda da silinir; internet yoksa yalnız cihazda).
export async function veliBaglantisiniKaldir() {
  const v = await veliYukle();
  if (v && cloudEnabled) {
    try {
      await rpc('parent_unlink', { p_token: v.token });
    } catch (e) {}
  }
  await AsyncStorage.multiRemove([KEY, FEED_KEY]);
}

// Öğretmen mesaj gönderince velinin telefonuna bildirim (web'de ve izin yoksa sessizce atlanır).
export async function veliBildirimKaydet(token) {
  if (Platform.OS === 'web' || !cloudEnabled || !token) return null;
  let N;
  try {
    N = require('expo-notifications');
  } catch (e) {
    return null;
  }
  const perm = await N.requestPermissionsAsync();
  if (!perm.granted) return null;
  const projectId = Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.eas && Constants.expoConfig.extra.eas.projectId;
  const { data: pushToken } = await N.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
  if (!pushToken) return null;
  await rpc('parent_set_push_token', { p_token: token, p_push_token: pushToken });
  return pushToken;
}

// Öğrenci tarafı: veli kodu üret, bağlı velileri gör / kaldır.
export const veliKoduUret = async (studentToken) => {
  const k = await rpc('student_parent_code', { p_token: studentToken });
  return Array.isArray(k) ? k[0] : k;
};
export const bagliVeliler = async (studentToken) => (await rpc('student_parents', { p_token: studentToken })) || [];
export const veliyiKaldir = (studentToken, parentId) => rpc('student_remove_parent', { p_token: studentToken, p_parent_id: parentId });

// Ders başına kısa, abartısız özet (veli ekranı).
export function dersOzeti(d) {
  const yapilan = (d.zamaninda || 0) + (d.gec || 0);
  const vadesi = yapilan + (d.eksik || 0); // son günü geçmiş ya da yapılmış ödevler
  const oran = vadesi ? Math.round((yapilan / vadesi) * 100) : null;
  const basari = d.soru >= 5 ? Math.round((d.dogru / d.soru) * 100) : null; // az soruda yüzde yanıltır
  let durum = 'iyi';
  if (d.eksik >= 2 || (oran != null && oran < 60)) durum = 'dikkat';
  else if (d.eksik === 1 || d.gec >= 2) durum = 'orta';
  if (!vadesi && !d.bekleyen) durum = 'yok';
  return { yapilan, vadesi, oran, basari, durum };
}
