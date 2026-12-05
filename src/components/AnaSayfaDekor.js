// Ana sayfa temasının (teacher/anaSayfaTemasi.js) üst bant resmi: kodla çizilmiş SVG, telif yok.
// Bandın SAĞ yarısı ve altı (sol üstte logo, sol altta tarih okunsun). Yüz / göz ÇİZİLMEZ (kullanıcı Kübist'teki
// gözü kaldırttı). Desen kimlikleri temaya özel ön ekli (web'de SVG kimlikleri sayfa geneli).
//   kubist    — bordo blok, oluklu kiremit şerit, turuncu dudak
//   karakalem — adaçayı düzlem, üst üste kalem konturları, çapraz tarama, hardal leke
import React, { useState, useId } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import Svg, { Defs, Pattern, Rect, Circle, Path, Line, G, LinearGradient, Stop } from 'react-native-svg';
import { ANA_TEMA_PALET } from '../teacher/anaSayfaTemasi';

function Kubist() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        {/* Alçı / kâğıt dokusu: seyrek ince noktalar */}
        <Pattern id="kDoku" width="7" height="7" patternUnits="userSpaceOnUse">
          <Circle cx="1.5" cy="2" r="0.7" fill="#FFFFFF" opacity="0.10" />
          <Circle cx="5" cy="5.5" r="0.6" fill="#000000" opacity="0.10" />
        </Pattern>
        <Pattern id="kOluk" width="5" height="10" patternUnits="userSpaceOnUse">
          <Line x1="1" y1="0" x2="1" y2="10" stroke="#8E3A22" strokeWidth="1.6" opacity="0.55" />
        </Pattern>
      </Defs>
      <Rect x="0" y="0" width="400" height="150" fill="url(#kDoku)" />
      {/* Bordo blok + oluklu kiremit şerit (sağ üst) */}
      <Rect x="300" y="18" width="110" height="140" fill="#8A3530" />
      <Rect x="312" y="-6" width="70" height="58" fill="#C9653A" />
      <Rect x="312" y="-6" width="70" height="58" fill="url(#kOluk)" />
      {/* Turuncu dudak (alt sağ, yarısı bandın dışında) */}
      <Path d="M318 150 Q346 128 378 146 Q348 162 318 150 Z" fill="#E0843A" />
    </Svg>
  );
}

// Karakalem: mürekkep karikatür çizimi — üst üste kalem konturları (kırışık gibi dalgalı çizgiler), çapraz tarama,
// hardal sarısı leke, karalama. Yüz / göz YOK.
function Karakalem() {
  // Dalgalı kontur: aynı eğri birkaç kez hafif kaydırılarak (kalemle tekrar tekrar geçilmiş gibi).
  const kontur = (d, n, dx, dy) =>
    Array.from({ length: n }, (_, i) => (
      <Path key={d + i} d={d} transform={`translate(${i * dx} ${i * dy})`} stroke="#1E2321" strokeWidth={i === 0 ? 1.6 : 0.8} fill="none" opacity={i === 0 ? 0.85 : 0.5} strokeLinecap="round" />
    ));
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        <Pattern id="mTarama" width="6" height="6" patternUnits="userSpaceOnUse">
          <Line x1="0" y1="6" x2="6" y2="0" stroke="#1E2321" strokeWidth="0.8" opacity="0.55" />
          <Line x1="0" y1="0" x2="6" y2="6" stroke="#1E2321" strokeWidth="0.6" opacity="0.35" />
        </Pattern>
        <Pattern id="mKagit" width="9" height="9" patternUnits="userSpaceOnUse">
          <Line x1="0" y1="9" x2="9" y2="0" stroke="#FFFFFF" strokeWidth="0.5" opacity="0.12" />
        </Pattern>
      </Defs>
      <Rect x="0" y="0" width="400" height="150" fill="url(#mKagit)" />
      {/* Açık adaçayı düzlem + taralı gölge kenarı */}
      <Path d="M252 -4 C262 40 248 92 262 156 L404 156 L404 -4 Z" fill="#C9D9D2" />
      <Path d="M252 -4 C262 40 248 92 262 156 L282 156 C270 96 282 44 272 -4 Z" fill="url(#mTarama)" />
      {kontur('M252 -4 C262 40 248 92 262 156', 3, 3, 1)}
      {/* Sağ üst (profil / ayarlar düğmesi ve ders adı) BOŞ kalır: çizimler bandın altında ve ortada. */}
      {/* Ders adının altındaki iki kalem çizgisi bantta DEĞİL, ders adının hemen altında çizilir (TeacherHomeScreen →
          palet `dersAdiCizgi`): bant ekran genişliğine göre kırpıldığı için buradaki çizgiler bazı ekranlarda yazıya yapışıyordu. */}
      {/* Hardal leke (fırça) + konturu — koyu yüzeyde, tarihin sağında */}
      <Path d="M196 116 C206 100 234 102 248 114 C238 132 210 134 196 116 Z" fill="#E3BE2E" />
      {kontur('M196 116 C206 100 234 102 248 114 C238 132 210 134 196 116 Z', 2, 1.5, -1)}
      {/* Taralı karalama: lekenin üstünde dağınık kısa vuruşlar */}
      <G opacity="0.6">
        {Array.from({ length: 8 }, (_, i) => (
          <Line key={i} x1={200 + i * 5} y1={94 + (i % 3)} x2={207 + i * 5} y2={86 + (i % 2) * 3} stroke="#1E2321" strokeWidth="1.1" strokeLinecap="round" />
        ))}
      </G>
    </Svg>
  );
}

// Tohumlu sayı üreteci (her açılışta aynı çizim).
const uretec = (tohum) => {
  let t = tohum * 9301 + 49297;
  return () => ((t = (t * 9301 + 49297) % 233280) / 233280);
};
// Kapalı yumuşak eğri (düzensiz kenarlı leke gövdesi).
const yumusakYol = (noktalar) =>
  noktalar
    .map(([px, py], i) => {
      const [nx, ny] = noktalar[(i + 1) % noktalar.length];
      return `${i === 0 ? `M${((px + nx) / 2).toFixed(1)} ${((py + ny) / 2).toFixed(1)}` : ''} Q${px.toFixed(1)} ${py.toFixed(1)} ${((px + nx) / 2).toFixed(1)} ${((py + ny) / 2).toFixed(1)}`;
    })
    .join(' ') + ' Z';

