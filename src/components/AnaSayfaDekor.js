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

// Dört kenarı da yırtık kâğıt (kolaj parçası): kenar boyunca içe doğru düzensiz çentik.
function yirtikTam(x, y, w, h, tohum, adim = 5, derin = 2.6) {
  const rnd = uretec(tohum);
  const n = (l) => Math.max(2, Math.round(l / adim));
  const nk = [];
  for (let i = 0; i <= n(w); i++) nk.push([x + (w * i) / n(w), y + rnd() * derin]);
  for (let i = 1; i <= n(h); i++) nk.push([x + w - rnd() * derin, y + (h * i) / n(h)]);
  for (let i = n(w) - 1; i >= 0; i--) nk.push([x + (w * i) / n(w), y + h - rnd() * derin]);
  for (let i = n(h) - 1; i > 0; i--) nk.push([x + rnd() * derin, y + (h * i) / n(h)]);
  return 'M' + nk.map(([a, b]) => `${a.toFixed(1)} ${b.toFixed(1)}`).join(' L') + ' Z';
}
// Küçük raster nokta ızgarası (dergi baskısı) — tek Path, desen içinde de çalışır.
function rasterYol(x, y, sut, sat, ara, r) {
  let d = '';
  for (let j = 0; j < sat; j++)
    for (let i = 0; i < sut; i++) {
      const cx = x + i * ara + (j % 2) * (ara / 2), cy = y + j * ara, rr = typeof r === 'function' ? r(i, j) : r;
      d += `M${(cx - rr).toFixed(2)} ${cy.toFixed(2)}a${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(2 * rr).toFixed(2)} 0a${rr.toFixed(2)} ${rr.toFixed(2)} 0 1 0 ${(-2 * rr).toFixed(2)} 0`;
    }
  return d;
}

// KOLAJ bandı (kullanıcının attığı karışık teknik şehir kolajı; 2026-12-06 Sokak özeniyle yeniden): mürekkep siyahı
// kâğıt üstüne katman katman yapıştırılmış malzeme — dört kenarı yırtık gazete sayfası (başlık şeridi, sütun satırları,
// raster fotoğraf; OKUNUR YAZI YOK), turkuaz ve pembe raster dergi kâğıdı parçaları, köşelerinde kâğıt bant; önde
// makasla kesilmiş kâğıt binalardan şehir silueti (gazete kâğıdı + gri kâğıtlar, pencereler, kesik kenar gölgesi),
// binaların üstünde hafif karakalem tarama (karalama YALNIZ binalarda — kullanıcı kararı). Boya lekesi YOK (2026-12-05).
// Yerleşim (telefonda viewBox y ≈ 54–139 görünür): logo x < 105 y < 102, tarih x < 136 y 112–132, profil x 300–372
// y 60–94, ders adı x ≥ 246 y 94–112 BOŞ → uzun binalar ve gazete x 138–244'te, x ≥ 246'daki binaların tepesi y ≥ 116.
function Kolaj() {
  // [x, genişlik, yükseklik, kâğıt]: g = koyu gri kâğıt, a = açık gri kâğıt, k = gazete kâğıdı
  const binalar = [
    [150, 16, 44, 'g'], [164, 13, 60, 'k'], [178, 17, 50, 'a'], [194, 13, 72, 'k'], [208, 16, 54, 'g'], [222, 12, 64, 'k'], [233, 12, 46, 'a'],
    [247, 14, 34, 'g'], [261, 18, 28, 'k'], [279, 12, 36, 'a'], [291, 18, 24, 'g'], [309, 14, 32, 'k'], [323, 18, 26, 'a'], [341, 12, 34, 'g'], [353, 18, 22, 'k'], [371, 14, 30, 'a'], [385, 18, 26, 'g'],
  ];
  const kagit = { g: '#57534D', a: '#8C877E', k: '#D6D0C3' };
  const satir = (x, y, n, w, ara = 3.4) =>
    Array.from({ length: n }, (_, i) => <Rect key={`${x}-${y}-${i}`} x={x} y={y + i * ara} width={i % 5 === 4 ? w * 0.55 : w} height="0.9" fill="#5E5951" opacity="0.6" />);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        <Pattern id="kjPencereK" width="5" height="7" patternUnits="userSpaceOnUse">
          <Rect x="1.2" y="1.6" width="2.4" height="3" fill="#2A2724" opacity="0.55" />
        </Pattern>
        <Pattern id="kjPencereA" width="5" height="7" patternUnits="userSpaceOnUse">
          <Rect x="1.2" y="1.6" width="2.4" height="3" fill="#EDE8DE" opacity="0.32" />
        </Pattern>
        <Pattern id="kjGazete" width="14" height="3.4" patternUnits="userSpaceOnUse">
          <Rect x="0.5" y="1.2" width="12" height="0.8" fill="#5E5951" opacity="0.45" />
        </Pattern>
      </Defs>
      {/* Yırtık gazete sayfası (arka katman): başlık şeridi, iki sütun satır, raster fotoğraf kutusu */}
      <G transform="rotate(-3 186 110)">
        <Path d={yirtikTam(138, 66, 94, 88, 61)} fill="#0E0E0E" opacity="0.5" transform="translate(2 2)" />
        <Path d={yirtikTam(138, 66, 94, 88, 61)} fill="#DCD6CA" />
        <Rect x="146" y="73" width="70" height="4.2" fill="#3B3833" opacity="0.75" />
        <Rect x="146" y="80" width="44" height="2" fill="#3B3833" opacity="0.45" />
        {satir(146, 86, 9, 34)}
        <Path d={rasterYol(186, 87, 9, 7, 3.4, (i, j) => 0.45 + ((i + j) % 4) * 0.25)} fill="#2E2B27" opacity="0.8" />
        {satir(186, 112, 5, 38)}
      </G>
      {/* Turkuaz raster dergi kâğıdı (gazetenin sağ üstüne binmiş) */}
      <G transform="rotate(8 244 84)">
        <Path d={yirtikTam(226, 70, 36, 24, 67, 4, 2)} fill="#2BA9A6" />
        <Path d={rasterYol(229, 74, 9, 5, 3.6, 0.8)} fill="#1D7774" opacity="0.7" />
      </G>
      {/* Pembe raster dergi şeridi (alta, binaların arkasına) */}
      <G transform="rotate(-6 176 136)">
        <Path d={yirtikTam(140, 126, 76, 18, 71, 4, 2)} fill="#E2457E" />
        <Path d={rasterYol(143, 130, 20, 4, 3.6, 0.85)} fill="#9E1F4F" opacity="0.55" />
      </G>
      {/* Sağ altta taksi sarısı kâğıt şeridi (geniş ekranda görünür; binaların arkasında) */}
      <Path d={yirtikTam(300, 128, 104, 14, 73, 4, 2)} fill="#F2C230" opacity="0.9" transform="rotate(-3 350 135)" />
      {/* Kâğıt bantlar: gazetenin köşelerinde */}
      <Rect x="128" y="64" width="24" height="9" fill="#EADCB0" opacity="0.75" transform="rotate(-32 140 68)" />
      <Rect x="218" y="146" width="22" height="9" fill="#EADCB0" opacity="0.7" transform="rotate(28 229 150)" />
      {/* Makasla kesilmiş kâğıt binalar: kesik kenar gölgesi + pencereler; gazete binaları satırlı */}
      {binalar.map(([x, w, h, t], i) => {
        const y = 152 - h;
        const don = `rotate(${((i * 7) % 5) - 2} ${x + w / 2} 152)`;
        return (
          <G key={i} transform={don}>
            <Rect x={x + 1.6} y={y + 1.6} width={w} height={h} fill="#0A0A0A" opacity="0.55" />
            <Rect x={x} y={y} width={w} height={h} fill={kagit[t]} />
            {t === 'k' ? <Rect x={x} y={y} width={w} height={h} fill="url(#kjGazete)" /> : null}
            <Rect x={x + 1} y={y + 3} width={w - 2} height={h - 3} fill={t === 'g' ? 'url(#kjPencereA)' : 'url(#kjPencereK)'} />
          </G>
        );
      })}
      {/* Anten */}
      <Line x1="200.5" y1="80" x2="200.5" y2="70" stroke="#D6D0C3" strokeWidth="1.2" />
      <Line x1="198" y1="73" x2="203" y2="73" stroke="#D6D0C3" strokeWidth="0.9" />
      {/* Binaların üstünde hafif karakalem tarama */}
      <G opacity="0.6">
        <Karalama x={152} y={106} w={84} h={40} tohum={52} renk="#0E0E0E" yogun={2} dongu={false} />
        <Karalama x={252} y={124} w={80} h={26} tohum={51} renk="#0E0E0E" yogun={2} dongu={false} />
      </G>
    </Svg>
  );
}

