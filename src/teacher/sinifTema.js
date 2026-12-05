import { useMemo } from 'react';
import { useTheme } from '../context/ThemeContext';
import { ANA_TEMA_PALET } from './anaSayfaTemasi';

// Sınıf ekranının nostaljik teması (kullanıcı isteği, 2026-11-23): sarı formika sıralar, yeşil demir ayak, beyaz
// zemin (önce açık yeşildi, 2026-11-27 beyaz — kullanıcı isteği), ahşap çerçeveli yeşil yazı tahtası. Kroki (OturmaPlani) ve sınıf ekranının başlık/sekmeleri
// aynı renkleri kullanır.
export const AHSAP = { tabla: '#FFD43B', kenar: '#E5B000', demir: '#2F6B57', oturak: '#FFF6CC', oturakKenar: '#E5B000', bos: 'rgba(255,255,255,0.35)', yazi: '#2B2A1F', soluk: '#B98F00' };
export const SINIF = { zemin: '#FFFFFF', duvar: '#2F6B57', tahta: '#2E5A4B', tahtaCerceve: '#C99A2E', tebesir: '#F4F1E6', yazi: '#111111', soluk: '#2E2E2E' }; // yazılar siyah (kullanıcı isteği)

// Karanlık temada sınıf ekranı da karanlık (2026-11-27, kullanıcı isteği — beyaz zemin karanlıkta sırıtıyordu):
// zemin ve yazılar temadan, duvar (kroki çerçevesi) bir ton açık yeşil; sıralar, öğretmen masası ve tahta aynı kalır.
// Zemini bütün uygulamaya yayılan öğretmen temasında (palet `hepsine`, Ekose — 2026-12-04 kullanıcı isteği) sınıf ekranı
// da o temada: zemin saydam (arkada tema dokusu), yazılar ve duvar temadan, kroki odası kart renginde; sıralar, öğretmen
// masası ve tahta paletin `sinifEsya`sından (yoksa aynı). `oda` = krokinin iç zemini (verilmezse zemin); `ahsap` = sıra
// renkleri (verilmezse AHSAP); `sekme` = seçili sekme çizgisi; `dama` = dama şeridi çizilecek tema kimliği.
export function useSinif() {
  const { mode, colors } = useTheme();
  return useMemo(() => {
    const AT = colors.anaTema && ANA_TEMA_PALET[colors.anaTema];
    if (AT && AT.hepsine) {
      const E = AT.sinifEsya || {};
      return { ...SINIF, zemin: colors.bg, oda: colors.card, duvar: colors.accentDeep, yazi: colors.text, soluk: colors.textMuted, sekme: colors.dugme || colors.second, ahsap: E.ahsap, tahta: E.tahta || SINIF.tahta, tahtaCerceve: E.tahtaCerceve || SINIF.tahtaCerceve, dama: E.dama ? colors.anaTema : null };
    }
    return mode === 'dark' ? { ...SINIF, zemin: colors.bg, duvar: '#5E9C84', yazi: colors.text, soluk: colors.textMuted } : SINIF;
  }, [mode, colors]);
}