// Boya LEKESİ (Kolaj; resimdeki yanaktaki pembe gibi): sıçrama YOK — düzensiz kenarlı, yarı saydam, üst üste iki kat
// sürülmüş boya + bir yanda kuru fırça izi. aci: fırçanın yönü (derece).
export function Leke({ x, y, r, renk, tohum = 1, aci = -20 }) {
  const rnd = uretec(tohum);
  const govde = (k, n) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const d = r * k * (0.62 + rnd() * 0.5) * (Math.abs(Math.cos(a)) * 0.35 + 0.8);
      return [x + Math.cos(a) * d * 1.25, y + Math.sin(a) * d * 0.85];
    });
  const ar = (aci * Math.PI) / 180;
  const iz = Array.from({ length: 6 }, (_, i) => {
    const o = (i - 2.5) * r * 0.22;
    const sx = x + Math.cos(ar) * r * 0.6 - Math.sin(ar) * o;
    const sy = y + Math.sin(ar) * r * 0.6 + Math.cos(ar) * o;
    const l = r * (0.7 + rnd() * 0.9);
    return [sx, sy, sx + Math.cos(ar) * l, sy + Math.sin(ar) * l, 0.6 + rnd() * 1.4];
  });
  return (
    <G transform={`rotate(${aci} ${x} ${y})`}>
      <Path d={yumusakYol(govde(1, 12))} fill={renk} opacity={0.5} />
      <Path d={yumusakYol(govde(0.7, 10))} fill={renk} opacity={0.45} />
      <G transform={`rotate(${-aci} ${x} ${y})`}>
        {iz.map(([a1, b1, a2, b2, w], i) => (
          <Line key={i} x1={a1} y1={b1} x2={a2} y2={b2} stroke={renk} strokeWidth={w} strokeLinecap="round" opacity={0.35} />
        ))}
      </G>
    </G>
  );
}

// KARAKALEM karalaması (Kolaj; resimdeki saç / bina gölgesi gibi): titrek, üst üste çapraz tarama vuruşları + gevşek
// bir kalem döngüsü. Kömür siyahı, yarı saydam.
export function Karalama({ x, y, w = 40, h = 24, tohum = 1, renk = '#1A1A1A', dongu = true, yogun = 2 }) {
  // yogun: 1 = seyrek; 2 (varsayılan, kullanıcı: "karakalem daha yoğun, ağırlıkta olsun") = sık, kalın, koyu
  const rnd = uretec(tohum);
  const nV = 11 * yogun, nC = 6 * yogun, kal = 0.7 + yogun * 0.45, op = Math.min(0.92, 0.45 + yogun * 0.2);
  const vurus = Array.from({ length: nV }, (_, i) => {
    const bx = x + (i / (nV - 1)) * w + (rnd() - 0.5) * 3;
    const by = y + h * (0.1 + rnd() * 0.3);
    return [bx, by, bx - w * (0.18 + rnd() * 0.12), by + h * (0.45 + rnd() * 0.4), (0.6 + rnd() * 0.9) * kal];
  });
  const capraz = Array.from({ length: nC }, (_, i) => {
    const bx = x + w * 0.05 + (i / (nC - 1)) * w * 0.75;
    const by = y + h * 0.3;
    return [bx, by + (rnd() - 0.5) * h * 0.3, bx + w * 0.22, by + h * 0.55, (0.5 + rnd() * 0.6) * kal];
  });
  let dongu_ = '';
  if (dongu) {
    let px = x + w * 0.1, py = y + h * 0.85;
    dongu_ = `M${px.toFixed(1)} ${py.toFixed(1)}`;
    for (let i = 0; i < 5 + yogun * 2; i++) {
      const cx = px + w * 0.12, cy = py - h * (0.35 + rnd() * 0.25);
      px += (w * (0.14 + rnd() * 0.06)) / (1 + yogun * 0.35);
      py = y + h * (0.75 + rnd() * 0.2);
      dongu_ += ` C${cx.toFixed(1)} ${cy.toFixed(1)} ${(px + w * 0.08).toFixed(1)} ${cy.toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)}`;
    }
  }
  return (
    <G>
      {vurus.map(([a1, b1, a2, b2, k], i) => (
        <Line key={'v' + i} x1={a1} y1={b1} x2={a2} y2={b2} stroke={renk} strokeWidth={k} strokeLinecap="round" opacity={op} />
      ))}
      {capraz.map(([a1, b1, a2, b2, k], i) => (
        <Line key={'c' + i} x1={a1} y1={b1} x2={a2} y2={b2} stroke={renk} strokeWidth={k} strokeLinecap="round" opacity={op * 0.75} />
      ))}
      {dongu ? <Path d={dongu_} stroke={renk} strokeWidth={0.8 + yogun * 0.4} fill="none" strokeLinecap="round" opacity={op} /> : null}
    </G>
  );
}

