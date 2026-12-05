# Kolaj teması: kullanıcının attığı kolaj resminden karakalem karalamalı bölgeleri KÂĞIDIYLA BİRLİKTE yırtık kenarlı
# parça olarak keser (kolajda gerçek kesip yapıştırma gibi) → assets/tema/kolaj-karalama-N.png
# Renk alınmaz (pembe / sarı / turkuaz boya griye döner): yalnız kömür ve kâğıt. Yüz, yazı, tabela içermez.
# Kullanım: python tools/tema/kolaj-karalama.py <resim>
# Not: kaynak resim 567×662 ve sıkıştırılmış; daha büyük asıl dosya gelirse aynı bölgeler oranla ölçeklenir.
import sys, random, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

BOLGELER = [  # 567×662 resme göre (sol, üst, sağ, alt)
    (455, 95, 545, 280),   # 1 saç topuzu: üst üste kalem döngüleri
    (125, 0, 235, 58),     # 2 siyah fırça / kömür sürtmesi
    (318, 448, 445, 570),  # 3 ceket yakası: çapraz tarama
    (248, 150, 292, 320),  # 4 sol saç telleri
]
OLCEK = 3

im = Image.open(sys.argv[1]).convert('RGB')
sx, sy = im.width / 567, im.height / 662
for n, (l, t, r, b) in enumerate(BOLGELER, 1):
    c = im.crop((round(l * sx), round(t * sy), round(r * sx), round(b * sy)))
    w, h = c.width * OLCEK, c.height * OLCEK
    c = c.filter(ImageFilter.GaussianBlur(0.4)).resize((w, h), Image.BICUBIC)
    # renksiz kömür + sıcak kâğıt tonu
    g = ImageOps.autocontrast(ImageOps.grayscale(c), cutoff=1)
    g = ImageOps.colorize(g, black=(18, 17, 16), white=(236, 230, 218))
    # yırtık kenar: kenarlarda düzensiz, küçük dişli çokgen
    random.seed(n * 7)
    pay = 6
    nokta = []
    for i in range(0, w, 7):
        nokta.append((i, pay + random.uniform(-4, 5)))
    for j in range(0, h, 7):
        nokta.append((w - pay + random.uniform(-5, 4), j))
    for i in range(w, 0, -7):
        nokta.append((i, h - pay + random.uniform(-5, 4)))
    for j in range(h, 0, -7):
        nokta.append((pay + random.uniform(-4, 5), j))
    maske = Image.new('L', (w, h), 0)
    ImageDraw.Draw(maske).polygon(nokta, fill=255)
    maske = maske.filter(ImageFilter.GaussianBlur(0.8))
    out = g.convert('RGBA')
    out.putalpha(maske)
    out.save(f'assets/tema/kolaj-karalama-{n}.png', optimize=True)
    print(n, w, h)
