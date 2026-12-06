// Öğrenci: "Yarın son gün" yerel bildirimi (2026-12-06, ödev ajandası). Bitmemiş, son günü olan her ödev için son
// günden bir gün önce saat 18:00'de; aynı güne düşen ödevler TEK bildirimde. Ödevler değişince hepsi silinip yeniden
// kurulur (data.type = 'odev-son-gun'). İzin istemez: izin yoksa (ya da web'de) sessizce atlar — izin ödev bildirimi
// (utils/push) için zaten istenir. iOS 64 bildirim sınırı → en çok 20 gün.
import { Platform } from 'react-native';
import { dayKey } from './helpers';
import { gunEkle } from './ajanda';
import { branchOf } from '../data/branches';

const TUR = 'odev-son-gun';
const SAAT = '18:00';

export async function odevHatirlatmalariniKur(homeworks) {
  if (Platform.OS === 'web') return;
  let n;
  try {
    n = require('expo-notifications');
  } catch (e) {
    return;
  }
  try {
    const izin = await n.getPermissionsAsync();
    if (!izin.granted) return;
    const kurulu = await n.getAllScheduledNotificationsAsync();
    await Promise.all(
      kurulu.filter((x) => x.content && x.content.data && x.content.data.type === TUR).map((x) => n.cancelScheduledNotificationAsync(x.identifier).catch(() => {}))
    );
    const gunler = {};
    for (const h of Object.values(homeworks || {})) {
      if (h.result || !h.due) continue;
      const gun = gunEkle(String(h.due).slice(0, 10), -1);
      (gunler[gun] = gunler[gun] || []).push(h);
    }
    const simdi = Date.now();
    const sirali = Object.keys(gunler)
      .filter((g) => g >= dayKey() && new Date(`${g}T${SAAT}:00`).getTime() > simdi)
      .sort()
      .slice(0, 20);
    for (const g of sirali) {
      const l = gunler[g];
      const tek = l.length === 1 ? l[0] : null;
      await n.scheduleNotificationAsync({
        content: {
          title: '⏰ Yarın son gün',
          body: tek ? `${branchOf(tek.branch).name} · ${tek.title}` : `${l.length} ödevinin son günü yarın: ${l.map((h) => h.title).join(', ')}`,
          data: tek ? { type: TUR, homeworkId: tek.id } : { type: TUR },
        },
        trigger: { type: n.SchedulableTriggerInputTypes.DATE, date: new Date(`${g}T${SAAT}:00`) },
      });
    }
  } catch (e) {}
}