// Ekose: yıpranmış yeşil sıva duvar (dökülmüş sıva yamaları), demir yangın merdiveni, eğik arlekin dama panosu,
// pipo dumanı kıvrımı. Yüz YOK.
function Ekose() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        {/* Arlekin dama: 45° dönük kareler (baklava) */}
        <Pattern id="ekDama" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <Rect width="14" height="14" fill="#F1E8D4" />
          <Rect width="7" height="7" fill="#1C1C1C" />
          <Rect x="7" y="7" width="7" height="7" fill="#1C1C1C" />
        </Pattern>
        <Pattern id="ekSiva" width="10" height="10" patternUnits="userSpaceOnUse">
          <Circle cx="2" cy="3" r="0.8" fill="#FFFFFF" opacity="0.08" />
          <Circle cx="7" cy="8" r="0.7" fill="#000000" opacity="0.12" />
        </Pattern>
      </Defs>
      <Rect x="0" y="0" width="400" height="150" fill="url(#ekSiva)" />
      {/* Bandın görünen kısmı geniş ekranda yalnız alt ~90 birim: çizimler y 60–150 arasında. */}
      {/* Dökülmüş sıva yamaları (altındaki açık sıva / tuğla) */}
      <Path d="M296 128 C310 120 330 128 326 142 C320 154 302 150 296 140 Z" fill="#6E8C86" opacity="0.7" />
      <Path d="M136 110 C154 100 178 112 170 128 C160 142 134 134 136 110 Z" fill="#B9A58A" opacity="0.55" />
      <Path d="M144 116 L158 116 M148 122 L164 122 M142 128 L156 128" stroke="#7A5A44" strokeWidth="1" opacity="0.5" />
      {/* Demir yangın merdiveni (sağda): korkuluk + dikmeler + basamaklar */}
      <G stroke="#1B2422" strokeWidth="1.6" opacity="0.85">
        <Line x1="346" y1="80" x2="404" y2="80" strokeWidth="2.4" />
        <Line x1="346" y1="92" x2="404" y2="92" />
        {Array.from({ length: 8 }, (_, i) => (
          <Line key={i} x1={348 + i * 8} y1="80" x2={348 + i * 8} y2="112" />
        ))}
        <Line x1="346" y1="112" x2="404" y2="112" strokeWidth="2.4" />
        <Line x1="352" y1="112" x2="392" y2="152" strokeWidth="2.2" />
        <Line x1="364" y1="112" x2="404" y2="152" strokeWidth="2.2" />
        {Array.from({ length: 4 }, (_, i) => (
          <Line key={'b' + i} x1={357 + i * 9} y1={118 + i * 9} x2={369 + i * 9} y2={118 + i * 9} />
        ))}
      </G>
      {/* Eğik dama panosu (şapka bandı / fular gibi), altında hardal ekose şerit */}
      <G transform="translate(-58 6) rotate(-8 300 100)">
        <Rect x="266" y="74" width="68" height="46" fill="url(#ekDama)" />
        <Rect x="266" y="74" width="68" height="46" fill="none" stroke="#1C1C1C" strokeWidth="2" />
        <Rect x="266" y="113" width="68" height="7" fill="#B8862F" />
      </G>
      {/* Pipo dumanı */}
      <Path d="M180 146 C172 136 188 130 180 120 C172 110 186 104 180 94 C174 86 184 80 180 72" stroke="#F1E8D4" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.75" />
      <Path d="M186 148 C180 140 192 134 186 126" stroke="#F1E8D4" strokeWidth="1.4" fill="none" strokeLinecap="round" opacity="0.5" />
    </Svg>
  );
}

// Kolaj bandı — SADE (2026-12-04 kullanıcı: "buraları sade yap, ayarlar görsellerden görünmüyor"): yalnız altta alçak
// gri gökdelen silueti + üstünde hafif karakalem tarama ve solda tek pembe leke. Sağ üst (profil / ayarlar / ders adı)
// BOŞ kalır: geniş ekranda bandın alt ~90 birimi (y 60–150) görünür, düğmeler y 60–112'ye düşer → sağda binalar alçak.
function Kolaj() {
  // [x, genişlik, yükseklik]; sağa doğru alçalır (düğmelerin altı boş kalsın)
  const binalar = [[176, 14, 40], [192, 12, 52], [206, 16, 44], [224, 10, 60], [236, 18, 48], [256, 12, 56], [270, 16, 40], [288, 12, 34], [302, 18, 30], [322, 12, 26], [336, 16, 30], [354, 12, 24], [368, 18, 28], [388, 16, 22]];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      {/* Siluet */}
      {binalar.map(([x, w, h], i) => (
        <Rect key={i} x={x} y={150 - h} width={w} height={h} fill={i % 2 ? '#424242' : '#363636'} />
      ))}
      <Line x1="230" y1="90" x2="230" y2="80" stroke="#363636" strokeWidth="1.6" />
      {/* Binaların üstünde hafif karakalem tarama */}
      <G opacity="0.7">
        <Karalama x={180} y={112} w={70} h={34} tohum={52} renk="#0E0E0E" yogun={2} dongu={false} />
        <Karalama x={260} y={120} w={70} h={28} tohum={51} renk="#0E0E0E" yogun={2} dongu={false} />
      </G>
    </Svg>
  );
}