// SOKAK (kullanıcının attığı mürekkep çizgi roman sokak köşesi resmi; yazı / tabela / telefonun kendisi ALINMADI):
// petrol duvar (bant zemini) üstünde yıpranmış sıva lekeleri, ahşap direk ve üstüne zımbalanmış yırtık krem afişler,
// somon pembe boyalı metal kutunun üst köşesi (kalın kontur, çizikler, boş yuvarlak etiket), spiral metal kablo,
// lavanta / su yeşili sprey karalamaları (harf değil), gölgelerde mürekkep çapraz taraması.
// Yerleşim: sol üst logo, sol alt tarih (x < 190), sağ üst profil düğmesi + ders adı (x > 300, y < 112) BOŞ.
const MUREKKEP = '#1A1717';
// Yırtık kenarlı kâğıt: dikdörtgenin alt ve sağ kenarı zikzak.
function yirtikKagit(x, y, w, h, tohum) {
  const rnd = uretec(tohum);
  const alt = Array.from({ length: Math.ceil(w / 6) + 1 }, (_, i) => [Math.min(x + w, x + i * 6), y + h - rnd() * 5]);
  const sag = Array.from({ length: Math.ceil(h / 7) }, (_, i) => [x + w - rnd() * 4, y + i * 7]);
  return `M${x} ${y} ` + sag.map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(' ') + ' ' + alt.reverse().map(([px, py]) => `L${px.toFixed(1)} ${py.toFixed(1)}`).join(' ') + ' Z';
}
// Kısa çizik demeti (kâğıt / boya üstünde bıçak izi gibi).
function Cizikler({ x, y, n = 5, boy = 9, aci = -35, renk = MUREKKEP, op = 0.7, tohum = 1 }) {
  const rnd = uretec(tohum);
  const r = (aci * Math.PI) / 180;
  return (
    <G opacity={op}>
      {Array.from({ length: n }, (_, i) => {
        const sx = x + i * 2.6 + rnd() * 1.5, sy = y + rnd() * 3;
        const l = boy * (0.6 + rnd() * 0.6);
        return <Line key={i} x1={sx} y1={sy} x2={sx + Math.cos(r) * l} y2={sy + Math.sin(r) * l} stroke={renk} strokeWidth={0.9} strokeLinecap="round" />;
      })}
    </G>
  );
}
function Sokak() {
  // Spiral metal kablo: üst üste halkalar (aşağı sarkar).
  const halkalar = Array.from({ length: 6 }, (_, i) => 130 + i * 4.2);
  return (
    <Svg width="100%" height="100%" viewBox="0 0 400 150" preserveAspectRatio="xMaxYMax slice">
      <Defs>
        <Pattern id="skTarama" width="5" height="5" patternUnits="userSpaceOnUse">
          <Line x1="0" y1="5" x2="5" y2="0" stroke={MUREKKEP} strokeWidth="0.9" opacity="0.6" />
          <Line x1="0" y1="0" x2="5" y2="5" stroke={MUREKKEP} strokeWidth="0.6" opacity="0.35" />
        </Pattern>
        <Pattern id="skAhsap" width="6" height="40" patternUnits="userSpaceOnUse">
          <Line x1="1.5" y1="0" x2="1.5" y2="40" stroke="#5A4330" strokeWidth="0.9" opacity="0.55" />
          <Line x1="4.2" y1="6" x2="4.2" y2="30" stroke="#5A4330" strokeWidth="0.6" opacity="0.45" />
        </Pattern>
        <Pattern id="skSatir" width="40" height="5" patternUnits="userSpaceOnUse">
          <Rect x="2" y="1.5" width="30" height="1.2" fill={MUREKKEP} opacity="0.22" />
        </Pattern>
        {/* Çizgi roman raster noktaları (Ben-Day): aşağı indikçe büyür — üç kademe */}
        {[0.7, 1.15, 1.6].map((r, i) => (
          <Pattern key={i} id={`skNokta${i}`} width="5" height="5" patternUnits="userSpaceOnUse">
            <Circle cx="1.25" cy="1.25" r={r} fill="#2C4E55" />
            <Circle cx="3.75" cy="3.75" r={r} fill="#2C4E55" />
          </Pattern>
        ))}
      </Defs>
      {/* Duvarda raster gölge: sağ alta doğru koyulaşır (beyaz ders adı koyu nokta üstünde okunur) */}
      <Rect x="196" y="56" width="214" height="26" fill="url(#skNokta0)" opacity="0.55" />
      <Rect x="196" y="82" width="214" height="26" fill="url(#skNokta1)" opacity="0.6" />
      <Rect x="196" y="108" width="214" height="50" fill="url(#skNokta2)" opacity="0.7" />
      {/* Duvarda yıpranmış sıva / boya lekeleri (açık ve koyu petrol), kalın mürekkep konturlu, içinde çatlak */}
      <Path d={yumusakYol([[146, 50], [184, 40], [204, 58], [196, 86], [164, 92], [142, 76]])} fill="#7FA8AE" stroke={MUREKKEP} strokeWidth="1.8" />
      <Path d="M158 56 L166 64 L163 72 L172 80 M166 64 L176 60" stroke={MUREKKEP} strokeWidth="1.1" fill="none" strokeLinecap="round" />
      <Path d={yumusakYol([[240, 120], [262, 112], [272, 128], [262, 158], [240, 158]])} fill="#2E4F56" stroke={MUREKKEP} strokeWidth="1.8" />
      <Path d="M246 128 L254 136 L250 146" stroke="#7FA8AE" strokeWidth="1" fill="none" strokeLinecap="round" />
      <Cizikler x={180} y={62} n={6} boy={10} tohum={3} op={0.55} />
      {/* Lavanta ve su yeşili sprey karalamaları (gevşek döngüler; harf değil) */}
      <Path d="M150 82 C158 66 172 68 168 82 C164 96 180 96 186 78 C190 68 200 72 198 86" stroke={MUREKKEP} strokeWidth="5.4" fill="none" strokeLinecap="round" />
      <Path d="M150 82 C158 66 172 68 168 82 C164 96 180 96 186 78 C190 68 200 72 198 86" stroke="#A796D0" strokeWidth="3.2" fill="none" strokeLinecap="round" />
      {/* sprey damlaları (mürekkep konturlu) */}
      <Path d="M168 88 L168 99 M186 82 L186 92" stroke={MUREKKEP} strokeWidth="3.6" strokeLinecap="round" />
      <Path d="M168 88 L168 99 M186 82 L186 92" stroke="#A796D0" strokeWidth="1.8" strokeLinecap="round" />
      <Path d="M160 44 C166 34 176 36 173 44 C170 52 182 50 186 40" stroke={MUREKKEP} strokeWidth="5" fill="none" strokeLinecap="round" />
      <Path d="M160 44 C166 34 176 36 173 44 C170 52 182 50 186 40" stroke="#78CCC6" strokeWidth="3" fill="none" strokeLinecap="round" />
      {/* Ahşap direk (tarih ile ders adının ARASINDA; telefonda uzun ders adı x ≈ 246'dan başlar): tahta damarı + sol kenarı gölgede taralı + kalın kontur */}
      <Rect x="206" y="-4" width="30" height="160" fill="#8B6B4E" />
      <Rect x="206" y="-4" width="30" height="160" fill="url(#skAhsap)" />
      <Rect x="206" y="-4" width="9" height="160" fill="url(#skTarama)" />
      <Line x1="206" y1="-4" x2="206" y2="156" stroke={MUREKKEP} strokeWidth="2" />
      <Line x1="236" y1="-4" x2="236" y2="156" stroke={MUREKKEP} strokeWidth="2" />
      {/* Direğe zımbalanmış kat kat yırtık afişler (boş; satır izleri) */}
      <G transform="rotate(-4 221 70)">
        <Path d={yirtikKagit(201, 46, 38, 44, 12)} fill="#EFE3C8" stroke={MUREKKEP} strokeWidth="1.3" />
        <Path d={yirtikKagit(205, 54, 30, 28, 12)} fill="url(#skSatir)" />
      </G>
      <G transform="rotate(5 222 116)">
        <Path d={yirtikKagit(204, 98, 34, 38, 17)} fill="#F6EEDC" stroke={MUREKKEP} strokeWidth="1.3" />
        <Path d={yirtikKagit(208, 106, 26, 22, 17)} fill="url(#skSatir)" />
        <Cizikler x={210} y={124} n={5} boy={8} tohum={9} op={0.55} />
      </G>
      {/* Zımba telleri */}
      <Path d="M206 50 l6 -1 M228 48 l6 0 M210 102 l6 1 M230 100 l5 1" stroke="#3A3A3A" strokeWidth="1.4" strokeLinecap="round" />
      {/* Somon pembe boyalı metal kutunun üst köşesi (ders adının ALTINDA; alt kısmı bandın dışında) */}
      <Rect x="274" y="124" width="130" height="50" rx="9" fill="#D98B7A" stroke={MUREKKEP} strokeWidth="2.2" />
      <Rect x="274" y="124" width="130" height="8" rx="4" fill="#E9A796" opacity="0.7" />
      <Rect x="288" y="136" width="26" height="7" rx="1.5" fill="#2A2626" stroke={MUREKKEP} strokeWidth="1.2" />
      <Line x1="291" y1="138.5" x2="311" y2="138.5" stroke="#5E5A57" strokeWidth="0.8" />
      {/* Boş yuvarlak etiket (çıkartma; yazısız) + yırtık küçük kâğıt */}
      <Circle cx="372" cy="140" r="7.5" fill="#EFE3C8" stroke={MUREKKEP} strokeWidth="1.2" />
      <Circle cx="372" cy="140" r="5" fill="none" stroke="#B9665A" strokeWidth="1" />
      <Path d={yirtikKagit(334, 140, 16, 12, 23)} fill="#F6EEDC" stroke={MUREKKEP} strokeWidth="1" transform="rotate(-8 342 146)" />
      {/* Boya üstünde çizikler ve sağ kenarda gölge taraması */}
      <Cizikler x={322} y={132} n={6} boy={9} aci={-40} tohum={5} op={0.65} />
      <Cizikler x={296} y={146} n={4} boy={6} aci={30} tohum={7} op={0.55} />
      <Rect x="388" y="126" width="12" height="30" fill="url(#skTarama)" />
      {/* Spiral metal kablo: kutunun solundan aşağı sarkar */}
      <Path d="M274 132 C268 132 266 128 270 126" stroke={MUREKKEP} strokeWidth="1.4" fill="none" />
      {halkalar.map((y, i) => (
        <Path key={i} d={`M267 ${y} c-7 0 -7 4.2 0 4.2 c7 0 7 4.2 0 4.2`} stroke="#9AA3A6" strokeWidth="2.2" fill="none" />
      ))}
      {halkalar.map((y, i) => (
        <Path key={'k' + i} d={`M267 ${y} c-7 0 -7 4.2 0 4.2`} stroke={MUREKKEP} strokeWidth="0.8" fill="none" opacity="0.8" />
      ))}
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
// EBRU BANDI (Turkuaz, öğretmen): 2026-12-06 kullanıcı: "süsler yazıları, tarihi kapatıyor, karmaşık görünüyor" →
// sadeleşti ve PİKSELLE çizilir (viewBox ölçeklenince geniş ekranda tarihin arkasına çıkıyordu): bandın en altında,
// tarihin altında yalnız ~12 px'lik ince ebru; tarihten sonra sağa doğru yavaşça en çok 32 px yükselir — ders adının
// (bandın altından ≈ 47 px yukarıda biter) altında kalır. 5 renk, sakin taraklı dalga, sağ altta iki küçük battal damla.
function Ebru() {
  const [o, setO] = useState(null);
  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!o || Math.abs(o.w - width) > 1 || Math.abs(o.h - height) > 1) setO({ w: width, h: height });
      }}
    >
      {o && o.w > 100 && o.h > 60 ? <EbruCizim w={o.w} h={o.h} /> : null}
    </View>
  );
}
function EbruCizim({ w, h }) {
  const renkler = ['#F4EEDC', '#2F4E8C', '#7CC6BE', '#E3B04B', '#C8503C'];
  const bas = Math.min(215, w * 0.45); // tarih bitimi ≈ 200 px
  const kalinlik = (x) => {
    if (x <= bas) return 12;
    const t = Math.min(1, (x - bas) / Math.max(1, w - bas));
    return 12 + (1 - Math.cos(t * Math.PI)) / 2 * 20;
  };
  const yol = (k, faz) => {
    const n = [];
    for (let x = -4; x <= w + 4; x += 4) {
      const T = kalinlik(x);
      const dalga = Math.sin((x + faz) / 22) * (0.8 + T / 16) + Math.sin((x + faz * 2) / 9) * 0.5;
      n.push([Math.round(x), +(h - T * (1 - k) + (k > 0 && k < 1 ? dalga : 0)).toFixed(1)]);
    }
    return n;
  };
  const bantlar = renkler.map((r, i) => {
    const ust = yol(i / renkler.length, i * 13);
    const alt = yol((i + 1) / renkler.length, (i + 1) * 13).reverse();
    return ['M' + ust.concat(alt).map(([x, y]) => x + ' ' + y).join(' L') + ' Z', r];
  });
  const damla = (cx, cy, r, halkalar) => halkalar.map((c, i) => <Circle key={i} cx={cx} cy={cy} r={r * (1 - i / halkalar.length)} fill={c} />);
  return (
    <Svg width={w} height={h}>
      {bantlar.map(([d, r], i) => (
        <Path key={i} d={d} fill={r} />
      ))}
      <Path d={'M' + yol(0.4, 30).map(([x, y]) => x + ' ' + y).join(' L')} stroke="#123E40" strokeWidth="0.7" fill="none" opacity="0.35" />
      <Path d={'M' + yol(0, 0).map(([x, y]) => x + ' ' + y).join(' L')} stroke="#123E40" strokeWidth="0.8" fill="none" opacity="0.3" />
      <G>{damla(w - 64, h - 13, 6, ['#C8503C', '#F4EEDC', '#2F4E8C'])}</G>
      <G>{damla(w - 26, h - 17, 7, ['#2F4E8C', '#F4EEDC', '#E3B04B'])}</G>
    </Svg>
  );
}

