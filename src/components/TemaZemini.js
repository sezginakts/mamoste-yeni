import React from 'react';
import { View } from 'react-native';
import { useTheme, ZeminSaydam } from '../context/ThemeContext';
import { ANA_TEMA_PALET } from '../teacher/anaSayfaTemasi';
import { ZeminDokusu } from './AnaSayfaDekor';

// Öğretmen temasının zemin dokusu BÜTÜN ekranlarda (palet `hepsine` — Ekose; 2026-12-04 kullanıcı isteği: "ekose
// temasındaki zemin çizgilerini ve temanın diğer öğelerini tüm uygulamaya yay, sınıf dahil"). App.js her ekranı
// (ana sayfa ve oyun oynatıcı hariç — ana sayfa dokuyu içerikle kaydırarak kendi çizer) Stack `screenLayout` ile sarar:
// arkada temanın zemin rengi + dokusu (sabit, kaymaz), ekran saydam zeminle üstünde (ThemeContext.ZeminSaydam).
// Tema `hepsine` değilse yalnız düz zemin — öğrencide ve öbür temalarda görünüş aynı.
export default function TemaZemini({ children }) {
  const { colors } = useTheme();
  const P = colors.anaTema && ANA_TEMA_PALET[colors.anaTema];
  // Arkası temalı (iç sayfa): `hepsine` tema ve iç sayfa için doku / zemin tanımlı (doku, icDoku, icZemin).
  const acik = !!(P && P.hepsine && (P.doku || P.icDoku || P.icZemin));
  return (
    <View style={{ flex: 1, backgroundColor: acik && P.icZemin ? P.icZemin.bg : colors.bg }}>
      {acik ? <ZeminDokusu tema={colors.anaTema} sakin /> : null}
      <ZeminSaydam acik={acik}>{children}</ZeminSaydam>
    </View>
  );
}