// Gotik: koyu taş gece; ortada sivri kemerli yanan sarı pencereli cephe, solda ince sivri kuleler, altta sağa doğru
// alçalan çatlaklı oyma taş çıkıntı, gölgelerde mürekkep çapraz taraması. Sağ üst (profil / ayarlar, ders adı) BOŞ.
function Gotik() {
  const kemer = (x, t, w, b) => `M${x} ${b} L${x} ${t} Q${x} ${t - w * 0.55} ${x + w / 2} ${t - w * 0.95} Q${x + w} ${t - w * 0.55} ${x + w} ${t} L${x + w} ${b} Z`;
  const pencereler = [[196, 96, 18], [224, 92, 22], [256, 96, 18]];
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        <Pattern id="gTarama" width="5" height="5" patternUnits="userSpaceOnUse">
          <Line x1="0" y1="5" x2="5" y2="0" stroke="#000000" strokeWidth="0.9" opacity="0.7" />
          <Line x1="0" y1="0" x2="5" y2="5" stroke="#000000" strokeWidth="0.6" opacity="0.45" />
        </Pattern>
        <Pattern id="gTas" width="18" height="10" patternUnits="userSpaceOnUse">
          <Line x1="0" y1="10" x2="18" y2="10" stroke="#000000" strokeWidth="0.8" opacity="0.5" />
          <Line x1="9" y1="0" x2="9" y2="10" stroke="#000000" strokeWidth="0.6" opacity="0.4" />
        </Pattern>
      </Defs>
      {/* İnce sivri kuleler (cephenin sağında, alçak: tarih ve ders adından uzak) */}
      <Path d="M300 150 L300 112 L307 88 L314 112 L314 150 Z" fill="#191C21" />
      <Path d="M318 150 L318 120 L324 102 L330 120 L330 150 Z" fill="#15181C" />
      <Path d="M307 88 L314 112 L314 150 L307 150 Z" fill="url(#gTarama)" />
      {/* Cephe: koyu taş kütle + taş derzleri */}
      <Path d="M186 150 L186 78 L246 62 L298 78 L298 150 Z" fill="#1A1D22" />
      <Path d="M186 150 L186 78 L246 62 L298 78 L298 150 Z" fill="url(#gTas)" />
      <Path d="M186 78 L246 62 L298 78" stroke="#000000" strokeWidth="2" fill="none" />
      {/* Yanan sivri kemerli pencereler + kayıtlar (sarı ışık, siyah demir) */}
      {pencereler.map(([x, t, w], i) => (
        <G key={i}>
          <Path d={kemer(x - 2, t, w + 4, 140)} fill="#0E0F11" />
          <Path d={kemer(x, t, w, 138)} fill="#E8B64A" />
          <Line x1={x + w / 2} y1={t - w * 0.9} x2={x + w / 2} y2={138} stroke="#0E0F11" strokeWidth="1.6" />
          <Line x1={x} y1={t + 12} x2={x + w} y2={t + 12} stroke="#0E0F11" strokeWidth="1.2" />
          <Line x1={x} y1={t + 26} x2={x + w} y2={t + 26} stroke="#0E0F11" strokeWidth="1.2" />
          <Rect x={x + 2} y={t + 1} width={w / 2 - 3} height={10} fill="#F6D58A" opacity="0.5" />
        </G>
      ))}
      {/* Cephenin sağ kenarı gölgede: mürekkep taraması */}
      <Path d="M282 150 L282 82 L298 78 L298 150 Z" fill="url(#gTarama)" />
      {/* Oyma taş çıkıntı: sağa doğru alçalır, çatlaklı, alt kenarı taralı */}
      <Path d="M168 128 L400 140 L400 156 L168 142 Z" fill="#8F8A7C" stroke="#0A0A0B" strokeWidth="2" />
      <Path d="M168 138 L400 150 L400 156 L168 142 Z" fill="url(#gTarama)" />
      <Path d="M214 131 l6 4 l-3 4 M262 134 l4 3 l5 -1 M318 137 l-3 4 l5 3 M366 139 l5 3" stroke="#0A0A0B" strokeWidth="1" fill="none" />
    </Svg>
  );
}

// SULUBOYA (Aydınlık + Mercan): mercan zemin üstünde üst üste binen suluboya yıkamaları — yarı saydam gövde, kenarda
// koyulaşan pigment çizgisi (suluboyanın kuruyunca bıraktığı kenar), içte açık "çiçeklenme", granülasyon noktaları,
// birkaç damla. Bandın sağ altında (sol üstte logo, sol altta tarih, sağ üstte profil düğmesi ve ders adı boş kalır).
function yikamaYolu(x, y, rx, ry, tohum) {
  const rnd = uretec(tohum);
  const n = 14;
  return yumusakYol(
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2;
      const k = 0.78 + rnd() * 0.36;
      return [x + Math.cos(a) * rx * k, y + Math.sin(a) * ry * k];
    })
  );
}
function Yikama({ x, y, rx, ry, renk, kenar, tohum = 1, op = 0.5 }) {
  const d = yikamaYolu(x, y, rx, ry, tohum);
  return (
    <G>
      <Path d={d} fill={renk} opacity={op} />
      <Path d={yikamaYolu(x - rx * 0.12, y - ry * 0.1, rx * 0.55, ry * 0.5, tohum + 7)} fill="#FFFFFF" opacity={0.12} />
      <Path d={d} fill="none" stroke={kenar} strokeWidth={1.6} opacity={0.55} />
    </G>
  );
}
function Suluboya() {
  const rnd = uretec(31);
  const gren = Array.from({ length: 60 }, () => [190 + rnd() * 210, 126 + rnd() * 24, 0.5 + rnd() * 0.9]);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        {/* Soğuk-pres kâğıt greni */}
        <Pattern id="sbGren" width="9" height="9" patternUnits="userSpaceOnUse">
          <Circle cx="2" cy="3" r="0.8" fill="#FFFFFF" opacity="0.13" />
          <Circle cx="6.5" cy="7" r="0.7" fill="#7A2E20" opacity="0.10" />
        </Pattern>
      </Defs>
      <Rect x="0" y="0" width="400" height="150" fill="url(#sbGren)" />
      {/* Üst üste binen yıkamalar */}
      <Yikama x={270} y={156} rx={74} ry={26} renk="#F7C9B9" kenar="#C9553F" tohum={3} op={0.55} />
      <Yikama x={340} y={150} rx={60} ry={30} renk="#C9B8EC" kenar="#7E66B8" tohum={5} op={0.6} />
      <Yikama x={392} y={158} rx={40} ry={26} renk="#A8E3CE" kenar="#4E9C82" tohum={8} op={0.55} />
      <Yikama x={206} y={162} rx={44} ry={18} renk="#3B4C7E" kenar="#1E2B50" tohum={11} op={0.45} />
      {/* Granülasyon: pigment tanecikleri */}
      {gren.map(([gx, gy, r], i) => (
        <Circle key={i} cx={gx} cy={gy} r={r} fill={i % 3 ? '#9E3B2B' : '#26365F'} opacity={0.18} />
      ))}
      {/* Fırçadan düşen damlalar */}
      <Circle cx="300" cy="118" r="3" fill="#C9B8EC" opacity="0.85" />
      <Circle cx="308" cy="122" r="1.5" fill="#C9B8EC" opacity="0.8" />
      <Circle cx="246" cy="126" r="2.2" fill="#F7C9B9" opacity="0.8" />
      <Circle cx="380" cy="120" r="1.8" fill="#A8E3CE" opacity="0.9" />
    </Svg>
  );
}