const CIZIM = { kubist: Kubist, karakalem: Karakalem, ekose: Ekose, kolaj: Kolaj, sokak: Sokak, suluboya: Suluboya, ebru: Ebru };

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
  const P = ANA_TEMA_PALET[tema];
  // İç sayfalarda (sakin) palet `icDoku` varsa o (Kübist, Yeşilimsi: ana sayfa düz, iç sayfa dokulu).
  const d = P && (sakin && P.icDoku ? P.icDoku : P.doku);
  if (d === 'kubist') return <KubistDokusu id={id} />;
  if (d === 'karakalem') return <KarakalemDokusu id={id} />;
  if (d === 'kolaj') return <KolajDokusu id={id} sakin={sakin} />;
  if (d === 'sokak') return <SokakDokusu id={id} />;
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
          ) : P.kartDama === 'sokak' ? (
            // Sokak şeridi: somon boyalı metal levha — üstte parlak çizgi, vida başları, bıçak çizikleri, altta mürekkep kontur
            <Pattern id={id} width="96" height="10" patternUnits="userSpaceOnUse">
              <Rect width="96" height="10" fill="#D98B7A" />
              <Rect width="96" height="2" fill="#EDB3A4" />
              <Circle cx="12" cy="5" r="2.1" fill="#EFE3C8" stroke={MUREKKEP} strokeWidth="1" />
              <Line x1="10.6" y1="6.4" x2="13.4" y2="3.6" stroke={MUREKKEP} strokeWidth="0.8" />
              <Path d="M40 7.5 L46 2.5 M42.5 7.8 L48 3.2 M45 7.6 L49.5 4" stroke={MUREKKEP} strokeWidth="0.8" strokeLinecap="round" opacity="0.7" />
              <Path d="M66 3 l9 0 M70 5.5 l5 0" stroke="#F6D2C8" strokeWidth="0.9" strokeLinecap="round" />
              <Path d="M84 7.8 L88 3.4" stroke={MUREKKEP} strokeWidth="0.8" strokeLinecap="round" opacity="0.6" />
              <Rect y="8" width="96" height="2" fill={MUREKKEP} />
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

// Sokak zemini: duvara yapıştırılıp sökülmüş soluk afiş katmanları (yırtık kenar, satır izi), zımba telleri, çizik
// demetleri ve seyrek petrol / somon boya izi. İçerik okunsun diye hepsi çok soluk.
function SokakDokusu({ id }) {
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="260" height="320" patternUnits="userSpaceOnUse">
            {/* çizgi roman raster noktaları (soluk petrol), yırtık afişlerin arasında */}
            {Array.from({ length: 7 }, (_, r) =>
              Array.from({ length: 8 }, (_, c) => (
                <Circle key={`n${r}-${c}`} cx={150 + c * 6 + (r % 2) * 3} cy={14 + r * 6} r={0.6 + r * 0.22} fill="#4E7A82" opacity="0.2" />
              ))
            )}
            {Array.from({ length: 6 }, (_, r) =>
              Array.from({ length: 7 }, (_, c) => (
                <Circle key={`m${r}-${c}`} cx={20 + c * 6 + (r % 2) * 3} cy={150 + r * 6} r={1.6 - r * 0.2} fill="#C4685A" opacity="0.16" />
              ))
            )}
            <Path d={yirtikKagit(8, 12, 70, 58, 31)} fill="#FBF6EC" opacity="0.6" />
            <Path d={yirtikKagit(8, 12, 70, 58, 31)} fill="none" stroke={MUREKKEP} strokeWidth="1.2" opacity="0.28" />
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Rect key={i} x={16} y={24 + i * 7} width={i % 3 === 2 ? 30 : 48} height={1.2} fill={MUREKKEP} opacity={0.08} />
            ))}
            <Path d="M14 16 l6 0 M64 15 l6 1" stroke="#3A3A3A" strokeWidth="1.2" opacity="0.25" strokeLinecap="round" />
            <Path d={yirtikKagit(170, 150, 76, 64, 37)} fill="#4E7A82" opacity="0.08" />
            <Path d={yirtikKagit(176, 160, 54, 40, 41)} fill="#FBF6EC" opacity="0.5" />
            <Path d={yirtikKagit(176, 160, 54, 40, 41)} fill="none" stroke={MUREKKEP} strokeWidth="1.1" opacity="0.24" />
            <Path d={yirtikKagit(40, 230, 60, 46, 43)} fill="#D98B7A" opacity="0.1" />
            <Cizikler x={120} y={70} n={5} boy={10} tohum={13} op={0.12} />
            <Cizikler x={200} y={40} n={4} boy={8} aci={25} tohum={15} op={0.1} />
            <Cizikler x={130} y={270} n={6} boy={9} tohum={19} op={0.1} />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kübist iç sayfa zemini (palet `icDoku`): alçıya bastırılmış kâğıt kabartma — temanın renginde çok soluk kesik
