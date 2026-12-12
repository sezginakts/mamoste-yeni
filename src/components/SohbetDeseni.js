// Sohbet ekranının silik desenli zemini (WhatsApp'taki gibi): okul temalı küçük çizgi resimler (kalem, kitap, cetvel,
// yıldız, elma, ampul, kâğıt uçak, defter, pergel, nota…) döşenir. Renkler temadan (yazı + vurgu rengi, çok soluk),
// böylece her temada uyumlu. Yazı ve baloncuklar üstte kalır; desen dokunmayı almaz.
import React, { useId } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect, Path, Circle, G } from 'react-native-svg';

// 160×160 döşeme; her çizim kendi yerinde, hafif eğik. d: çizgi, a: vurgu renginde mi.
const CIZIMLER = [
  { x: 12, y: 14, r: -20, a: 0, d: 'M0 22 L18 4 L22 8 L4 26 Z M18 4 L21 1 L25 5 L22 8 M0 22 L-1 27 L4 26' }, // kalem
  { x: 70, y: 10, r: 8, a: 1, d: 'M0 4 Q10 0 20 4 L20 22 Q10 18 0 22 Z M20 4 Q30 0 40 4 L40 22 Q30 18 20 22' }, // açık kitap
  { x: 124, y: 16, r: 15, a: 0, d: 'M10 0 L13 7 L20 7 L14 12 L16 20 L10 15 L4 20 L6 12 L0 7 L7 7 Z' }, // yıldız
  { x: 18, y: 64, r: 0, a: 1, d: 'M8 6 Q0 6 1 15 Q3 24 10 23 Q17 24 19 15 Q20 6 12 6 Q10 7 8 6 M10 6 Q10 2 13 0' }, // elma
  { x: 64, y: 58, r: -12, a: 0, d: 'M0 0 L34 0 L34 9 L0 9 Z M6 0 L6 4 M12 0 L12 6 M18 0 L18 4 M24 0 L24 6 M30 0 L30 4' }, // cetvel
  { x: 118, y: 60, r: 10, a: 0, d: 'M8 0 Q0 0 0 9 Q0 14 5 17 L5 21 L11 21 L11 17 Q16 14 16 9 Q16 0 8 0 M5 24 L11 24' }, // ampul
  { x: 8, y: 116, r: -8, a: 0, d: 'M0 10 L28 0 L18 26 L13 15 Z M13 15 L28 0' }, // kâğıt uçak
  { x: 62, y: 110, r: 6, a: 1, d: 'M0 0 L20 0 L20 26 L0 26 Z M4 0 L4 26 M8 7 L16 7 M8 12 L16 12 M8 17 L14 17' }, // defter
  { x: 112, y: 112, r: -6, a: 0, d: 'M10 0 L2 26 M10 0 L18 26 M5 16 L15 16' }, // pergel
  { x: 140, y: 100, r: 0, a: 1, d: 'M0 14 L0 0 L10 -3 L10 11' }, // nota sapı
  { x: 44, y: 40, r: 0, a: 0, d: '' , c: true }, // nokta
];

export default function SohbetDeseni({ renk, vurgu, zemin }) {
  const id = 'sd' + useId().replace(/[^A-Za-z0-9]/g, '');
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: zemin }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="160" height="160" patternUnits="userSpaceOnUse">
            {CIZIMLER.map((c, i) => (
              <G key={i} transform={`translate(${c.x} ${c.y}) rotate(${c.r})`}>
                {c.c ? (
                  <>
                    <Circle cx="0" cy="0" r="2" fill={renk} opacity={0.08} />
                    <Circle cx="60" cy="40" r="1.5" fill={vurgu} opacity={0.1} />
                    <Circle cx="100" cy="-10" r="2" fill={renk} opacity={0.07} />
                  </>
                ) : (
                  <Path
                    d={c.d}
                    stroke={c.a ? vurgu : renk}
                    strokeOpacity={c.a ? 0.13 : 0.09}
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                )}
                {c.d && c.d.startsWith('M0 14 L0 0') ? <Circle cx="-3" cy="14" r="3" fill={vurgu} opacity={0.13} /> : null}
                {c.d && c.d.startsWith('M0 14 L0 0') ? <Circle cx="7" cy="11" r="3" fill={vurgu} opacity={0.13} /> : null}
              </G>
            ))}
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