// EBRU (Aydınlık + Turkuaz): tekne turkuazı üstünde taraklı (gelgit) ebru bantları — dalgalı, birbirine geçen krem,
// lâcivert, aşı kırmızısı, sarı toprak; üstte halkalı battal damlalar ve tarağın bıraktığı ince damarlar.
function dalgaNoktalari(x0, x1, y, gen, boy, faz) {
  const n = [];
  for (let x = x0; x <= x1; x += 4) n.push([x, +(y + Math.sin((x + faz) / boy) * gen + Math.sin((x + faz * 2) / (boy * 0.43)) * gen * 0.35).toFixed(1)]);
  return n;
}
function dalga(x0, x1, y, gen, boy, faz) {
  return 'M' + dalgaNoktalari(x0, x1, y, gen, boy, faz).map(([x, yy]) => x + ' ' + yy).join(' L');
}
function Ebru() {
  const renkler = ['#F4EEDC', '#2F4E8C', '#7CC6BE', '#C8503C', '#F4EEDC', '#E3B04B', '#2A9D94', '#2F4E8C'];
  // Taban çizgisi: solda bandın en altında (tarihin altı), sağa doğru yükselir; ders adının altında kalır.
  const taban = (x) => (x < 190 ? 136 : 136 - ((x - 190) / 210) * 32);
  const cizgi = (i, faz) => {
    const n = [];
    for (let x = -4; x <= 404; x += 4) n.push([x, +(taban(x) + i * 5 + Math.sin((x + faz) / 13) * 3 + Math.sin((x + faz * 2) / 6) * 1).toFixed(1)]);
    return n;
  };
  const bantlar = renkler.map((r, i) => {
    const ust = cizgi(i, i * 11);
    const alt = cizgi(i + 1, (i + 1) * 11).reverse();
    return ['M' + ust.concat(alt).map(([x, yy]) => x + ' ' + yy).join(' L') + ' Z', r];
  });
  const damla = (cx, cy, r, halkalar) =>
    halkalar.map((h, i) => <Circle key={i} cx={cx} cy={cy} r={r * (1 - i / halkalar.length)} fill={h} />);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      {/* Bandın sol kenarına doğru ebru dağılır: yarı saydam ilk bantlar */}
      <G opacity="0.92">
        {bantlar.map(([d, r], i) => (
          <Path key={i} d={d} fill={r} />
        ))}
      </G>
      {/* Tarak damarları */}
      {[1, 3, 5].map((i) => (
        <Path key={i} d={'M' + cizgi(i, i * 17 + 5).map(([x, yy]) => x + ' ' + yy).join(' L')} stroke="#123E40" strokeWidth="0.7" fill="none" opacity="0.4" />
      ))}
      {/* Battal damlalar (halkalı) */}
      <G>{damla(262, 140, 7, ['#C8503C', '#F4EEDC', '#2F4E8C'])}</G>
      <G>{damla(318, 132, 9, ['#2F4E8C', '#F4EEDC', '#C8503C', '#E3B04B'])}</G>
      <G>{damla(372, 128, 6, ['#E3B04B', '#F4EEDC', '#C8503C'])}</G>
      <G>{damla(120, 146, 4, ['#F4EEDC', '#2F4E8C'])}</G>
    </Svg>
  );
}

const CIZIM = { kubist: Kubist, karakalem: Karakalem, ekose: Ekose, kolaj: Kolaj, gotik: Gotik, suluboya: Suluboya, ebru: Ebru };

export default function AnaSayfaDekor({ tema }) {
  const Cizim = CIZIM[tema];
  if (!Cizim) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Cizim />
    </View>
  );
}

// Sayfa zemininde boya lekeleri (palet `lekeler`): ScrollView içeriğinin İLK çocuğu, içerikle birlikte kayar.
// Kartların arkasında kalır; kart aralarında ve kenarlarda görünür. Desen 360×560'lık karo, dikeyde tekrarlanır.
export function Lekeler({ tema }) {
  const L = ANA_TEMA_PALET[tema] && ANA_TEMA_PALET[tema].lekeler;
  if (!L) return null;
  const id = `lk_${tema}`;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="360" height="560" patternUnits="userSpaceOnUse">
            <Leke x={12} y={44} r={22} renk={L[0]} tohum={2} aci={-25} />
            <Leke x={350} y={190} r={18} renk={L[1]} tohum={4} aci={15} />
            <Leke x={18} y={330} r={14} renk={L[3]} tohum={6} aci={-10} />
            <Leke x={344} y={440} r={24} renk={L[0]} tohum={8} aci={30} />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kartın köşesine taşan küçük boya lekesi (palet `lekeler`); kartın İLK çocuğu, dokunmayı engellemez.
export function KartLekesi({ tema, sira = 0 }) {
  const L = ANA_TEMA_PALET[tema] && ANA_TEMA_PALET[tema].lekeler;
  if (!L) return null;
  const sag = sira % 2 === 0;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', width: 56, height: 56, top: -18, ...(sag ? { right: -14 } : { left: -14 }) }}>
      <Svg width="56" height="56" viewBox="0 0 56 56">
        <Leke x={28} y={30} r={13} renk={L[sira % 2 === 0 ? 0 : 1]} tohum={20 + sira} aci={sira % 2 ? 20 : -20} />
      </Svg>
    </View>
  );
}

// SVG desen kimliği her çizimde ayrı: aynı kimlik iki ekranda olunca (web'de alttaki ekran gizli kalır) desen
// gizli ekrandakine bağlanıp çizilmeyebiliyor.
function useDesenKimligi(on) {
  return on + useId().replace(/[^A-Za-z0-9]/g, '');
}

