// Evrak önizleme: doldurulmuş .docx → tek HTML sayfası (saf JS, pizzip; ek paket yok). Uygulama bunu WebView'da
// (web'de iframe) tam ekran gösterir: sayfalar alt alta, aşağı kaydırılır; açılışta ekrana sığar, iki parmakla
// büyütülüp küçültülür (düğme yok — kullanıcı kararı 2026-11-14). Word'ün bütün özelliklerini değil, evrak şablonlarında kullanılanları çizer: paragraf (hizalama,
// girinti, boşluk), yazı (kalın, italik, altı çizili, boyut, renk), tablo (sütun genişliği, birleşik hücre, gölge,
// kenarlık), satır sonu / sayfa sonu, sayfa boyutu ve kenar boşlukları. Resim, üst/alt bilgi ve dipnot çizilmez.
import PizZip from 'pizzip';

// ---- Küçük XML ayrıştırıcı: { n: 'w:p', a: { 'w:val': '…' }, c: [...] } | { t: 'metin' } ----
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
const coz = (s) =>
  s.replace(/&(#x[0-9a-fA-F]+|#\d+|\w+);/g, (m, e) =>
    e[0] === '#' ? String.fromCodePoint(e[1] === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : ENT[e] ?? m,
  );

// Etiket ayırıcı: okuyucu (xmlAgaci) ve yazıcı (docxDuzenle) AYNI düzenli ifadeyi kullanır ki w:t sırası iki yanda
// birebir aynı olsun (önizlemede n. yazı parçası = Word dosyasında n. <w:t>).
const ETIKET = () => /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|<!\[CDATA\[([\s\S]*?)\]\]>|<\?[\s\S]*?\?>|<!--[\s\S]*?-->|([^<]+)/g;

export function xmlAgaci(xml) {
  const kok = { n: '#', a: {}, c: [] };
  const yigin = [kok];
  const re = ETIKET();
  let tSira = 0; // w:t sırası (düzenleme için)
  let pSira = 0; // w:p sırası (boş tablo hücresine yazmak için)
  let m;
  while ((m = re.exec(xml))) {
    const ust = yigin[yigin.length - 1];
    if (m[6] !== undefined) {
      if (ust.n === 'w:t' || ust.n === 'w:instrText') ust.c.push({ t: coz(m[6]) });
      continue;
    }
    if (m[5] !== undefined) {
      ust.c.push({ t: m[5] });
      continue;
    }
    if (!m[2]) continue;
    if (m[1]) {
      // kapanış
      for (let i = yigin.length - 1; i > 0; i--) {
        if (yigin[i].n === m[2]) {
          yigin.length = i;
          break;
        }
      }
      continue;
    }
    const a = {};
    (m[3] || '').replace(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g, (_, k, v1, v2) => {
      a[k] = coz(v1 !== undefined ? v1 : v2);
      return '';
    });
    const dugum = { n: m[2], a, c: [] };
    if (m[2] === 'w:t') dugum.ti = tSira++;
    if (m[2] === 'w:p') dugum.pi = pSira++;
    ust.c.push(dugum);
    if (!m[4]) yigin.push(dugum);
  }
  return kok;
}

// Önizlemede elle yapılan düzeltmeleri Word dosyasına yaz: degisiklik = { [w:t sırası]: yeni metin, ['p' + w:p sırası]: metin }.
// Sayı anahtar: o yazı parçasının metni değişir; paragraf, tablo ve yazı biçimi olduğu gibi kalır.
// 'p<n>' anahtar: tablo hücresindeki BOŞ paragrafa (yazı parçası yok, ör. ŞÖK'teki "Öğretmeni" hücreleri) yeni bir yazı
// parçası eklenir; paragrafın işaret biçimi (pPr içindeki rPr) yazıya da verilir. Döner Uint8Array (.docx).
export function docxDuzenle(bytes, degisiklik) {
  const anahtarlar = Object.keys(degisiklik || {});
  if (!anahtarlar.length) return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const zip = new PizZip(bytes);
  const xml = zip.file('word/document.xml').asText();
  const re = ETIKET();
  let out = '';
  let sira = 0;
  let pSira = 0;
  let atla = false; // değiştirilen <w:t>'nin eski içeriği atlanıyor
  const acikP = []; // açık <w:p>'ler: { metin (eklenecekse), rPr }
  let pPrIci = 0; // <w:pPr> içinde miyiz (paragraf işaretinin rPr'si yakalanır)
  let rPrYakala = null;
  let m;
  const temiz = (t) => kac(String(t).replace(/[\r\n]+/g, ' '));
  const yaz = (t) => `<w:t xml:space="preserve">${temiz(t)}</w:t>`;
  const yeniRun = (t, rPr) => `<w:r>${rPr || ''}${yaz(t)}</w:r>`;
  while ((m = re.exec(xml))) {
    const parca = m[0];
    if (atla) {
      if (m[1] && m[2] === 'w:t') atla = false; // eski </w:t> da atlanır
      continue;
    }
    if (m[2] === 'w:p') {
      if (!m[1]) {
        const k = `p${pSira++}`;
        const metin = Object.prototype.hasOwnProperty.call(degisiklik, k) && String(degisiklik[k]).trim() ? degisiklik[k] : null;
        if (m[4]) {
          // <w:p/>: boş, kapanışı yok
          out += metin != null ? `${parca.replace(/\s*\/>$/, '>')}${yeniRun(metin)}</w:p>` : parca;
          continue;
        }
        acikP.push({ metin, rPr: '', yazi: false });
      } else {
        const ac = acikP.pop();
        if (ac && ac.metin != null && !ac.yazi) out += yeniRun(ac.metin, ac.rPr);
      }
      out += parca;
      continue;
    }
    const ustP = acikP[acikP.length - 1];
    if (m[2] === 'w:pPr') pPrIci += m[1] ? -1 : m[4] ? 0 : 1;
    if (ustP && pPrIci > 0 && m[2] === 'w:rPr') {
      if (!m[1] && !m[4]) rPrYakala = '';
      else if (m[1] && rPrYakala != null) {
        ustP.rPr = `<w:rPr>${rPrYakala}</w:rPr>`;
        rPrYakala = null;
      }
    } else if (rPrYakala != null) rPrYakala += parca;
    if (ustP && !m[1] && m[2] === 'w:t') ustP.yazi = true; // paragrafta yazı varmış: ekleme yapılmaz
    if (!m[1] && m[2] === 'w:t') {
      const i = sira++;
      if (Object.prototype.hasOwnProperty.call(degisiklik, i)) {
        out += yaz(degisiklik[i]);
        if (!m[4]) atla = true;
        continue;
      }
    }
    out += parca;
  }
  zip.file('word/document.xml', out);
  return zip.generate({ type: 'uint8array', compression: 'DEFLATE' });
}

const cocuk = (d, ad) => (d && d.c ? d.c.find((x) => x.n === ad) : null);
const cocuklar = (d, ad) => (d && d.c ? d.c.filter((x) => x.n === ad) : []);
const deger = (d, ad, nitelik = 'w:val') => {
  const x = cocuk(d, ad);
  return x ? x.a[nitelik] : undefined;
};
const acik = (d, ad) => {
  const x = cocuk(d, ad);
  if (!x) return false;
  const v = x.a['w:val'];
  return v === undefined || !(v === '0' || v === 'false' || v === 'none');
};
const kac = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const px = (twip) => Math.round((+twip || 0) / 15); // 1 px = 15 twip (96 dpi)
const renk = (v) => (v && v !== 'auto' && /^[0-9A-Fa-f]{6}$/.test(v) ? `#${v}` : null);

// ---- Stiller (styles.xml): paragraf/tablo stillerinden kalın, boyut, hizalama, tablo kenarlığı ----
function stilleriOku(zip) {
  const f = zip.file('word/styles.xml');
  const out = { p: {}, tbl: {}, varsayilanBoyut: 22 };
  if (!f) return out;
  const kok = xmlAgaci(f.asText());
  const styles = cocuk(kok, 'w:styles');
  const dd = cocuk(styles, 'w:docDefaults');
  const rpr = dd && cocuk(cocuk(dd, 'w:rPrDefault'), 'w:rPr');
  if (rpr && deger(rpr, 'w:sz')) out.varsayilanBoyut = +deger(rpr, 'w:sz');
  for (const s of cocuklar(styles, 'w:style')) {
    const id = s.a['w:styleId'];
    const tur = s.a['w:type'];
    if (tur === 'paragraph') out.p[id] = { pPr: cocuk(s, 'w:pPr'), rPr: cocuk(s, 'w:rPr'), ust: deger(s, 'w:basedOn') };
    if (tur === 'table') out.tbl[id] = { tblPr: cocuk(s, 'w:tblPr'), ust: deger(s, 'w:basedOn') };
  }
  return out;
}

// ---- Yazı (run) ----
function yaziStili(rPr, temel = {}) {
  const st = { ...temel };
  if (!rPr) return st;
  if (cocuk(rPr, 'w:b')) st.b = acik(rPr, 'w:b');
  if (cocuk(rPr, 'w:i')) st.i = acik(rPr, 'w:i');
  if (cocuk(rPr, 'w:u')) st.u = acik(rPr, 'w:u');
  if (cocuk(rPr, 'w:strike')) st.s = acik(rPr, 'w:strike');
  if (cocuk(rPr, 'w:caps')) st.caps = acik(rPr, 'w:caps');
  const sz = deger(rPr, 'w:sz');
  if (sz) st.sz = +sz;
  const c = renk(deger(rPr, 'w:color'));
  if (c) st.color = c;
  const hl = deger(rPr, 'w:highlight');
  if (hl && hl !== 'none') st.hl = hl;
  const va = deger(rPr, 'w:vertAlign');
  if (va) st.va = va;
  return st;
}
function yaziCss(st) {
  const c = [];
  if (st.b) c.push('font-weight:700');
  if (st.i) c.push('font-style:italic');
  const dec = [st.u && 'underline', st.s && 'line-through'].filter(Boolean);
  if (dec.length) c.push(`text-decoration:${dec.join(' ')}`);
  if (st.caps) c.push('text-transform:uppercase');
  if (st.sz) c.push(`font-size:${(st.sz / 2).toFixed(1)}pt`);
  if (st.color) c.push(`color:${st.color}`);
  if (st.hl) c.push(`background:${st.hl === 'yellow' ? '#fff59d' : st.hl}`);
  if (st.va === 'superscript') c.push('vertical-align:super;font-size:70%');
  if (st.va === 'subscript') c.push('vertical-align:sub;font-size:70%');
  return c.join(';');
}

function runHtml(r, temel, durum) {
  const st = yaziStili(cocuk(r, 'w:rPr'), temel);
  let ic = '';
  for (const x of r.c) {
    if (x.n === 'w:t') {
      // Her Word yazı parçası ayrı <span>: düzenleme modunda dokunulup değiştirilir (data-i = w:t sırası).
      const metin = x.c.map((y) => y.t || '').join('');
      if (metin) ic += `<span class="t${/^…+$/.test(metin.trim()) ? ' bos' : ''}" data-i="${x.ti}">${kac(metin)}</span>`;
    }
    else if (x.n === 'w:tab') ic += '<span class="tab"></span>';
    else if (x.n === 'w:br') {
      if (x.a['w:type'] === 'page') durum.sayfaSonu = true;
      else ic += '<br>';
    } else if (x.n === 'w:cr') ic += '<br>';
    else if (x.n === 'w:noBreakHyphen') ic += '-';
    else if (x.n === 'w:sym') ic += x.a['w:char'] ? String.fromCharCode(parseInt(x.a['w:char'], 16) & 0xffff) : '';
    else if (x.n === 'w:drawing' || x.n === 'w:pict') ic += '<span class="resim">[resim]</span>';
  }
  if (!ic) return '';
  const css = yaziCss(st);
  return css ? `<span style="${css}">${ic}</span>` : ic;
}

// ---- Paragraf ----
const HIZA = { center: 'center', right: 'right', end: 'right', both: 'justify', distribute: 'justify', left: 'left', start: 'left' };
function paragrafHtml(p, ctx, hucrede) {
  const pPr = cocuk(p, 'w:pPr');
  const stilId = deger(pPr, 'w:pStyle');
  const stil = stilId ? ctx.stiller.p[stilId] : null;
  const pp = [pPr, stil && stil.pPr].filter(Boolean);
  const bak = (ad, nit) => {
    for (const x of pp) {
      const v = deger(x, ad, nit);
      if (v !== undefined) return v;
    }
    return undefined;
  };
  const css = [];
  const jc = bak('w:jc');
  if (jc && HIZA[jc]) css.push(`text-align:${HIZA[jc]}`);
  const once = bak('w:spacing', 'w:before');
  const sonra = bak('w:spacing', 'w:after');
  css.push(`margin:${px(once || 0)}px 0 ${px(sonra === undefined ? (hucrede ? 0 : 120) : sonra)}px`);
  const line = bak('w:spacing', 'w:line');
  const rule = bak('w:spacing', 'w:lineRule');
  if (line && (!rule || rule === 'auto')) css.push(`line-height:${(+line / 240).toFixed(2)}`);
  const sol = bak('w:ind', 'w:left') || bak('w:ind', 'w:start');
  const sag = bak('w:ind', 'w:right') || bak('w:ind', 'w:end');
  const ilk = bak('w:ind', 'w:firstLine');
  const asili = bak('w:ind', 'w:hanging');
  if (sol) css.push(`padding-left:${px(sol)}px`);
  if (sag) css.push(`padding-right:${px(sag)}px`);
  if (ilk) css.push(`text-indent:${px(ilk)}px`);
  else if (asili) css.push(`text-indent:-${px(asili)}px`);
  const temel = yaziStili(stil && stil.rPr, {});
  const pRpr = cocuk(pPr, 'w:rPr');
  const durum = { sayfaSonu: false };
  let ic = '';
  const madde = cocuk(pPr, 'w:numPr') ? '<span class="madde">•</span>' : '';
  const gez = (d) => {
    for (const x of d.c) {
      if (x.n === 'w:r') ic += runHtml(x, temel, durum);
      else if (x.n === 'w:hyperlink' || x.n === 'w:smartTag' || x.n === 'w:ins' || x.n === 'w:sdt' || x.n === 'w:sdtContent' || x.n === 'w:fldSimple') gez(x);
    }
  };
  gez(p);
  const sayfaOnce = acik(pPr || {}, 'w:pageBreakBefore');
  if (!ic) {
    // Boş paragraf: Word'deki gibi bir satır yer kaplar (yazı boyutu kadar). Tablo hücresindeyse düzenleme modunda
    // yazılabilir alan olur (data-i="p<sıra>" → docxDuzenle paragrafa yazı ekler), ör. ŞÖK'teki öğretmen adları.
    const sz = (yaziStili(pRpr, temel).sz || ctx.stiller.varsayilanBoyut) / 2;
    ic = hucrede && p.pi != null
      ? `<span style="font-size:${sz}pt"><span class="t bosh" data-i="p${p.pi}"></span>&#8203;</span>`
      : `<span style="font-size:${sz}pt">&nbsp;</span>`;
  }
  return { html: `<p style="${css.join(';')}">${madde}${ic}</p>`, sayfaSonu: durum.sayfaSonu, sayfaOnce };
}

// ---- Tablo ----
const KENAR = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'];
function kenarlar(tblBorders) {
  const o = {};
  if (!tblBorders) return o;
  for (const k of KENAR) {
    const b = cocuk(tblBorders, `w:${k}`) || (k === 'left' && cocuk(tblBorders, 'w:start')) || (k === 'right' && cocuk(tblBorders, 'w:end'));
    if (!b) continue;
    const v = b.a['w:val'];
    o[k] = !v || v === 'nil' || v === 'none' ? 'none' : `${Math.max(1, Math.round((+b.a['w:sz'] || 4) / 6))}px ${v === 'double' ? 'double' : v === 'dashed' ? 'dashed' : v === 'dotted' ? 'dotted' : 'solid'} ${renk(b.a['w:color']) || '#000'}`;
  }
  return o;
}
function tabloHtml(tbl, ctx) {
  const tblPr = cocuk(tbl, 'w:tblPr');
  const stilId = deger(tblPr, 'w:tblStyle');
  let k = kenarlar(cocuk(tblPr, 'w:tblBorders'));
  // Kenarlık tabloda yazmıyorsa stilinden (Word'ün "Tablo Kılavuzu" = her yer ince çizgi).
  if (!Object.keys(k).length && stilId) {
    let s = ctx.stiller.tbl[stilId];
    for (let i = 0; s && i < 5 && !Object.keys(k).length; i++) {
      k = kenarlar(cocuk(s.tblPr, 'w:tblBorders'));
      s = s.ust ? ctx.stiller.tbl[s.ust] : null;
    }
    if (!Object.keys(k).length && /grid|kılavuz|klavuz/i.test(stilId)) k = Object.fromEntries(KENAR.map((x) => [x, '1px solid #000']));
  }
  const ic = k.insideH || k.insideV || k.top || '1px solid #000';
  const grid = cocuklar(cocuk(tbl, 'w:tblGrid'), 'w:gridCol').map((g) => px(g.a['w:w']));
  const toplam = grid.reduce((a, b) => a + b, 0);
  const jc = deger(tblPr, 'w:jc');
  const satirlar = cocuklar(tbl, 'w:tr');
  // Dikey birleşme (vMerge): "restart" hücresinin rowspan'ı, alttaki "continue" hücreleri sayılarak bulunur.
  const tablo = satirlar.map((tr) => {
    let sutun = 0;
    return cocuklar(tr, 'w:tc').map((tc) => {
      const tcPr = cocuk(tc, 'w:tcPr');
      const span = +deger(tcPr, 'w:gridSpan') || 1;
      const vm = cocuk(tcPr, 'w:vMerge');
      const hucre = { tc, tcPr, span, sutun, vm: vm ? vm.a['w:val'] || 'continue' : null };
      sutun += span;
      return hucre;
    });
  });
  tablo.forEach((satir, i) =>
    satir.forEach((h) => {
      if (h.vm !== 'restart') return;
      let n = 1;
      for (let j = i + 1; j < tablo.length; j++) {
        const alt = tablo[j].find((x) => x.sutun === h.sutun);
        if (alt && alt.vm === 'continue') n++;
        else break;
      }
      h.rowspan = n;
    }),
  );
  const cols = grid.length ? `<colgroup>${grid.map((w) => `<col style="width:${w}px">`).join('')}</colgroup>` : '';
  const govde = tablo
    .map((satir, i) => {
      const trPr = cocuk(satirlar[i], 'w:trPr');
      const h = deger(trPr, 'w:trHeight');
      const hucreler = satir
        .filter((x) => x.vm !== 'continue')
        .map((x) => {
          const css = [`border:${ic}`];
          if (i === 0 && k.top) css.push(`border-top:${k.top}`);
          if (i === tablo.length - 1 && k.bottom) css.push(`border-bottom:${k.bottom}`);
          if (x.sutun === 0 && k.left) css.push(`border-left:${k.left}`);
          const tcB = kenarlar(cocuk(x.tcPr, 'w:tcBorders'));
          for (const yon of ['top', 'left', 'bottom', 'right']) if (tcB[yon]) css.push(`border-${yon}:${tcB[yon]}`);
          const shd = renk(cocuk(x.tcPr, 'w:shd') && cocuk(x.tcPr, 'w:shd').a['w:fill']);
          if (shd) css.push(`background:${shd}`);
          const va = deger(x.tcPr, 'w:vAlign');
          if (va) css.push(`vertical-align:${va === 'center' ? 'middle' : va === 'bottom' ? 'bottom' : 'top'}`);
          const icerik = govdeHtml(x.tc, ctx, true).html;
          return `<td${x.span > 1 ? ` colspan="${x.span}"` : ''}${x.rowspan > 1 ? ` rowspan="${x.rowspan}"` : ''} style="${css.join(';')}">${icerik}</td>`;
        })
        .join('');
      return `<tr${h ? ` style="height:${px(h)}px"` : ''}>${hucreler}</tr>`;
    })
    .join('');
  const hiza = jc === 'center' ? 'margin-left:auto;margin-right:auto' : jc === 'right' || jc === 'end' ? 'margin-left:auto' : '';
  return `<table style="${toplam ? `width:${toplam}px;` : 'width:100%;'}${hiza}">${cols}${govde}</table>`;
}

// ---- Gövde: paragraflar + tablolar; sayfa sonunda yeni sayfa ----
function govdeHtml(d, ctx, hucrede = false) {
  const sayfalar = [''];
  const ekle = (h) => (sayfalar[sayfalar.length - 1] += h);
  for (const x of d.c) {
    if (x.n === 'w:p') {
      const p = paragrafHtml(x, ctx, hucrede);
      if (p.sayfaOnce && !hucrede && sayfalar[sayfalar.length - 1]) sayfalar.push('');
      ekle(p.html);
      if (p.sayfaSonu && !hucrede) sayfalar.push('');
      // Bölüm sonu (sectPr paragrafın içinde) = yeni sayfa
      if (!hucrede && cocuk(cocuk(x, 'w:pPr'), 'w:sectPr')) sayfalar.push('');
    } else if (x.n === 'w:tbl') ekle(tabloHtml(x, ctx));
    else if (x.n === 'w:sdt') {
      const ic = govdeHtml(cocuk(x, 'w:sdtContent') || { c: [] }, ctx, hucrede);
      ic.sayfalar.forEach((s, i) => (i === 0 ? ekle(s) : sayfalar.push(s)));
    }
  }
  return { html: sayfalar.join(''), sayfalar: sayfalar.filter((s, i) => s || i === 0) };
}

// bytes: doldurulmuş .docx (Uint8Array | ArrayBuffer). Döner tam HTML belgesi (yakınlaştırma düğmeleriyle).
export function docxHtml(bytes, baslik = 'Önizleme') {
  const zip = new PizZip(bytes);
  const f = zip.file('word/document.xml');
  if (!f) throw new Error('Belgenin içeriği okunamadı.');
  const kok = xmlAgaci(f.asText());
  const body = cocuk(cocuk(kok, 'w:document'), 'w:body');
  const ctx = { stiller: stilleriOku(zip) };
  const sect = cocuk(body, 'w:sectPr');
  const pg = cocuk(sect, 'w:pgSz');
  const mar = cocuk(sect, 'w:pgMar');
  const yatay = pg && pg.a['w:orient'] === 'landscape';
  const W = pg ? px(pg.a['w:w']) : yatay ? 1123 : 794;
  const H = pg ? px(pg.a['w:h']) : yatay ? 794 : 1123;
  const m = (k, v) => (mar && mar.a[`w:${k}`] ? px(mar.a[`w:${k}`]) : v);
  const pad = `${m('top', 94)}px ${m('right', 94)}px ${m('bottom', 94)}px ${m('left', 94)}px`;
  const { sayfalar } = govdeHtml(body, ctx);
  const temelPt = (ctx.stiller.varsayilanBoyut / 2).toFixed(1);
  const sayfaHtml = sayfalar.map((s) => `<div class="sayfa">${s}</div>`).join('');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=${W + 16}, minimum-scale=0.1, maximum-scale=6, user-scalable=yes">
<title>${kac(baslik)}</title>
<style>
html,body{margin:0;background:#E5E7EB}
body{font-family:Calibri,'Carlito','Segoe UI',Arial,sans-serif;font-size:${temelPt}pt;color:#000;-webkit-text-size-adjust:none;text-size-adjust:none}
#alan{padding:12px 8px 24px}
.sayfa{background:#fff;width:${W}px;min-height:${H}px;box-sizing:border-box;padding:${pad};margin:0 auto 14px;box-shadow:0 1px 4px rgba(0,0,0,.18),0 6px 18px rgba(0,0,0,.08);overflow:hidden;word-wrap:break-word}
p{white-space:pre-wrap}
table{border-collapse:collapse;table-layout:fixed;margin:0 0 6px}
td{padding:2px 6px;vertical-align:top;word-wrap:break-word}
td p{margin:0}
.tab{display:inline-block;width:48px}
.madde{display:inline-block;width:18px}
.resim{color:#9CA3AF;font-size:9pt}
/* Düzenleme modu: yazılar dokunulabilir, boş kalan yerler (……) sarı, değiştirilenler yeşil altı çizili */
body.duz .t{outline:1px dashed rgba(37,99,235,.35);outline-offset:1px;border-radius:2px;cursor:text}
body.duz .t:focus{outline:2px solid #2563EB;background:#EFF6FF}
body.duz .t.bos{background:#FEF3C7}
body.duz .t.degisti{background:#DCFCE7}
.t:empty{display:inline-block;min-width:1.2em}
.t.bosh{display:inline-block;min-width:0;min-height:1.15em;vertical-align:top}
body.duz .t.bosh{min-width:calc(100% - 4px)}
body.duz .t.bosh.degisti{background:#DCFCE7}
</style></head><body>
<div id="alan">${sayfaHtml}</div>
<script>
// Yakınlaştırma düğmesi YOK: telefonda sayfa genişliği viewport'a yazıldı (width=sayfa), WebView sayfayı ekrana
// sığdırır, öğretmen iki parmakla büyütür/küçültür. Viewport'un işlemediği yerde (web'de iframe) sayfa CSS zoom ile
// ekrana sığdırılır; orada da dokunmatik ekranda iki parmak, bilgisayarda Ctrl + tekerlek büyütür.
(function(){var W=${W}+16,alan=document.getElementById('alan');
function sigdir(){alan.style.zoom=window.innerWidth<W-4?Math.max(0.2,(window.innerWidth-4)/W):1;}
sigdir();var son=window.innerWidth;window.addEventListener('resize',function(){if(Math.abs(window.innerWidth-son)>40){son=window.innerWidth;sigdir();}});
// Elle düzenleme: uygulama "duzenleModu" gönderince yazı parçaları klavyeyle değiştirilebilir olur. Her değişiklik
// uygulamaya bildirilir ({tip:'duzenle', i, t}); uygulama indirirken Word dosyasındaki aynı parçaya yazar.
// Enter satır eklemez (Word'deki yapı bozulmasın); "……" olan yere dokununca hepsi seçilir, yazınca yerine geçer.
var ilk={};function gonder(v){var s=JSON.stringify(v);if(window.ReactNativeWebView)window.ReactNativeWebView.postMessage(s);else if(window.parent!==window)window.parent.postMessage({kaynak:'evrak-onizleme',veri:v},'*');}
function mod(acik){document.body.classList.toggle('duz',!!acik);var ts=document.querySelectorAll('.t');for(var k=0;k<ts.length;k++){ts[k].contentEditable=acik?'true':'false';ts[k].spellcheck=false;}if(!acik&&document.activeElement)document.activeElement.blur();}
window.duzenleModu=mod;
document.addEventListener('focusin',function(e){var el=e.target;if(!el.classList||!el.classList.contains('t'))return;var i=el.getAttribute('data-i');if(!(i in ilk))ilk[i]=el.textContent;if(/^…+$/.test(el.textContent.trim())){var r=document.createRange();r.selectNodeContents(el);var s=window.getSelection();s.removeAllRanges();s.addRange(r);}});
document.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.classList&&e.target.classList.contains('t')){e.preventDefault();e.target.blur();}});
document.addEventListener('input',function(e){var el=e.target;if(!el.classList||!el.classList.contains('t'))return;var i=el.getAttribute('data-i');var t=el.textContent.replace(/\\s+/g,' ');el.classList.toggle('degisti',t!==ilk[i]);el.classList.toggle('bos',/^…+$/.test(t.trim()));gonder({tip:'duzenle',i:/^p/.test(i)?i:+i,t:t});});
function al(e){var d=e.data;if(typeof d==='string'){try{d=JSON.parse(d)}catch(x){return}}if(d&&d.tip==='duzenleModu')mod(d.acik);}
window.addEventListener('message',al);document.addEventListener('message',al);
})();
</script></body></html>`;
}
