// Ders zili: ders saatlerine (DeskContext → periods, lessons) göre her hafta tekrarlayan YEREL bildirimler.
// Ses: seçilebilir (ZIL_SESLERI; klasik = assets/sounds/zil.wav). Android'de her sesin kendi kanalı, iOS'ta bildirimin kendi sesi.
// Uygulama açıkken bildirim yerine uygulamanın içinde zil animasyonu görünür (components/BellOverlay).
// iOS aynı anda en fazla 64 bildirim bekletir (zil için MAX_BELLS). Haftalık zil sayısı buna sığıyorsa her hafta tekrarlayan
// bildirim; sığmıyorsa (ör. haftada 30 ders × başlangıç + bitiş = 60) zillerin HEPSİ korunur, önümüzdeki günlerinki tarihleriyle
// kurulur (tatil günleri atlanır) ve uygulama her öne geldiğinde yenilenir (DeskContext → AppState).
// Haftalık tekrar tatil günlerini atlayamaz: önümüzdeki ILERI_GUN içinde tatil varsa o dönem de tarihli kurulur (bellsDated).
// Zil bir uyarıdır, bildirim listesinde birikmez: uygulama açıkken listeye düşmez (notify.foregroundHandling), uygulama her
// açıldığında / öne geldiğinde önceki zil bildirimleri listeden silinir (clearBellNotifications). Uygulama kapalıyken gelen
// zilin kendiliğinden kaybolması telefonun elinde değil (zaman aşımı seçeneği yok); uygulama açılınca temizlenir.
import { Platform } from 'react-native';
import { tatilMi } from '../teacher/evrak/takvim';
import { foregroundHandling } from './notify';

export const MAX_BELLS = 56;
const ILERI_GUN = 14; // tarihli kurulumda en fazla kaç gün ilerisi
export const BELL_SOUND = 'zil.wav';
const CHANNEL = 'zil';
// Zil sesleri (2026-11-27, kullanıcı isteği "birkaç zil sesi"): Ayarlar → Ders Zili → Zil sesi. Yeniler kodla üretilir
// (tools/ses/zil-sesleri.mjs). Telefonda bildirim sesi uygulama paketinde olmalı: app.json expo-notifications "sounds"
// listesine ekli — YENİ DERLEME gerekir (eski derlemede bulunmayan ses yerine telefon varsayılan sesi çalar).
// Android'de ses bildirim KANALINA bağlıdır ve kanal kurulduktan sonra değiştirilemez: her sesin ayrı kanalı var
// (klasik eskisi gibi 'zil'). kaynak: uygulama içinde (web, "Zili dene") çalınan dosya.
export const ZIL_SESLERI = [
  { id: 'klasik', ad: 'Klasik zil', dosya: 'zil.wav', kanal: CHANNEL, kaynak: require('../../assets/sounds/zil.wav') },
  { id: 'dingdong', ad: 'Ding-dong', dosya: 'zil_dingdong.wav', kanal: 'zil-dingdong', kaynak: require('../../assets/sounds/zil_dingdong.wav') },
  { id: 'melodi', ad: 'Melodi', dosya: 'zil_melodi.wav', kanal: 'zil-melodi', kaynak: require('../../assets/sounds/zil_melodi.wav') },
  { id: 'yumusak', ad: 'Yumuşak', dosya: 'zil_yumusak.wav', kanal: 'zil-yumusak', kaynak: require('../../assets/sounds/zil_yumusak.wav') },
];
export const zilSesi = (id) => ZIL_SESLERI.find((z) => z.id === id) || ZIL_SESLERI[0];
// Seçili ses (DeskContext → bell.ses ile kurulur): BellOverlay'in çaldığı ses ve kurulan bildirimlerin sesi.
let seciliSes = 'klasik';
export const setZilSesi = (id) => {
  seciliSes = zilSesi(id).id;
};

const valid = (t) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || '');

// Zil anları: [{ day (1 = Pzt … 5 = Cuma), time 'HH:MM', kind 'start'|'end', period, label }]
// mode: 'mine' = yalnız ders programındaki derslerim · 'all' = her ders saati. end: ders bitişinde de çalsın.
// dayPeriods: iki okul için gün bazlı saat listeleri ([[Pzt], [Sal], …]); verilmezse tek `periods` kullanılır.
export function bellTimes({ periods = [], dayPeriods = null, lessons = {}, mode = 'mine', end = true }) {
  const out = [];
  for (let day = 1; day <= 5; day++) {
    const gunSaatleri = dayPeriods ? dayPeriods[day - 1] || [] : periods;
    gunSaatleri.forEach((p, i) => {
      const period = i + 1;
      const l = lessons[`${day}-${period}`];
      if (mode === 'mine' && !l) return;
      const label = l ? l.label : '';
      if (valid(p.start)) out.push({ day, time: p.start, kind: 'start', period, label });
      if (end && valid(p.end)) out.push({ day, time: p.end, kind: 'end', period, label });
    });
  }
  return out;
}
// Haftalık tekrar sığmıyorsa tarihli (yuvarlanan) kurulum.
export const bellsRolling = (bells) => bells.length > MAX_BELLS;
// Önümüzdeki günlerde ders olmayan bir tatil (ara tatil, yarıyıl, resmî tatil) var mı? Hafta sonu sayılmaz.
export function tatilYaklasiyor(now = new Date()) {
  for (let g = 0; g < ILERI_GUN; g++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + g, 12);
    if (d.getDay() !== 0 && d.getDay() !== 6 && tatilMi(d, true)) return true;
  }
  return false;
}
// Tarihli kurulum gerekiyor mu: zil sayısı sınırı aşıyor ya da yakında tatil var (tatilde çalmasın).
export const bellsDated = (bells, now = new Date()) => bells.length > 0 && (bellsRolling(bells) || tatilYaklasiyor(now));