// Sayfa zemininin dokusu (palet `doku`): ana sayfada ScrollView içeriğinin ilk çocuğu (içerikle kayar); öbür ekranlarda
// components/TemaZemini ekranın arkasına sabit çizer (palet `hepsine`).
//   ekose — ceket kumaşı: hardal, kahve ve soluk mavi çizgiler kesişir (tartan).
// sakin — iç sayfalar (TemaZemini): yazı ve saydam düğmeler okunsun diye çok soluk, temanın öbür renkleriyle
// (hardal, sıva yeşili, kiremit) geniş aralıklı ince ekose; ana sayfadaki koyu desen yalnız ana sayfada.
export function ZeminDokusu({ tema, sakin }) {
  const id = useDesenKimligi('dEkose');
  const d = ANA_TEMA_PALET[tema] && ANA_TEMA_PALET[tema].doku;
  if (d === 'kolaj') return <KolajDokusu />;
  if (d === 'gotik') return <GotikDokusu id={id} />;
  if (d === 'suluboya') return <SuluboyaDokusu id={id} />;
  if (d === 'ebru') return <EbruDokusu id={id} />;
  if (d !== 'ekose') return null;
  if (sakin)
    return (
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
        <Svg width="100%" height="100%">
          <Defs>
            <Pattern id={id} width="96" height="96" patternUnits="userSpaceOnUse">
              <Rect x="0" y="10" width="96" height="16" fill="#F7F1E3" opacity="0.22" />
              <Rect x="10" y="0" width="16" height="96" fill="#F7F1E3" opacity="0.22" />
              <Rect x="0" y="52" width="96" height="1.5" fill="#3E5552" opacity="0.2" />
              <Rect x="52" y="0" width="1.5" height="96" fill="#3E5552" opacity="0.2" />
              <Rect x="0" y="70" width="96" height="1" fill="#9E3524" opacity="0.18" />
              <Rect x="70" y="0" width="1" height="96" fill="#9E3524" opacity="0.18" />
            </Pattern>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
        </Svg>
      </View>
    );
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
            <Rect x="0" y="6" width="56" height="10" fill="#7A5A34" opacity="0.16" />
            <Rect x="6" y="0" width="10" height="56" fill="#7A5A34" opacity="0.16" />
            <Rect x="0" y="30" width="56" height="2" fill="#4E6A7A" opacity="0.35" />
            <Rect x="30" y="0" width="2" height="56" fill="#4E6A7A" opacity="0.35" />
            <Rect x="0" y="42" width="56" height="1" fill="#3A2A18" opacity="0.3" />
            <Rect x="42" y="0" width="1" height="56" fill="#3A2A18" opacity="0.3" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kartın üstünde siyah-krem arlekin dama şeridi (palet `kartDama`); kartın İLK çocuğu.
export function KartDama({ tema, yaricap = 6, alt }) {
  const id = useDesenKimligi('kDama');
  const P = ANA_TEMA_PALET[tema];
  if (!P || !P.kartDama) return null;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, height: 10, overflow: 'hidden' }, alt ? { bottom: 0, borderBottomLeftRadius: yaricap, borderBottomRightRadius: yaricap } : { top: 0, borderTopLeftRadius: yaricap, borderTopRightRadius: yaricap }]}>
      <Svg width="100%" height="10">
        <Defs>
          {P.kartDama === 'ebru' ? (
            // Ebru şeridi: taraklı dalgalar (turkuaz, krem, kırmızı, lâcivert)
            <Pattern id={id} width="48" height="10" patternUnits="userSpaceOnUse">
              <Rect width="48" height="10" fill="#2A9D94" />
              <Path d="M0 3 Q6 0 12 3 T24 3 T36 3 T48 3 L48 6 Q42 9 36 6 T24 6 T12 6 T0 6 Z" fill="#F4EEDC" />
              <Path d="M0 6 Q6 3 12 6 T24 6 T36 6 T48 6 L48 8 Q42 10 36 8 T24 8 T12 8 T0 8 Z" fill="#C8503C" />
              <Path d="M0 8 Q6 6 12 8 T24 8 T36 8 T48 8 L48 10 L0 10 Z" fill="#2F4E8C" />
            </Pattern>
          ) : (
          <Pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
            <Rect width="10" height="10" fill="#F1E8D4" />
            <Path d="M0 0 L5 5 L0 10 Z M10 0 L5 5 L10 10 Z" fill="#1C1C1C" />
          </Pattern>
          )}
        </Defs>
        <Rect x="0" y="0" width="100%" height="10" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kolaj zemini: soluk gazete küpürleri (satır blokları) ve yırtık kâğıt yamaları, seyrek.
