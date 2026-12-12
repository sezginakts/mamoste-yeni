// Ana sayfadaki haftalık ders programının görünümü (tema) ve yönü. Seçim Ders Programı ekranında yapılır, cihazda
// saklanır, bütün ekranlarda anında değişir (modül içi dinleyiciler). Programın kendisi (dersler, saatler) değişmez.
import { useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Sıra = seçicide görünen sıra. Varsayılan "satir" (kullanıcı seçimi 2026-11-15).
export const PROGRAM_TEMALARI = [
  { id: 'satir', ad: 'Satır çizgili', aciklama: 'Saat satırları sırayla gri, sınıflar küçük kutu' },
  { id: 'klasik', ad: 'Klasik', aciklama: 'Açık renkli kutular, ders kısaltmasıyla' },
];
// "dolu", "nokta", "tebesir", "pembe" temaları kaldırıldı (2026-11-15); onları seçmiş cihaz varsayılana (satir) döner.
export const VARSAYILAN_TEMA = 'satir';

// Yön (2026-12-11, kullanıcı isteği): "gunler" = günler üstte, saatler solda (varsayılan, eskisi gibi);
// "saatler" = saatler üstte, günler solda.
export const PROGRAM_YONLERI = [
  { id: 'gunler', ad: 'Günler üstte' },
  { id: 'saatler', ad: 'Saatler üstte' },
];

// Cihazda saklanan, dinleyicili tek değer.
function secimDeposu(anahtar, liste, varsayilan) {
  const gecerli = (t) => (liste.some((x) => x.id === t) ? t : varsayilan);
  let simdiki = varsayilan;
  let yuklendi = false;
  const dinleyiciler = new Set();
  const yayinla = () => dinleyiciler.forEach((f) => f(simdiki));
  const sec = (t) => {
    simdiki = gecerli(t);
    AsyncStorage.setItem(anahtar, simdiki).catch(() => {});
    yayinla();
  };
  const kullan = () => {
    const [deger, setDeger] = useState(simdiki);
    useEffect(() => {
      dinleyiciler.add(setDeger);
      if (!yuklendi) {
        yuklendi = true;
        AsyncStorage.getItem(anahtar)
          .then((v) => {
            if (v) {
              simdiki = gecerli(v);
              yayinla();
            }
          })
          .catch(() => {});
      } else setDeger(simdiki);
      return () => dinleyiciler.delete(setDeger);
    }, []);
    return deger;
  };
  return { sec, kullan };
}

const temaDepo = secimDeposu('@ingapp/teacher/shared/program-temasi', PROGRAM_TEMALARI, VARSAYILAN_TEMA);
export const programTemasiSec = temaDepo.sec;
export const useProgramTemasi = temaDepo.kullan;

const yonDepo = secimDeposu('@ingapp/teacher/shared/program-yonu', PROGRAM_YONLERI, 'gunler');
export const programYonuSec = yonDepo.sec;
export const useProgramYonu = yonDepo.kullan;