// Önümüzdeki zil anları (tarihli): şimdiden sonrası, tatil (ara tatil, yarıyıl dahil) ve hafta sonu hariç, en fazla MAX_BELLS.
export function upcomingBells(bells, now = new Date()) {
  const out = [];
  for (let g = 0; g < ILERI_GUN && out.length < MAX_BELLS; g++) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + g, 12);
    const day = ((d.getDay() + 6) % 7) + 1; // Pzt = 1
    if (day > 5 || tatilMi(d, true)) continue;
    bells
      .filter((b) => b.day === day)
      .map((b) => {
        const [h, m] = b.time.split(':').map(Number);
        return { ...b, at: new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0) };
      })
      .filter((b) => b.at > now)
      .sort((a, b) => a.at - b.at)
      .forEach((b) => out.length < MAX_BELLS && out.push(b));
  }
  return out;
}

export const bellText = (b) =>
  b.kind === 'start'
    ? { title: '🔔 Ders başladı', body: `${b.period}. ders${b.label ? ` · ${b.label}` : ''}` }
    : { title: '🔔 Teneffüs', body: `${b.period}. ders bitti${b.label ? ` · ${b.label}` : ''}` };

let N = null;
function mod() {
  if (Platform.OS === 'web') return null;
  if (!N) {
    try {
      N = require('expo-notifications');
      // Uygulama açıkken bildirim nasıl gösterilsin: bu ayar yoksa açık uygulamada zil SESSİZ kalıyordu
      // (ayar yalnız not hatırlatıcısı kurulunca yapılıyordu; ekrandaki zil telefonda ses çalmaz, sesi bildirim çalar).
      N.setNotificationHandler({ handleNotification: foregroundHandling });
    } catch (e) {
      N = null;
    }
  }
  return N;
}

// Bildirim listesindeki önceki zilleri sil (uygulama açılınca / öne gelince). Zil çalıp geçti, listede durmasına gerek yok.
export async function clearBellNotifications() {
  const n = mod();
  if (!n) return;
  try {
    const list = await n.getPresentedNotificationsAsync();
    await Promise.all(
      list.filter((x) => x.request && x.request.content && x.request.content.data && x.request.content.data.type === 'zil').map((x) => n.dismissNotificationAsync(x.request.identifier))
    );
  } catch (e) {}
}

// Eski zilleri sil, yenilerini kur. bells boşsa yalnız siler. Döner: kurulan zil sayısı (izin yoksa null).
export async function scheduleBells(bells) {
  const n = mod();
  if (!n) return null;
  try {
    const all = await n.getAllScheduledNotificationsAsync();
    await Promise.all(all.filter((x) => x.content && x.content.data && x.content.data.type === 'zil').map((x) => n.cancelScheduledNotificationAsync(x.identifier)));
    if (!bells.length) return 0;
    const perm = await n.requestPermissionsAsync();
    if (!perm.granted) return null;
    const ses = zilSesi(seciliSes);
    if (Platform.OS === 'android') {
      await n.setNotificationChannelAsync(ses.kanal, { name: ses.id === 'klasik' ? 'Ders zili' : `Ders zili (${ses.ad})`, importance: n.AndroidImportance.HIGH, sound: ses.dosya, vibrationPattern: [0, 250] });
    }
    if (bellsDated(bells)) {
      const yakin = upcomingBells(bells);
      for (const b of yakin) {
        await n.scheduleNotificationAsync({
          content: { ...bellText(b), sound: ses.dosya, data: { type: 'zil', kind: b.kind, period: b.period } },
          trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: b.at, channelId: ses.kanal },
        });
      }
      return yakin.length;
    }
    for (const b of bells) {
      const [h, m] = b.time.split(':').map(Number);
      await n.scheduleNotificationAsync({
        content: { ...bellText(b), sound: ses.dosya, data: { type: 'zil', kind: b.kind, period: b.period } },
        // expo: weekday 1 = Pazar … 7 = Cumartesi; bizim 1 = Pazartesi.
        trigger: { type: n.SchedulableTriggerInputTypes.WEEKLY, weekday: b.day + 1, hour: h, minute: m, channelId: ses.kanal },
      });
    }
    return bells.length;
  } catch (e) {
    console.warn('zil kurulamadı', e);
    return null;
  }
}

// Uygulamanın içinde zil sesi (web / akıllı tahta tarayıcısı ve "Zili dene").
// id verilirse o ses (Ayarlar'da sesi dinleme), yoksa seçili ses.
const oynaticilar = {};
export function playBell(id) {
  try {
    const ses = zilSesi(id || seciliSes);
    if (!oynaticilar[ses.id]) {
      const { createAudioPlayer } = require('expo-audio');
      oynaticilar[ses.id] = createAudioPlayer(ses.kaynak);
    }
    const player = oynaticilar[ses.id];
    player.seekTo(0);
    player.play();
  } catch (e) {}
}