// Gotik zemin: soluk taş blok derzleri (yarım kaydırmalı) + seyrek mürekkep tarama lekeleri.
// Suluboya zemini: soğuk-pres kâğıt greni + çok soluk, kenarı belirgin yıkama izleri (kâğıda önceden sürülmüş).
function SuluboyaDokusu({ id }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="220" height="260" patternUnits="userSpaceOnUse">
            <Path d={yikamaYolu(40, 60, 46, 26, 41)} fill="#E9907C" opacity="0.07" />
            <Path d={yikamaYolu(40, 60, 46, 26, 41)} fill="none" stroke="#C9553F" strokeWidth="1" opacity="0.08" />
            <Path d={yikamaYolu(170, 190, 40, 30, 43)} fill="#A8E3CE" opacity="0.1" />
            <Path d={yikamaYolu(170, 190, 40, 30, 43)} fill="none" stroke="#4E9C82" strokeWidth="1" opacity="0.08" />
            {[[12, 14], [64, 120], [120, 30], [200, 90], [30, 210], [150, 240], [96, 180], [186, 12]].map(([x, y], i) => (
              <Circle key={i} cx={x} cy={y} r={0.9} fill="#7A2E20" opacity={0.1} />
            ))}
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Ebru zemini: kâğıda geçmiş soluk ebru damarları (dalgalı ince çizgiler) + seyrek halkalı damla izi.
function EbruDokusu({ id }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="200" height="180" patternUnits="userSpaceOnUse">
            <Path d={dalga(0, 200, 30, 6, 16, 0)} stroke="#1E7F7E" strokeWidth="1" fill="none" opacity="0.12" />
            <Path d={dalga(0, 200, 38, 6, 16, 9)} stroke="#2F4E8C" strokeWidth="0.8" fill="none" opacity="0.09" />
            <Path d={dalga(0, 200, 120, 7, 20, 30)} stroke="#C8503C" strokeWidth="0.8" fill="none" opacity="0.09" />
            <Path d={dalga(0, 200, 128, 7, 20, 40)} stroke="#1E7F7E" strokeWidth="1" fill="none" opacity="0.1" />
            <Circle cx="150" cy="78" r="12" fill="none" stroke="#1E7F7E" strokeWidth="1" opacity="0.1" />
            <Circle cx="150" cy="78" r="7" fill="none" stroke="#C8503C" strokeWidth="1" opacity="0.1" />
            <Circle cx="40" cy="160" r="6" fill="none" stroke="#2F4E8C" strokeWidth="1" opacity="0.1" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function GotikDokusu({ id }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="88" height="56" patternUnits="userSpaceOnUse">
            <Rect x="0" y="0" width="88" height="1.2" fill="#000000" opacity="0.35" />
            <Rect x="0" y="28" width="88" height="1.2" fill="#000000" opacity="0.35" />
            <Rect x="0" y="0" width="1.2" height="28" fill="#000000" opacity="0.3" />
            <Rect x="44" y="28" width="1.2" height="28" fill="#000000" opacity="0.3" />
            <Path d="M60 6 L66 0 M63 8 L71 0 M66 10 L76 0 M70 11 L80 1" stroke="#000000" strokeWidth="0.8" opacity="0.35" />
            <Path d="M8 50 L16 42 M12 52 L21 43 M16 54 L25 45" stroke="#000000" strokeWidth="0.8" opacity="0.3" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

function KolajDokusu() {
  const satirlar = (x, y, n, w) =>
    Array.from({ length: n }, (_, i) => <Rect key={`${x}-${y}-${i}`} x={x} y={y + i * 5} width={i % 4 === 3 ? w * 0.6 : w} height="1.4" fill="#4B4741" opacity="0.13" />);
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id="dKolaj" width="300" height="420" patternUnits="userSpaceOnUse">
            <Path d="M4 20 L60 14 L66 30 L62 70 L8 76 L2 50 Z" fill="#FFFFFF" opacity="0.45" />
            {satirlar(10, 24, 9, 46)}
            <Path d="M220 150 L292 144 L296 200 L286 214 L224 210 Z" fill="#D9D2C2" opacity="0.5" />
            {satirlar(228, 156, 10, 58)}
            <Path d="M30 300 L110 296 L104 322 L36 326 Z" fill="#E2457E" opacity="0.1" />
            {satirlar(140, 330, 7, 40)}
            <Path d="M250 360 L298 352 L300 392 L256 398 Z" fill="#2BA9A6" opacity="0.1" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#dKolaj)" />
      </Svg>
    </View>
  );
}

// Kartın üstüne çapraz yapıştırılmış yarı saydam kâğıt bant (palet `kartBant`); kartın İLK çocuğu.
export function KartBant({ tema, sira = 0 }) {
  const P = ANA_TEMA_PALET[tema];
  if (!P || !P.kartBant) return null;
  const sol = sira % 2 === 0;
  return (
    <View
      pointerEvents="none"
      style={{
        position: 'absolute',
        top: -9,
        width: 70,
        height: 20,
        backgroundColor: 'rgba(234,220,176,0.78)',
        transform: [{ rotate: sol ? '-6deg' : '5deg' }],
        ...(sol ? { left: 22 } : { right: 26 }),
      }}
    />
  );
}

// KARAKALEM GÖLGESİ (palet `golgeTuru: 'karakalem'`, Kolaj; 2026-12-04 kullanıcı: "karalamalar pencerenin üstüne
// gelmesin; pencerenin altındaki gölgeden başlayarak en koyudan açığa karakalem tekniğiyle, resimdeki teknikle").
// Pencerenin (kartın) İLK çocuğu: kartın ALTINA ve SAĞINA (ışık sol üstten) taşan gölge — kartın üstüne hiç çizmez.
// Resimdeki teknik: kenarda kömürle sürtülmüş koyu iz + üst üste "\" tarama (kenarda sık, kısa, koyu; dışa doğru
// seyrek, uzun, açık) + kenarda "/" çapraz tarama + birkaç taşkın uzun vuruş. Vuruşlar katman başına TEK Path.
export function KarakalemGolge({ tema, boy = 24, tohum = 1 }) {
  const [o, setO] = useState(null);
  const P = ANA_TEMA_PALET[tema];
  if (!P || P.golgeTuru !== 'karakalem') return null;
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!o || Math.abs(o.w - width) > 1 || Math.abs(o.h - height) > 1) setO({ w: width, h: height });
      }}
      style={{ position: 'absolute', top: 0, left: 0, right: -boy, bottom: -boy }}
    >
      {o && o.w > boy * 2 && o.h > boy * 2 ? <KarakalemCizim w={o.w} h={o.h} boy={boy} tohum={tohum} /> : null}
    </View>
  );
}

