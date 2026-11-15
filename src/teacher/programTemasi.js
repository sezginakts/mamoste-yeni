// Ana sayfadaki haftalık ders programının görünümü (tema). Seçim Ders Programı ekranında yapılır, cihazda saklanır,
// bütün ekranlarda anında değişir (modül içi dinleyiciler). Programın kendisi (dersler, saatler) değişmez.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = '@ingapp/teacher/shared/program-temasi';

// Sıra = seçicide görünen sıra. Varsayılan "satir" (kullanıcı seçimi 2026-11-15).
export const PROGRAM_TEMALARI = [
  { id: 'satir', ad: 'Satır çizgili', aciklama: 'Saat satırları sırayla gri, sınıflar küçük kutu' },
  { id: 'klasik', ad: 'Klasik', aciklama: 'Açık renkli kutular, ders kısaltmasıyla' },
];
// "dolu", "nokta", "tebesir", "pembe" temaları kaldırıldı (2026-11-15); onları seçmiş cihaz varsayılana (satir) döner.
export const VARSAYILAN_TEMA = 'satir';
const gecerli = (t) => (PROGRAM_TEMALARI.some((x) => x.id === t) ? t : VARSAYILAN_TEMA);

let simdiki = VARSAYILAN_TEMA;
let yuklendi = false;
const dinleyiciler = new Set();
const yayinla = () => dinleyiciler.forEach((f) => f(simdiki));

export function programTemasiSec(t) {
  simdiki = gecerli(t);
  AsyncStorage.setItem(KEY, simdiki).catch(() => {});
  yayinla();
}

export function useProgramTemasi() {
  const [tema, setTema] = useState(simdiki);
  useEffect(() => {
    dinleyiciler.add(setTema);
    if (!yuklendi) {
      yuklendi = true;
      AsyncStorage.getItem(KEY)
        .then((v) => {
          if (v) {
            simdiki = gecerli(v);
            yayinla();
          }
        })
        .catch(() => {});
    } else setTema(simdiki);
    return () => dinleyiciler.delete(setTema);
  }, []);
  return tema;
}