// kâğıt düzlemleri (çeyrek daire, eğik dörtgen, üçgen, kesik köşeli levha); her düzlemin sol-üst kenarı ışık alır
// (beyaz), sağ-alt kenarı gölgede (kabartma) + seyrek alçı noktaları. Kartların arkasında, kenarlardan görünür.
function KubistDokusu({ id }) {
  const duzlem = (d, renk, op = 0.06) => (
    <G>
      <Path d={d} fill={renk} opacity={op} />
      <Path d={d} fill="none" stroke="#3A2A1E" strokeWidth="1.2" opacity="0.07" transform="translate(1.4 1.8)" />
      <Path d={d} fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.7" />
    </G>
  );
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="280" height="360" patternUnits="userSpaceOnUse">
            {duzlem('M0 40 A62 62 0 0 1 62 102 L0 102 Z', '#2F6B6E')}
            {duzlem('M196 14 L262 4 L276 58 L214 70 Z', '#D9A93A', 0.08)}
            {duzlem('M232 196 L280 168 L280 252 Z', '#E0843A', 0.07)}
            {duzlem('M20 236 L88 236 Q96 236 96 244 L96 300 L44 300 Q20 300 20 276 Z', '#8A3530', 0.05)}
            {duzlem('M120 300 L170 286 L178 330 L128 344 Z', '#2F6B6E', 0.05)}
            {duzlem('M120 120 A30 30 0 0 1 150 150 L120 150 Z', '#D9A93A', 0.07)}
            <Path d={rasterYol(150, 200, 12, 10, 7, 0.6)} fill="#3A2A1E" opacity="0.06" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Yeşilimsi iç sayfa zemini (palet `icDoku`): mürekkep karikatür kâğıdı — üst üste iki kez geçilmiş dalgalı kalem
// konturları, kısa tarama demetleri, gevşek kalem döngüsü, tek hardal tarama izi (leke değil). Hepsi çok soluk.
function KarakalemDokusu({ id }) {
  const M = '#1E2321';
  const tarama = (x, y, n, boy, ara = 3.2) => Array.from({ length: n }, (_, i) => `M${x + i * ara} ${y + boy}L${x + i * ara + boy * 0.5} ${y}`).join('');
  const dalga = 'M10 70 C40 58 70 84 100 70 S160 58 190 72';
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="260" height="340" patternUnits="userSpaceOnUse">
            <Path d={dalga} stroke={M} strokeWidth="1.2" fill="none" opacity="0.12" strokeLinecap="round" />
            <Path d={dalga} stroke={M} strokeWidth="0.7" fill="none" opacity="0.09" strokeLinecap="round" transform="translate(3 2)" />
            <Path d={tarama(196, 20, 9, 14)} stroke={M} strokeWidth="0.9" opacity="0.12" strokeLinecap="round" />
            <Path d={tarama(30, 180, 7, 12)} stroke={M} strokeWidth="0.9" opacity="0.1" strokeLinecap="round" />
            <Path d={tarama(160, 230, 8, 16, 3.6)} stroke="#E3BE2E" strokeWidth="1.6" opacity="0.28" strokeLinecap="round" />
            <Path d="M70 290 C80 274 96 278 92 290 C88 302 104 302 110 288 C114 278 126 282 124 294" stroke={M} strokeWidth="1" fill="none" opacity="0.11" strokeLinecap="round" />
            <Path d="M200 300 C214 292 236 296 248 310" stroke={M} strokeWidth="1.1" fill="none" opacity="0.1" strokeLinecap="round" />
            <Path d="M202 304 C216 297 236 300 246 313" stroke={M} strokeWidth="0.6" fill="none" opacity="0.08" strokeLinecap="round" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kolaj zemini (2026-12-06 yeniden): duvara yapıştırılmış malzeme — dört kenarı yırtık gazete küpürleri (başlık
// şeridi, sütun satırları, raster fotoğraf; okunur yazı yok), gri kâğıt yaması, köşelerinde kâğıt bant, soluk turkuaz /
// sarı kâğıt parçası ve pembe raster baskı noktaları. Boya lekesi ve karalama YOK (karakalem yalnız ana sayfadaki
// kesiklerde ve bantta). sakin: iç sayfalar — yazı okunsun diye her şey yarı yarıya soluk.
function KolajDokusu({ id, sakin }) {
  const k = sakin ? 0.55 : 1;
  const satirlar = (x, y, n, w, ara = 4.2) =>
    Array.from({ length: n }, (_, i) => <Rect key={`${x}-${y}-${i}`} x={x} y={y + i * ara} width={i % 4 === 3 ? w * 0.6 : w} height="1.1" fill="#4B4741" opacity={0.16 * k} />);
  const bant = (x, y, a) => <Rect x={x} y={y} width="26" height="9" fill="#EADCB0" opacity={0.5 * k} transform={`rotate(${a} ${x + 13} ${y + 4.5})`} />;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern id={id} width="300" height="420" patternUnits="userSpaceOnUse">
            {/* Gazete küpürü 1: başlık + iki sütun + raster fotoğraf */}
            <Path d={yirtikTam(6, 16, 84, 78, 81)} fill="#FFFFFF" opacity={0.6 * k} />
            <Path d={yirtikTam(6, 16, 84, 78, 81)} fill="none" stroke="#4B4741" strokeWidth="0.7" opacity={0.22 * k} />
            <Rect x="13" y="24" width="62" height="3.6" fill="#3B3833" opacity={0.26 * k} />
            {satirlar(13, 33, 12, 30)}
            <Path d={rasterYol(49, 34, 8, 6, 3.6, (i, j) => 0.5 + ((i * 3 + j) % 4) * 0.22)} fill="#3B3833" opacity={0.22 * k} />
            {satirlar(49, 58, 6, 32)}
            {bant(0, 10, -30)}
            {bant(70, 86, 24)}
            {/* Gri kâğıt yaması + satırlar */}
            <Path d={yirtikTam(214, 146, 80, 70, 83)} fill="#D9D2C2" opacity={0.55 * k} />
            {satirlar(222, 156, 11, 60)}
            {/* Soluk turkuaz kâğıt parçası (raster) */}
            <Path d={yirtikTam(150, 40, 46, 30, 85, 4, 2)} fill="#2BA9A6" opacity={0.13 * k} />
            <Path d={rasterYol(154, 45, 11, 6, 3.8, 0.8)} fill="#1D7774" opacity={0.12 * k} />
            {/* Pembe raster baskı noktaları (dergi kâğıdından; leke değil) */}
            <Path d={rasterYol(24, 292, 9, 6, 4.4, (i, j) => 1.5 - j * 0.18)} fill="#E2457E" opacity={0.16 * k} />
            {/* Gazete küpürü 2 (küçük, eğik) */}
            <G transform="rotate(5 170 330)">
              <Path d={yirtikTam(128, 300, 82, 56, 87)} fill="#FFFFFF" opacity={0.5 * k} />
              <Rect x="136" y="307" width="50" height="3" fill="#3B3833" opacity={0.22 * k} />
              {satirlar(136, 315, 8, 64)}
            </G>
            {bant(196, 294, 30)}
            {/* Taksi sarısı kâğıt şeridi */}
            <Path d={yirtikTam(236, 372, 60, 14, 89, 4, 2)} fill="#F2C230" opacity={0.16 * k} transform="rotate(-8 266 379)" />
          </Pattern>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Kartın üstüne çapraz yapıştırılmış kâğıt bant (palet `kartBant`, Kolaj); kartın İLK çocuğu. Elle yırtılmış gibi
// tırtıklı uçlar, yarı saydam krem, boyuna ince lif çizgileri. sira: sol / sağ ve açı değişir.
export function KartBant({ tema, sira = 0 }) {
  const P = ANA_TEMA_PALET[tema];
  if (!P || !P.kartBant) return null;
  const sol = sira % 2 === 0;
  const w = 72, h = 20;
  // uçlar tırtıklı: sol uç x 0–3, sağ uç x w-3–w
  const uc = (x0, yon) => Array.from({ length: 6 }, (_, i) => `L${(x0 + yon * (i % 2 ? 3 : 0.4)).toFixed(1)} ${((h * (i + 1)) / 6).toFixed(1)}`).join(' ');
  const d = `M1 0 L${w - 1} 0 ${uc(w - 1, -1)} L1 ${h} ${Array.from({ length: 5 }, (_, i) => `L${i % 2 ? 4 : 1} ${(h - (h * (i + 1)) / 6).toFixed(1)}`).join(' ')} Z`;
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: -9, width: w, height: h, transform: [{ rotate: sol ? '-6deg' : '5deg' }], ...(sol ? { left: 22 } : { right: 26 }) }}
    >
      <Svg width={w} height={h}>
        <Path d={d} fill="#EADCB0" opacity="0.82" />
        <Path d={`M5 5.5 L${w - 6} 5 M6 12 L${w - 5} 12.6 M8 16 L${w - 12} 15.6`} stroke="#FFFFFF" strokeWidth="0.7" opacity="0.35" />
        <Path d={`M3 0.6 L${w - 2} 0.6 M3 ${h - 0.6} L${w - 3} ${h - 0.6}`} stroke="#B9A876" strokeWidth="0.8" opacity="0.45" />
      </Svg>
    </View>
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
  if (!P || !['karakalem', 'murekkep', 'kontur'].includes(P.golgeTuru)) return null;
  if (P.golgeTuru === 'kontur') return <KonturCizgi o={o} setO={setO} tohum={tohum} />;
  if (P.golgeTuru === 'murekkep') boy = 13;
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!o || Math.abs(o.w - width) > 1 || Math.abs(o.h - height) > 1) setO({ w: width, h: height });
      }}
      style={{ position: 'absolute', top: 0, left: 0, right: -boy, bottom: -boy }}
    >
      {o && o.w > boy * 2 && o.h > boy * 2 ? (
        P.golgeTuru === 'murekkep' ? <MurekkepGolgeCizim w={o.w} h={o.h} boy={boy} /> : <KarakalemCizim w={o.w} h={o.h} boy={boy} tohum={tohum} />
      ) : null}
    </View>
  );
}

