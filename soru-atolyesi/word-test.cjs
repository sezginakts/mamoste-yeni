// Havuzdan seçilen soruları Word test kâğıdına çevirir (son sayfada cevap anahtarı).
// Kullanım: node soru-atolyesi/word-test.cjs <sorular.json> <no,no,...> <başlık> <çıktı.docx>
const fs = require('fs');
const {
  Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle, PageBreak, Table, TableRow, TableCell,
  WidthType, ShadingType, Footer, PageNumber,
} = require('docx');

const [, , dosya, nolar, baslik, cikti] = process.argv;
const hepsi = JSON.parse(fs.readFileSync(dosya, 'utf8'));
const secim = nolar.split(',').map(Number).map((n) => hepsi.find((q) => q.no === n));
const HARF = ['A', 'B', 'C', 'D', 'E'];
const F = 'Arial';

// Kök metnini metin + öncüller olarak ayır ("… I. … II. … III. …").
function parcala(stem) {
  const i = stem.search(/\sI\.\s/);
  if (i < 0) return { metin: stem, onculler: [] };
  const metin = stem.slice(0, i).trim();
  const onculler = stem.slice(i).trim().split(/\s(?=(?:I|II|III|IV)\.\s)/).map((s) => s.trim());
  return { metin, onculler };
}

const p = (children, opts = {}) => new Paragraph({ children, spacing: { after: 80 }, ...opts });
const t = (text, o = {}) => new TextRun({ text, font: F, size: 21, ...o });

const govde = [];
secim.forEach((q, i) => {
  const { metin, onculler } = parcala(q.stem);
  govde.push(p([t(`${i + 1}. `, { bold: true }), t(metin)], { spacing: { before: 200, after: 80 }, keepNext: true }));
  onculler.forEach((o) => govde.push(p([t(o)], { indent: { left: 360 }, keepNext: true })));
  // Soru cümlesinde büyük harfle yazılmış olumsuz ifade kalın.
  const parcalar = q.q.split(/(\b[A-ZÇĞİÖŞÜ]{4,}\b)/);
  govde.push(p(parcalar.map((s) => t(s, { bold: true })), { keepNext: true }));
  q.opts.forEach((o, k) =>
    govde.push(p([t(`${HARF[k]}) `, { bold: true }), t(o)], { indent: { left: 360 }, spacing: { after: 40 }, keepNext: k < q.opts.length - 1 }))
  );
});

const ust = [
  new Paragraph({ alignment: AlignmentType.CENTER, children: [t('T.C. İNKILAP TARİHİ VE ATATÜRKÇÜLÜK', { bold: true, size: 26 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [t(baslik, { bold: true, size: 24 })] }),
  new Paragraph({
    spacing: { after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '444444', space: 4 } },
    children: [t('Adı Soyadı: ............................................    Sınıfı: ..........    No: ..........')],
  }),
];

// Cevap anahtarı: 10 sütunlu tablo.
const gen = 9000;
const sutun = Math.floor(gen / secim.length);
const hucre = (text, bas) =>
  new TableCell({
    width: { size: sutun, type: WidthType.DXA },
    shading: bas ? { type: ShadingType.CLEAR, fill: 'E8EEF4', color: 'auto' } : undefined,
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [t(text, { bold: bas })] })],
  });
const anahtar = new Table({
  width: { size: sutun * secim.length, type: WidthType.DXA },
  columnWidths: secim.map(() => sutun),
  rows: [
    new TableRow({ children: secim.map((_, i) => hucre(String(i + 1), true)) }),
    new TableRow({ children: secim.map((q) => hucre(HARF[q.a], false)) }),
  ],
});

const doc = new Document({
  styles: { default: { document: { run: { font: F, size: 21 } } } },
  sections: [
    {
      properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } },
      footers: {
        default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [t('Sayfa ', { size: 16 }), new TextRun({ children: [PageNumber.CURRENT], font: F, size: 16 })] })] }),
      },
      children: [
        ...ust,
        ...govde,
        new Paragraph({ children: [new PageBreak()] }),
        new Paragraph({ spacing: { after: 160 }, children: [t('CEVAP ANAHTARI', { bold: true, size: 24 })] }),
        anahtar,
        new Paragraph({ spacing: { before: 200 }, children: [t('Öğrenme çıktıları: ' + [...new Set(secim.map((q) => q.cikti))].join(', '), { size: 18, color: '555555' })] }),
      ],
    },
  ],
});
Packer.toBuffer(doc).then((b) => {
  fs.writeFileSync(cikti, b);
  console.log('yazıldı', cikti, secim.map((q) => HARF[q.a]).join(''));
});