function KarakalemCizim({ w, h, boy, tohum }) {
  const rnd = uretec(tohum);
  const cw = w - boy; // kartın genişliği
  const ch = h - boy; // kartın yüksekliği
  const bas = Math.min(14, boy * 0.6); // gölge sol üstten biraz içeride başlar (ışık sol üstten)
  const f = (n) => n.toFixed(1);
  // "\" tarama katmanları: 0 = kenarda sık / kısa / koyu … 3 = dışa doğru seyrek / uzun / açık
  const katman = [0, 1, 2, 3].map((k) => {
    const adim = 1.8 + k * 1.1;
    const enUzun = boy * (0.32 + k * 0.24);
    let d = '';
    for (let x = bas + rnd() * adim; x < cw + 1; x += adim * (0.7 + rnd() * 0.6)) {
      const l = enUzun * (0.5 + rnd() * 0.5);
      const x0 = x + (rnd() - 0.5) * 1.4;
      const y0 = ch + rnd() * 1.1;
      d += `M${f(x0)} ${f(y0)}L${f(x0 + l * (0.4 + rnd() * 0.15))} ${f(y0 + l)}`;
    }
    for (let y = bas + rnd() * adim; y < ch + 1; y += adim * (0.7 + rnd() * 0.6)) {
      const l = enUzun * (0.5 + rnd() * 0.5);
      const x0 = cw + rnd() * 1.1;
      const y0 = y + (rnd() - 0.5) * 1.4;
      d += `M${f(x0)} ${f(y0)}L${f(x0 + l)} ${f(y0 + l * (0.4 + rnd() * 0.15))}`;
    }
    // köşe: kartın sağ alt köşesinden dışa
    for (let i = 0; i < 4 + k * 2; i++) {
      const l = enUzun * (0.5 + rnd() * 0.5);
      const a = rnd() * 0.6 + 0.5;
      d += `M${f(cw + rnd() * 2)} ${f(ch + rnd() * 2)}L${f(cw + l * Math.cos(a))} ${f(ch + l * Math.sin(a))}`;
    }
    return { d, kal: 1.6 - k * 0.3, op: 0.62 - k * 0.12 };
  });
  // "/" çapraz tarama: yalnız kenara yakın en koyu bölgede
  let capraz = '';
  for (let x = bas + 4; x < cw - 2; x += 2.6 + rnd() * 1.6) {
    const l = boy * 0.28 * (0.6 + rnd() * 0.6);
    capraz += `M${f(x)} ${f(ch + l)}L${f(x + l * 0.5)} ${f(ch + 0.6)}`;
  }
  for (let y = bas + 4; y < ch - 2; y += 2.6 + rnd() * 1.6) {
    const l = boy * 0.28 * (0.6 + rnd() * 0.6);
    capraz += `M${f(cw + 0.6)} ${f(y + l * 0.5)}L${f(cw + l)} ${f(y)}`;
  }
  // taşkın uzun vuruşlar (resimdeki enerjik, kenardan kaçan çizgiler)
  let taskin = '';
  const n = Math.max(3, Math.round((cw + ch) / 45));
  for (let i = 0; i < n; i++) {
    const altta = rnd() < cw / (cw + ch);
    const l = boy * (0.9 + rnd() * 0.25);
    if (altta) {
      const x0 = bas + rnd() * (cw - bas);
      taskin += `M${f(x0)} ${f(ch + 1)}L${f(x0 + l * 0.42)} ${f(ch + l)}`;
    } else {
      const y0 = bas + rnd() * (ch - bas);
      taskin += `M${f(cw + 1)} ${f(y0)}L${f(cw + l)} ${f(y0 + l * 0.42)}`;
    }
  }
  const id = `kkG${tohum}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Defs>
        <LinearGradient id={`${id}a`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#141414" stopOpacity="0.34" />
          <Stop offset="0.45" stopColor="#141414" stopOpacity="0.12" />
          <Stop offset="1" stopColor="#141414" stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#141414" stopOpacity="0.34" />
          <Stop offset="0.45" stopColor="#141414" stopOpacity="0.12" />
          <Stop offset="1" stopColor="#141414" stopOpacity="0" />
        </LinearGradient>
      </Defs>
      {/* Kömür sürtmesi: kenarda koyu, dışa doğru kaybolur */}
      <Rect x={bas} y={ch} width={cw - bas + boy * 0.35} height={boy} fill={`url(#${id}a)`} />
      <Rect x={cw} y={bas} width={boy} height={ch - bas} fill={`url(#${id}s)`} />
      {katman.map((k, i) => (
        <Path key={i} d={k.d} stroke="#141414" strokeWidth={k.kal} strokeLinecap="round" opacity={k.op} fill="none" />
      ))}
      <Path d={capraz} stroke="#141414" strokeWidth="0.9" strokeLinecap="round" opacity="0.45" fill="none" />
      <Path d={taskin} stroke="#141414" strokeWidth="0.8" strokeLinecap="round" opacity="0.3" fill="none" />
    </Svg>
  );
}

// ZEMİNE YAPIŞTIRILMIŞ KESİKLER (Kolaj; 2026-12-04 kullanıcı: "resimdeki karalamaları kesip zemine yapıştır"):
// kullanıcının attığı kolaj resminden kâğıdıyla birlikte yırtık kenarlı kesilmiş karakalem parçaları
// (tools/tema/kolaj-karalama.py → assets/tema/kolaj-karalama-N.png). Sayfa zemininde, içerikle kayar, kartların
// ARKASINDA kalır: kart aralarından ve kenarlardan görünür (pencerelerin üstüne gelmez).
const KESIKLER = {
  kolaj: [
    { k: require('../../assets/tema/kolaj-karalama-1.png'), w: 104, h: 214, top: 150, left: -46, r: -7 },
    { k: require('../../assets/tema/kolaj-karalama-3.png'), w: 140, h: 134, top: 470, right: -40, r: 6 },
    { k: require('../../assets/tema/kolaj-karalama-4.png'), w: 52, h: 200, top: 760, left: -18, r: 4 },
    { k: require('../../assets/tema/kolaj-karalama-2.png'), w: 150, h: 79, top: 1020, right: -46, r: -5 },
    { k: require('../../assets/tema/kolaj-karalama-1.png'), w: 96, h: 198, top: 1300, right: -40, r: 8 },
    { k: require('../../assets/tema/kolaj-karalama-3.png'), w: 130, h: 125, top: 1640, left: -50, r: -4 },
    { k: require('../../assets/tema/kolaj-karalama-4.png'), w: 52, h: 200, top: 1960, right: -14, r: -6 },
    { k: require('../../assets/tema/kolaj-karalama-2.png'), w: 140, h: 74, top: 2260, left: -40, r: 5 },
  ],
};
export function ZeminKesikleri({ tema }) {
  const L = KESIKLER[tema];
  if (!L) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {L.map((p, i) => (
        <Image
          key={i}
          source={p.k}
          resizeMode="stretch"
          style={{ position: 'absolute', top: p.top, left: p.left, right: p.right, width: p.w, height: p.h, transform: [{ rotate: `${p.r}deg` }] }}
        />
      ))}
    </View>
  );
}