// YEŞİLİMSİ KONTURU (palet `golgeTuru: 'kontur'`): kartın çevresinde, kalemle bir kez daha geçilmiş gibi titrek ince
// mürekkep çizgisi (bandaki üst üste konturlar gibi) — kartın 2 px DIŞINDA; sağ-alttaki sert gölge paletin RN gölgesi.
const KONTUR_PAY = 5;
function KonturCizgi({ o, setO, tohum }) {
  return (
    <View
      pointerEvents="none"
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        if (!o || Math.abs(o.w - width) > 1 || Math.abs(o.h - height) > 1) setO({ w: width, h: height });
      }}
      style={{ position: 'absolute', top: -KONTUR_PAY, left: -KONTUR_PAY, right: -KONTUR_PAY, bottom: -KONTUR_PAY }}
    >
      {o && o.w > 30 && o.h > 20 ? <KonturCizim w={o.w} h={o.h} tohum={tohum} /> : null}
    </View>
  );
}
function KonturCizim({ w, h, tohum }) {
  const rnd = uretec(tohum + 40);
  const d0 = KONTUR_PAY - 2.4; // kartın 2,4 px dışı
  const x0 = d0, y0 = d0, x1 = w - d0, y1 = h - d0;
  const kenar = (ax, ay, bx, by) => {
    const l = Math.hypot(bx - ax, by - ay);
    const n = Math.max(2, Math.round(l / 22));
    return Array.from({ length: n }, (_, i) => {
      const t = i / n;
      const j = (rnd() - 0.5) * 1.6;
      return [ax + (bx - ax) * t + (ay === by ? 0 : j), ay + (by - ay) * t + (ay === by ? j : 0)];
    });
  };
  const nk = [...kenar(x0, y0, x1, y0), ...kenar(x1, y0, x1, y1), ...kenar(x1, y1, x0, y1), ...kenar(x0, y1, x0, y0)];
  // ikinci geçiş: yalnız üst ve sol kenarın bir kısmı, biraz kaymış (kalem bir daha geçmiş)
  const ust = `M${(x0 + 10).toFixed(1)} ${(y0 - 1).toFixed(1)} Q${(w * 0.3).toFixed(1)} ${(y0 - 2).toFixed(1)} ${(w * 0.55).toFixed(1)} ${(y0 - 0.6).toFixed(1)}`;
  const sol = `M${(x0 - 1).toFixed(1)} ${(y0 + 14).toFixed(1)} Q${(x0 - 1.8).toFixed(1)} ${(h * 0.35).toFixed(1)} ${(x0 - 0.6).toFixed(1)} ${(h * 0.6).toFixed(1)}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      <Path d={yumusakYol(nk)} stroke="#1E2321" strokeWidth="0.9" fill="none" opacity="0.55" strokeLinecap="round" />
      <Path d={ust + ' ' + sol} stroke="#1E2321" strokeWidth="0.7" fill="none" opacity="0.4" strokeLinecap="round" />
    </Svg>
  );
}

// MÜREKKEP GÖLGESİ (palet `golgeTuru: 'murekkep'`, Sokak — çizgi roman paneli): kartın sağına ve altına düz mürekkep
// gölge bloğu (RN gölgesi Android'de bulanık olduğu için elle çizilir) + bloğun dışında düzenli "/" tarama.
// Yalnız kartın DIŞINA çizer (sağ ve alt şerit), kartın üstüne hiçbir şey düşmez.
function MurekkepGolgeCizim({ w, h, boy }) {
  const cw = w - boy;
  const ch = h - boy;
  const blok = 5; // düz gölge kalınlığı
  const f = (n) => n.toFixed(1);
  let d = '';
  // sağ şerit: (cw+blok … cw+boy), alt şerit: (ch+blok … ch+boy); "/" vuruşlar şeridi çapraz keser
  const t = boy - blok;
  for (let y = 10; y < ch + blok; y += 3.2) d += `M${f(cw + blok)} ${f(y + t)}L${f(cw + boy)} ${f(y)}`;
  for (let x = 10; x < cw + blok; x += 3.2) d += `M${f(x)} ${f(ch + boy)}L${f(x + t)} ${f(ch + blok)}`;
  return (
    <Svg width={w} height={h} style={StyleSheet.absoluteFill}>
      {/* köşe kartın yuvarlak köşesini (r 10) izler */}
      <Path d={`M${cw} ${blok} L${cw + blok} ${blok} L${cw + blok} ${ch + blok - 10} A10 10 0 0 1 ${cw + blok - 10} ${ch + blok} L${blok} ${ch + blok} L${blok} ${ch} L${cw - 10} ${ch} A10 10 0 0 0 ${cw} ${ch - 10} Z`} fill={MUREKKEP} />
      <Path d={d} stroke={MUREKKEP} strokeWidth="1.1" strokeLinecap="round" opacity="0.75" fill="none" />
    </Svg>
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
