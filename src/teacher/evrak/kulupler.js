// Öğrenci kulüpleri — saf JS (uygulama + tools/evrak). 2026-12-03.
//
// LİSTE: MEB Eğitim Kurumları Sosyal Etkinlikler Yönetmeliği (RG 8.6.2017/30090) EK-4 "Öğrenci Kulüpleri Çizelgesi",
// 18.1.2023/32077 değişikliğiyle (36 kulüp; ortaokul ve lise için tek liste) + listede ayrı adı olmayan Satranç Kulübü. Yönetmelik: okullar bu listenin dışında da
// kulüp kurabilir, konusu yakın kulüpler birleştirilebilir → öğretmen listeden seçer YA DA elle yazar.
// Kaynak: mevzuat.gov.tr/MevzuatMetin/yonetmelik/7.5.23639-Ek.doc (EK-4), EK-8 Belirli Gün ve Haftalar Çizelgesi.
//
// İÇERİK: her kulübün amacı ve aylara göre kulübe özel çalışmaları (yıllık çalışma planı EK-7/b, aylık / dönem / yıl sonu
// raporları bunlardan dolar). Tarihler takvim kuralı (evrak/takvim.js: 'AA-GG', '@donem1_sonu-5'…): evrakın eğitim
// yılına göre tarihe döner, tatil / hafta sonuna denk gelirse önceki ders günü. Belirli gün ve haftalar EK-8'den.
// Listede olmayan (elle yazılan) kulüp → GENEL içerik (eskisi gibi).
//
// Yönetmelikte kulüp başkanı / yönetim kurulu / denetleme kurulu / tüzük YOK (2005 yönetmeliğinden kalma); kulübü
// "öğrenci kulübü temsilcisi" (md. 17) danışman öğretmenle yürütür. Uygulamadaki `baskan` alanı = temsilci.

// Her kulüpte ortak olan çalışmalar (sene başı, dönem sonu, ikinci dönem başı, sene sonu).
const BASI = [
  ['09-25', 'Kulübün amacı ve çalışma alanı öğrencilere tanıtıldı; kulübe katılan öğrenciler belirlenerek e-Okul Sosyal Etkinlik Modülüne işlendi, öğrenci kulübü temsilcisi seçildi.'],
  ['10-02', 'Öğrenci Kulübü Sosyal Etkinlikler Yıllık Çalışma Planı, sosyal etkinlikler kurulunun belirli gün ve hafta dağılımı dikkate alınarak üyelerle birlikte hazırlandı ve okul müdürünün onayına sunuldu.'],
];
const DONEM1 = [['@donem1_sonu-5', 'Birinci dönem çalışmaları kulüp toplantısında değerlendirildi; yapılamayan çalışmalar ikinci döneme aktarıldı.']];
const DONEM2 = [['@donem2_basi+4', 'İkinci dönem başı toplantısı yapıldı, ikinci dönem çalışma takvimi ve görev dağılımı belirlendi.']];
const SONU = [
  ['@ders_sonu-10', 'Sene sonu toplantısında yıllık çalışmalar değerlendirildi; gelecek yıl için öneriler belirlendi.'],
  ['@ders_sonu-5', 'Yıl sonu faaliyet raporu hazırlandı; öğrencilerin katılım ve belgeleri e-Okul Sosyal Etkinlik Modülüne işlendi.'],
];

// Listede olmayan kulüp: eski genel içerik.
export const GENEL = {
  ad: '',
  amac: 'Öğrencilerin ilgi ve yetenekleri doğrultusunda kulüp alanında bilgi ve beceri kazanmalarını; iş birliği, sorumluluk ve gönüllülük bilinci geliştirmelerini sağlamak.',
  toplum: 'Kulüp alanına uygun bir okul ya da çevre yararına gönüllü çalışma (bilgilendirme panosu, kampanya, yardım etkinliği).',
  ozel: [
    ['10-29', '29 Ekim Cumhuriyet Bayramı etkinliklerine katılındı, kulüp panosu hazırlandı.'],
    ['11-10', '10 Kasım Atatürk Haftası programına katkı sağlandı.'],
    ['11-24', '24 Kasım Öğretmenler Günü için etkinlik hazırlandı.'],
    ['12-11', 'Kulüp alanına yönelik araştırma yapıldı, sonuçlar üyelere sunuldu.'],
    ['12-25', 'Okul içi duyurular hazırlandı, kulüp panosu güncellendi.'],
    ['02-26', 'Kulüp alanına yönelik proje / etkinlik hazırlığına başlandı.'],
    ['03-12', '12 Mart İstiklal Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü etkinliklerine katkı sağlandı.'],
    ['03-18', '18 Mart Şehitler Günü anma programına katılındı.'],
    ['04-16', 'Veli izinleri alınarak okul dışı gezi / gözlem etkinliği yapıldı.'],
    ['04-23', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı etkinliklerine katılındı.'],
    ['05-19', '19 Mayıs Atatürk’ü Anma ve Gençlik ve Spor Bayramı etkinliklerine katılındı.'],
    ['05-28', 'Yıl sonu sergi / gösterisi düzenlendi.'],
  ],
};

// [ad (EK-4'teki gibi), amaç, toplum hizmeti önerisi, kulübe özel çalışmalar [[tarih kuralı, çalışma]]]
const K = (ad, amac, toplum, ozel) => ({ ad, amac, toplum, ozel });
export const KULUPLER = [
  K('Afet Hazırlık Kulübü', 'Öğrencilerde afet bilinci oluşturmak; deprem, yangın, sel gibi afetlere hazırlıklı olma ve doğru davranış becerileri kazandırmak.', 'Okulda ve çevrede afet farkındalığı bilgilendirme çalışması; aile afet planı ve afet çantası broşürlerinin dağıtılması.', [
    ['10-13', '13 Ekim Dünya Afet Azaltma Günü’nde afet türleri ve korunma yolları üzerine pano hazırlandı, sınıflarda sunum yapıldı.'],
    ['11-12', '12 Kasım Afet Eğitimi Hazırlık Günü’nde okul tahliye planı incelendi; deprem ve yangın tatbikatına katkı sağlandı.'],
    ['12-10', 'Aile afet planı ve afet ve acil durum çantası içeriği hakkında bilgilendirme broşürü hazırlandı.'],
    ['02-25', 'AFAD eğitim materyallerinden yararlanılarak “Çök-Kapan-Tutun” uygulaması sınıflarda gösterildi.'],
    ['03-24', 'Okul binasında acil çıkış yolları, yangın söndürücüler ve toplanma alanı yerinde incelendi; eksikler okul yönetimine bildirildi.'],
    ['04-15', 'Afet farkındalığı afiş ve slogan yarışması düzenlendi.'],
    ['05-06', 'Trafik ve İlkyardım Haftası’nda temel ilk yardım bilgileri üzerine sunum yapıldı.'],
  ]),
  K('Bilim-Fen ve Teknoloji Kulübü', 'Öğrencilerin bilimsel düşünme, sorgulama ve deney yapma becerilerini geliştirmek; bilim ve teknolojiye ilgilerini artırmak.', 'Çevredeki ilkokul öğrencilerine basit bilim deneyleri gösterisi; okulda enerji ve su tasarrufu ölçüm ve bilgilendirme çalışması.', [
    ['10-16', 'Üyelerin ilgi alanlarına göre deney ve proje grupları oluşturuldu; laboratuvar güvenlik kuralları gözden geçirildi.'],
    ['11-20', 'Bilim insanlarının hayatları ve buluşları üzerine araştırma yapılarak pano hazırlandı.'],
    ['12-17', 'Basit malzemelerle bilim deneyleri yapıldı, sonuçlar raporlandı.'],
    ['02-26', 'Bilim fuarı / proje yarışması için proje konuları belirlendi.'],
    ['03-10', 'Bilim ve Teknoloji Haftası’nda deney gösterileri ve sunumlar düzenlendi.'],
    ['04-22', 'Bilim fuarı için hazırlanan projeler tamamlandı, prova sunumları yapıldı.'],
    ['05-21', 'Okul bilim fuarında kulüp projeleri sergilendi.'],
  ]),
  K('Bilinçli Tüketici Kulübü', 'Öğrencilere bilinçli tüketim, tüketici hakları, tasarruf ve israfı önleme konularında bilgi ve tutum kazandırmak.', 'Okul kantininde ve çevrede etiket okuma, son kullanma tarihi ve israf konularında bilgilendirme kampanyası.', [
    ['10-23', 'Tüketici hakları ve tüketici olarak sorumluluklarımız üzerine bilgilendirme toplantısı yapıldı.'],
    ['11-19', 'Ürün etiketlerinin okunması, son kullanma tarihi ve içerik bilgileri üzerine uygulama yapıldı.'],
    ['12-15', 'Tutum, Yatırım ve Türk Malları Haftası’nda tasarruf ve yerli üretim konulu pano hazırlandı.'],
    ['01-12', 'Okulda ekmek ve gıda israfını önleme kampanyası başlatıldı.'],
    ['03-17', 'Tüketiciyi Koruma Haftası’nda tüketici hakları broşürü hazırlanarak dağıtıldı.'],
    ['04-21', 'Reklamların tüketim alışkanlıklarına etkisi üzerine tartışma etkinliği yapıldı.'],
    ['05-13', 'Aile bütçesi ve harcama planı hazırlama etkinliği yapıldı.'],
  ]),
  K('Bilişim ve İnternet Kulübü', 'Öğrencilere bilişim teknolojilerini bilinçli, güvenli ve etik kullanma becerisi kazandırmak; üretken teknoloji kullanımını desteklemek.', 'Velilere ve ilkokul öğrencilerine güvenli internet kullanımı ve dijital güvenlik bilgilendirmesi.', [
    ['10-21', 'Güvenli internet kullanımı, güçlü parola ve kişisel bilgilerin korunması üzerine sunum yapıldı.'],
    ['11-18', 'Siber zorbalık ve dijital ayak izi konularında farkındalık panosu hazırlandı.'],
    ['12-16', 'Blok tabanlı programlama ile basit uygulamalar geliştirildi.'],
    ['02-09', 'Güvenli İnternet Günü kapsamında broşür hazırlanarak sınıflara dağıtıldı.'],
    ['03-19', 'Okul için bilgilendirme amaçlı dijital afiş ve sunumlar tasarlandı.'],
    ['04-07', 'Kişisel Verileri Koruma Günü’nde kişisel verilerin korunması konulu etkinlik yapıldı.'],
    ['05-05', 'Bilişim Haftası’nda kulüp üyelerinin hazırladığı projeler sergilendi.'],
  ]),
  K('Çocuk Hakları Kulübü', 'Öğrencilerin çocuk haklarını tanımalarını, kendi haklarına ve başkalarının haklarına saygı duymalarını sağlamak.', 'Çocuk hakları konusunda ilkokul öğrencilerine yönelik okuma ve resim etkinliği; ihtiyaç sahibi çocuklar için kırtasiye yardımı.', [
    ['10-30', 'Birleşmiş Milletler Çocuk Haklarına Dair Sözleşme’nin temel ilkeleri üzerine bilgilendirme yapıldı.'],
    ['11-20', 'Dünya Çocuk Hakları Günü’nde çocuk hakları konulu pano ve resim sergisi hazırlandı.'],
    ['12-10', 'İnsan Hakları ve Demokrasi Haftası’nda haklar ve sorumluluklar konulu sınıf sunumları yapıldı.'],
    ['02-24', 'Oyun hakkı, eğitim hakkı ve korunma hakkı üzerine drama çalışması yapıldı.'],
    ['03-20', 'Çocuk hakları konulu kitaplar okunarak değerlendirildi.'],
    ['04-23', '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı etkinliklerine katkı sağlandı.'],
    ['05-14', 'Kulübün yıl boyunca hazırladığı çalışmalar okulda sergilendi.'],
  ]),
  K('Demokrasi, İnsan Hakları ve Yurttaşlık Kulübü', 'Öğrencilere demokrasi kültürü, insan hakları, hukuka saygı ve etkin yurttaşlık bilinci kazandırmak.', 'Okul meclisi seçimlerine katkı; çevrede yaşlılara ve engellilere yönelik ziyaret ve dayanışma çalışması.', [
    ['10-09', 'Okul meclisi seçimlerinin tanıtımına ve sandık görevlerine katkı sağlandı.'],
    ['10-29', 'Cumhuriyet Bayramı’nda Cumhuriyetin kazanımları konulu pano hazırlandı.'],
    ['12-04', 'Türk Kadınına Seçme ve Seçilme Hakkının Verilişi yıl dönümünde bilgilendirme etkinliği yapıldı.'],
    ['12-10', 'İnsan Hakları ve Demokrasi Haftası’nda haklar ve sorumluluklar konulu sunum ve münazara düzenlendi.'],
    ['03-12', 'İstiklal Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü programına katkı sağlandı.'],
    ['04-23', 'TBMM’nin açılışı ve ulusal egemenlik konulu etkinlikler hazırlandı.'],
    ['05-25', 'Etik Günü’nde dürüstlük, adalet ve sorumluluk konulu sınıf etkinlikleri yapıldı.'],
  ]),
  K('Enerji Verimliliği Kulübü', 'Öğrencilere enerjiyi verimli kullanma, tasarruf ve yenilenebilir enerji konularında bilinç ve davranış kazandırmak.', 'Okulda boş sınıflarda ışıkların kapatılması için “enerji nöbeti” ve evlerde tasarruf bilgilendirmesi.', [
    ['10-22', 'Okulda enerji kullanımı gözlendi; ışık, ısıtma ve elektrikli araç kullanımı üzerine tespitler yapıldı.'],
    ['11-25', 'Enerji kaynakları ve yenilenebilir enerji konulu pano hazırlandı.'],
    ['12-18', 'Okulda “ışığı kapat” ve “kapıyı kapat” uyarı etiketleri hazırlanarak yerleştirildi.'],
    ['01-13', 'Enerji Tasarrufu Haftası’nda enerji tasarrufu konulu sınıf sunumları yapıldı.'],
    ['03-11', 'Evde enerji tasarrufu için öğrencilere ve ailelere öneri listesi hazırlandı.'],
    ['04-14', 'Güneş ve rüzgâr enerjisiyle çalışan basit model tasarımları yapıldı.'],
    ['06-10', 'Çevre ve İklim Değişikliği Haftası’nda enerji ve iklim ilişkisi konulu etkinlik yapıldı.'],
  ]),
  K('Engellilerle Dayanışma Kulübü', 'Öğrencilerde engelli bireylere karşı farkındalık, empati ve dayanışma duygusu geliştirmek; erişilebilirlik bilinci kazandırmak.', 'Okulda erişilebilirlik incelemesi ve önerilerin yönetime iletilmesi; özel eğitim sınıfı / kurumu öğrencileriyle ortak etkinlik.', [
    ['10-06', 'Disleksi Haftası’nda öğrenme güçlükleri konusunda bilgilendirme panosu hazırlandı.'],
    ['12-03', 'Dünya Engelliler Günü’nde farkındalık etkinliği ve empati çalışması yapıldı.'],
    ['12-17', 'Okul binası erişilebilirlik açısından incelendi, öneriler okul yönetimine sunuldu.'],
    ['02-25', 'İşaret dilinde temel ifadeler öğrenildi ve okul panosunda paylaşıldı.'],
    ['04-02', 'Dünya Otizm Farkındalık Günü’nde bilgilendirme etkinliği yapıldı.'],
    ['05-12', 'Engelliler Haftası’nda özel eğitim öğrencileriyle ortak oyun ve sanat etkinliği düzenlendi.'],
    ['05-27', 'Yıl boyunca yapılan dayanışma çalışmaları okulda sergilendi.'],
  ]),
  K('Felsefe veya Düşünce Eğitimi Kulübü', 'Öğrencilerin eleştirel, yaratıcı ve sorgulayıcı düşünme becerilerini; kendini ifade etme ve farklı görüşlere saygı tutumunu geliştirmek.', 'İlkokul öğrencileriyle çocuklar için felsefe (düşünme oyunları) etkinliği.', [
    ['10-21', 'Düşünme ve sorgulama üzerine tanışma etkinliği yapıldı; tartışma kuralları birlikte belirlendi.'],
    ['11-20', 'Dünya Felsefe Günü’nde düşünürlerin sözlerinden oluşan pano hazırlandı, düşünce atölyesi yapıldı.'],
    ['12-17', '“Mutluluk nedir?” konulu sokratik sorgulama etkinliği yapıldı.'],
    ['02-24', 'Kısa felsefi metinler okunarak değerlendirildi.'],
    ['03-24', 'Değerler ve etik ikilemler üzerine münazara düzenlendi.'],
    ['04-21', 'Düşünce deneyleri üzerine grup çalışması yapıldı.'],
    ['05-25', 'Etik Günü’nde dürüstlük ve adalet konulu düşünce yazıları paylaşıldı.'],
  ]),
  K('Fotoğrafçılık Kulübü', 'Öğrencilere fotoğrafın temel tekniklerini, görsel okuryazarlığı ve estetik bakış kazandırmak.', 'Okul ve çevrenin tarihî / doğal güzelliklerini belgeleyen fotoğraf arşivi; okul etkinliklerinin belgelenmesi.', [
    ['10-20', 'Fotoğraf makinesi ve telefonla fotoğraf çekmenin temel kuralları (ışık, kadraj, açı) öğrenildi.'],
    ['11-17', 'Okul bahçesinde ve çevrede uygulamalı fotoğraf çekimi yapıldı.'],
    ['12-15', 'Çekilen fotoğraflar değerlendirildi; seçilenler okul panosunda sergilendi.'],
    ['03-23', 'Orman Haftası kapsamında doğa fotoğrafçılığı çalışması yapıldı.'],
    ['04-16', 'Turizm Haftası’nda yaşanılan yerin tarihî ve doğal güzellikleri fotoğraflandı.'],
    ['05-20', 'Müzeler Haftası’nda müze / ören yeri gezisi ve fotoğraf çekimi yapıldı (veli izinleri alınarak).'],
    ['05-28', 'Yıl sonu fotoğraf sergisi düzenlendi.'],
  ]),
  K('Geleneksel Sanatlar Kulübü', 'Öğrencilerin geleneksel Türk sanatlarını (ebru, hat, tezhip, çini, ahşap, el sanatları vb.) tanımalarını ve uygulamalarını sağlamak.', 'Yaşlı bakım evi ya da yakın çevredeki ustalarla buluşma; el yapımı ürünlerle hayır kermesine katkı.', [
    ['10-12', 'Ahilik Kültürü Haftası’nda ahilik ve meslek ahlakı konulu pano hazırlandı.'],
    ['11-25', 'Geleneksel Türk sanatları tanıtıldı; üyelerin ilgi duydukları alanlar belirlendi.'],
    ['12-14', 'Mevlana Haftası’nda geleneksel motiflerle süsleme çalışması yapıldı.'],
    ['02-24', 'Ebru ve kâğıt sanatları uygulaması yapıldı.'],
    ['03-26', 'Yöresel el sanatları ve motifler üzerine araştırma yapıldı.'],
    ['04-16', 'Bir usta / sanatçı ile söyleşi ya da atölye ziyareti yapıldı (veli izinleri alınarak).'],
    ['05-12', 'Vakıflar Haftası’nda vakıf eserleri ve geleneksel sanatlar konulu sergi düzenlendi.'],
  ]),
  K('Gezi, Tanıtma ve Turizm Kulübü', 'Öğrencilere yaşadıkları yerin ve ülkemizin tarihî, kültürel ve doğal değerlerini tanıtmak; turizm bilinci kazandırmak.', 'Yaşanılan yerin tarihî ve turistik yerlerini tanıtan broşür / harita hazırlanarak okul ve çevrede paylaşılması.', [
    ['10-23', 'Yaşanılan il ve ilçenin tarihî, kültürel ve doğal değerleri araştırıldı.'],
    ['11-20', 'Okulun bulunduğu yerin tanıtımı için broşür hazırlığına başlandı.'],
    ['12-11', 'Türkiye’deki UNESCO Dünya Mirası alanları konulu pano hazırlandı.'],
    ['03-20', 'Türk Dünyası ve Toplulukları Haftası’nda Türk dünyasının kültürel mirası tanıtıldı.'],
    ['04-16', 'Turizm Haftası’nda yerel turizm değerlerini tanıtan sunum ve sergi düzenlendi.'],
    ['04-30', 'Yakın çevredeki tarihî / doğal bir mekâna gezi yapıldı (okul müdürü onayı ve veli izinleriyle).'],
    ['05-20', 'Müzeler Haftası’nda müze ziyareti yapıldı.'],
  ]),
  K('Görsel Sanatlar Kulübü', 'Öğrencilerin görsel sanatlara ilgilerini ve yaratıcılıklarını geliştirmek; sanat eserlerini tanıma ve değerlendirme becerisi kazandırmak.', 'Okul koridorları ya da çevredeki bir kurum için duvar / pano süsleme çalışması.', [
    ['10-27', 'Cumhuriyet Bayramı için okul panoları ve sınıflar süslendi.'],
    ['11-12', 'Atatürk Haftası’nda Atatürk portresi ve afiş çalışmaları yapıldı.'],
    ['12-16', 'Farklı resim teknikleri (sulu boya, pastel, kolaj) uygulandı.'],
    ['02-24', 'Ünlü Türk ve dünya ressamları ile eserleri tanıtıldı.'],
    ['03-25', 'Orman Haftası ve Dünya Su Günü konulu afiş çalışmaları yapıldı.'],
    ['04-21', '23 Nisan için okul süslemesi ve resim çalışmaları hazırlandı.'],
    ['05-27', 'Yıl sonu resim ve el işi sergisi düzenlendi.'],
  ]),
  K('Halk Oyunları Kulübü', 'Öğrencilerin yöresel halk oyunlarımızı tanımalarını, öğrenmelerini ve kültürel mirasımıza sahip çıkmalarını sağlamak.', 'Yaşlı bakım evi ya da çevredeki bir kurumda halk oyunları gösterisi.', [
    ['10-16', 'Türkiye’nin halk oyunları yöreleri ve oyun türleri tanıtıldı; çalışılacak yöre belirlendi.'],
    ['11-19', 'Seçilen yörenin oyunlarının temel figürleri çalışıldı.'],
    ['12-17', 'Yöresel kıyafet, müzik ve çalgılar hakkında araştırma yapıldı.'],
    ['02-25', 'Oyun çalışmaları sürdürüldü, gösteri provalarına başlandı.'],
    ['03-20', 'Türk Dünyası ve Toplulukları Haftası’nda kısa gösteri yapıldı.'],
    ['04-22', '23 Nisan törenine halk oyunları gösterisiyle katılındı.'],
    ['05-18', '19 Mayıs etkinliklerine / ilçe halk oyunları yarışmasına hazırlık yapıldı.'],
  ]),
  K('Hayvanları Sevme ve Koruma Kulübü', 'Öğrencilerde hayvan sevgisi, hayvan haklarına saygı ve sorumluluk bilinci geliştirmek.', 'Okul bahçesine ve çevreye sokak hayvanları için mama ve su kapları yerleştirilmesi; barınağa mama bağışı.', [
    ['10-05', 'Hayvanları Koruma Günü’nde hayvan hakları konulu pano hazırlandı.'],
    ['11-18', 'Evcil ve sokak hayvanlarının bakımı ve onlara karşı sorumluluklarımız üzerine bilgilendirme yapıldı.'],
    ['12-16', 'Kış aylarında sokak hayvanları için su ve mama kapları hazırlandı.'],
    ['02-24', 'Nesli tükenmekte olan hayvanlar konulu araştırma ve sunum yapıldı.'],
    ['03-25', 'Kuş evi / yem evi yapılarak okul bahçesine yerleştirildi.'],
    ['04-21', 'Hayvan barınağı ya da veteriner ziyareti yapıldı (veli izinleri alınarak).'],
    ['05-13', 'Barınak için mama ve battaniye toplama kampanyası düzenlendi.'],
  ]),
  K('Hoş Sadâ Musîki Kulübü', 'Öğrencilerin Türk musikisini ve dinî musiki geleneğimizi tanımalarını, ses ve çalgı eğitimiyle musiki zevki kazanmalarını sağlamak.', 'Yaşlı bakım evinde ya da okul etkinliklerinde ilahi / türkü dinletisi.', [
    ['10-23', 'Türk musikisi ve dinî musiki formları (ilahi, kaside, naat) tanıtıldı.'],
    ['11-10', 'Atatürk Haftası programında söylenecek eserler çalışıldı.'],
    ['12-14', 'Mevlana Haftası’nda Mevlevi musikisi tanıtıldı, eserler dinlendi.'],
    ['02-24', 'Ses eğitimi ve koro çalışmaları yapıldı.'],
    ['03-11', 'İstiklal Marşı’nın Kabulü Günü için koro çalışması yapıldı.'],
    ['04-21', 'Okul programlarında ilahi ve türkü dinletisi sunuldu.'],
    ['05-27', 'Yıl sonu musiki dinletisi düzenlendi.'],
  ]),
  K('Sağlık ve Güvenlik Kulübü', 'Öğrencilere sağlıklı yaşam, iş sağlığı ve güvenliği, kaza ve risklerden korunma bilinci kazandırmak.', 'Okulda ve çevrede kaza risklerine karşı bilgilendirme; ilk yardım çantası kontrolü ve eksiklerin bildirilmesi.', [
    ['10-23', 'Okulda kaza risklerinin bulunduğu alanlar belirlendi, önlemler okul yönetimine bildirildi.'],
    ['11-14', 'Dünya Diyabet Günü’nde sağlıklı beslenme ve hareket konulu bilgilendirme yapıldı.'],
    ['12-17', 'Kış aylarında bulaşıcı hastalıklardan korunma konulu pano hazırlandı.'],
    ['03-04', 'Yeşilay Haftası’nda zararlı alışkanlıklardan korunma konulu etkinlik yapıldı.'],
    ['04-08', 'Dünya Sağlık Haftası’nda sağlıklı yaşam konulu sunum yapıldı.'],
    ['05-06', 'İş Sağlığı ve Güvenliği Haftası’nda okulda güvenlik kuralları konulu afişler hazırlandı.'],
    ['05-13', 'Temel ilk yardım uygulamaları üzerine bilgilendirme yapıldı.'],
  ]),
  K('Kızılay ve Kan Bağışı Kulübü', 'Öğrencilerde Kızılay’ın tarihî ve insani misyonu, yardımlaşma ve kan bağışı bilinci geliştirmek.', 'Kızılay ile iş birliğiyle yardım kampanyası; velilere yönelik kan bağışı bilgilendirmesi.', [
    ['10-30', 'Kızılay Haftası’nda Kızılay’ın tarihçesi ve faaliyetleri tanıtıldı, pano hazırlandı.'],
    ['11-04', 'Organ Bağışı ve Nakli Haftası’nda bilgilendirme etkinliği yapıldı.'],
    ['12-15', 'Kan bağışının önemi ve kan grupları konulu sunum yapıldı.'],
    ['02-24', 'İhtiyaç sahipleri için giyecek / kırtasiye toplama kampanyası düzenlendi.'],
    ['03-26', 'Afetlerde Kızılay’ın rolü konulu araştırma ve sunum yapıldı.'],
    ['04-08', 'Dünya Sağlık Haftası’nda sağlık ve yardımlaşma konulu etkinlik yapıldı.'],
    ['05-08', 'Dünya Kızılay ve Kızılhaç Günü kapsamında bilgilendirme yapıldı.'],
  ]),
  K('Kişisel Verileri Koruma Kulübü', 'Öğrencilerde kişisel verilerin önemi, mahremiyet ve dijital güvenlik konularında farkındalık oluşturmak.', 'Velilere ve küçük sınıflara kişisel verilerin korunması ve sosyal medyada mahremiyet bilgilendirmesi.', [
    ['10-21', 'Kişisel veri nedir, hangi bilgiler kişisel veridir konularında bilgilendirme yapıldı.'],
    ['11-18', 'Sosyal medyada mahremiyet ayarları ve paylaşım kuralları üzerine uygulama yapıldı.'],
    ['12-16', 'Güçlü parola oluşturma ve dolandırıcılık mesajlarını tanıma etkinliği yapıldı.'],
    ['02-09', 'Güvenli İnternet Günü’nde farkındalık broşürü hazırlandı.'],
    ['03-18', 'Kişisel verilerin korunması konulu afiş yarışması düzenlendi.'],
    ['04-07', 'Kişisel Verileri Koruma Günü’nde okul genelinde farkındalık etkinliği yapıldı.'],
    ['05-12', 'Yıl boyunca hazırlanan materyaller okul internet sayfası / panosunda paylaşıldı.'],
  ]),
  K('Kooperatifçilik Kulübü', 'Öğrencilere ortak çalışma, dayanışma, girişimcilik ve kooperatifçilik bilinci kazandırmak.', 'Kulüp üyelerinin ürettiği ürünlerle ihtiyaç sahibi öğrenciler yararına kermes.', [
    ['10-12', 'Ahilik Kültürü Haftası’nda ahilik ve kooperatifçilik ilişkisi tanıtıldı.'],
    ['11-19', 'Kooperatifçiliğin ilkeleri ve ülkemizdeki kooperatif örnekleri araştırıldı.'],
    ['12-15', 'Tutum, Yatırım ve Türk Malları Haftası’nda yerli üretim konulu etkinlik yapıldı.'],
    ['03-03', 'Girişimcilik Haftası’nda öğrenci girişimcilik fikirleri sunuldu.'],
    ['03-25', 'Okul kooperatifi / öğrenci şirketi örneği üzerine planlama yapıldı.'],
    ['04-22', 'Çevredeki bir kooperatif ya da üretici birliğine ziyaret yapıldı (veli izinleri alınarak).'],
    ['05-14', 'Üyelerin ürettiği ürünlerle kermes düzenlendi, gelir ihtiyaç sahibi öğrencilere aktarıldı.'],
  ]),
  K('Kültür ve Edebiyat Kulübü', 'Öğrencilerde okuma alışkanlığı, edebî zevk ve Türkçeyi doğru ve güzel kullanma becerisi geliştirmek.', 'İlkokul öğrencilerine kitap okuma saatleri; okul / sınıf kütüphanelerine kitap toplama kampanyası.', [
    ['10-23', 'Üyelerin okuma listeleri oluşturuldu; ayın kitabı uygulaması başlatıldı.'],
    ['11-10', 'Atatürk Haftası’nda Atatürk konulu şiir ve yazılar derlendi.'],
    ['12-24', 'Mehmet Akif Ersoy’u Anma Haftası’nda şiir dinletisi hazırlandı.'],
    ['02-25', 'Okul dergisi / gazetesi için yazılar hazırlandı.'],
    ['03-12', 'İstiklal Marşı’nın Kabulü ve Mehmet Akif Ersoy’u Anma Günü programına katkı sağlandı.'],
    ['03-30', 'Kütüphaneler Haftası’nda kitap tanıtım ve okuma etkinliği düzenlendi.'],
    ['05-13', 'Şiir ve kompozisyon yarışması düzenlendi, eserler sergilendi.'],
  ]),
  K('Kültür ve Tabiat Varlıklarını Koruma ve Okul Müzesi Kulübü', 'Öğrencilerde kültür ve tabiat varlıklarını tanıma ve koruma bilinci geliştirmek; okul müzesi çalışmalarını yürütmek.', 'Çevredeki tarihî bir yapı ya da doğal alanın tanıtımı ve temizlik / koruma çalışması.', [
    ['10-23', 'Çevredeki kültür ve tabiat varlıkları araştırıldı, envanter listesi hazırlandı.'],
    ['11-25', 'Okul müzesi / köşesi için eski eşya, belge ve fotoğraf toplama çalışması başlatıldı.'],
    ['12-17', 'Toplanan eserler sınıflandırılarak etiketlendi.'],
    ['03-26', 'Kültür varlıklarının korunması konulu pano ve sunum hazırlandı.'],
    ['04-16', 'Turizm Haftası’nda yerel tarihî eserler tanıtıldı.'],
    ['05-20', 'Müzeler Haftası’nda müze gezisi yapıldı ve okul müzesi ziyarete açıldı (veli izinleri alınarak).'],
    ['05-28', 'Okul müzesi / köşesi düzenlemesi tamamlandı.'],
  ]),
  K('Kütüphanecilik Kulübü', 'Öğrencilere kütüphane kullanma, bilgiye erişme ve okuma alışkanlığı kazandırmak; okul kütüphanesinin düzenini sağlamak.', 'Okul kütüphanesine ve ihtiyaç sahibi okullara kitap bağışı kampanyası.', [
    ['10-16', 'Okul kütüphanesinin düzeni incelendi; kitaplar konularına göre sınıflandırıldı.'],
    ['11-20', 'Kitap ödünç verme ve iade sistemi kuruldu, nöbet çizelgesi hazırlandı.'],
    ['12-17', 'Okuma alışkanlığı kazandırmak için ayın kitabı panosu hazırlandı.'],
    ['02-24', 'Yıpranmış kitapların onarımı ve kayıtların güncellenmesi yapıldı.'],
    ['03-30', 'Kütüphaneler Haftası’nda kitap fuarı ve okuma etkinliği düzenlendi.'],
    ['04-22', 'Halk kütüphanesine gezi yapıldı (veli izinleri alınarak).'],
    ['05-21', 'En çok kitap okuyan öğrenciler belirlendi; kitap bağışı kampanyası sonuçlandırıldı.'],
  ]),
  K('Meslek Tanıtma Kulübü', 'Öğrencilerin meslekleri tanımalarını, ilgi ve yeteneklerine uygun eğitim ve meslek seçimi yapmalarına yardımcı olmak.', 'Çevredeki iş yerlerinde meslek gözlemi; küçük sınıflara meslek tanıtım sunumları.', [
    ['10-12', 'Ahilik Kültürü Haftası’nda meslek ahlakı ve ahilik ilkeleri tanıtıldı.'],
    ['11-19', 'Meslek grupları ve gerektirdiği beceriler üzerine araştırma yapıldı.'],
    ['12-17', 'Okul rehber öğretmeniyle ilgi ve yetenek alanları konulu etkinlik yapıldı.'],
    ['02-24', 'Farklı meslek sahibi velilerle söyleşi düzenlendi.'],
    ['03-24', 'Ortaöğretim kurumları / üniversiteler ve meslek alanları tanıtıldı.'],
    ['04-21', 'Çevredeki iş yerlerine meslek tanıma gezisi yapıldı (veli izinleri alınarak).'],
    ['05-12', 'Meslek tanıtım panosu ve sunumları hazırlandı.'],
  ]),
  K('Mesleki Tatbikat Kulübü', 'Öğrencilerin meslek alanlarındaki bilgi ve becerilerini uygulamalı çalışmalarla pekiştirmelerini ve iş ahlakı kazanmalarını sağlamak.', 'Meslek alanına uygun bir okul ya da çevre yararına onarım / üretim çalışması.', [
    ['10-12', 'Ahilik Kültürü Haftası’nda meslek ahlakı konulu etkinlik yapıldı.'],
    ['11-19', 'Atölyede iş sağlığı ve güvenliği kuralları gözden geçirildi.'],
    ['12-17', 'Meslek alanına yönelik uygulamalı çalışma yapıldı.'],
    ['02-24', 'Okulun ihtiyaçlarına yönelik onarım / üretim çalışması planlandı.'],
    ['03-24', 'Planlanan uygulama çalışması gerçekleştirildi.'],
    ['05-06', 'İş Sağlığı ve Güvenliği Haftası’nda bilgilendirme etkinliği yapıldı.'],
    ['05-21', 'Üretilen ürünler / yapılan çalışmalar sergilendi.'],
  ]),
  K('MUN (Model Birleşmiş Milletler) Kulübü', 'Öğrencilere uluslararası ilişkiler, diplomasi, müzakere ve topluluk önünde konuşma becerileri kazandırmak.', 'Küresel bir sorun (iklim, su, eğitim hakkı) üzerine okulda farkındalık kampanyası.', [
    ['10-23', 'Birleşmiş Milletler Günü’nde BM’nin yapısı ve organları tanıtıldı.'],
    ['11-20', 'MUN kuralları, konuşma ve karar tasarısı yazma çalışmaları yapıldı.'],
    ['12-17', 'Komite simülasyonu ile ilk okul içi oturum yapıldı.'],
    ['02-24', 'Seçilen küresel sorunlar üzerine ülke politikası araştırması yapıldı.'],
    ['03-22', 'Dünya Su Günü konulu komite oturumu düzenlendi.'],
    ['04-22', 'Okullar arası MUN konferansına hazırlık / katılım sağlandı.'],
    ['06-10', 'Çevre ve İklim Değişikliği Haftası’nda iklim konulu oturum yapıldı.'],
  ]),
  K('Örnek ve Öncü Şahsiyetler Tanıtım Kulübü', 'Öğrencilere tarihimize ve kültürümüze yön veren örnek şahsiyetleri tanıtmak; onların değerlerini model almalarını sağlamak.', 'Örnek şahsiyetlerin hayatlarını anlatan pano ve sunumların küçük sınıflarda paylaşılması.', [
    ['10-23', 'Tanıtılacak örnek şahsiyetler belirlendi, araştırma grupları oluşturuldu.'],
    ['11-10', 'Atatürk Haftası’nda Atatürk’ün hayatı ve kişilik özellikleri tanıtıldı.'],
    ['12-14', 'Mevlana Haftası’nda Mevlana’nın hayatı ve düşünceleri tanıtıldı.'],
    ['12-24', 'Mehmet Akif Ersoy’u Anma Haftası’nda Mehmet Akif Ersoy’un hayatı tanıtıldı.'],
    ['03-18', 'Şehitler Günü’nde kahramanlarımızın hayatlarından kesitler sunuldu.'],
    ['04-21', 'Bilim, sanat ve spor alanında örnek şahsiyetler tanıtıldı.'],
    ['05-29', 'İstanbul’un Fethi yıl dönümünde Fatih Sultan Mehmet tanıtıldı.'],
  ]),
  K('Sağlık, Temizlik ve Beslenme Kulübü', 'Öğrencilere sağlıklı beslenme, kişisel ve çevre temizliği ile hijyen alışkanlıkları kazandırmak.', 'Okulda hijyen ve sağlıklı beslenme bilgilendirmesi; sınıflarda temizlik kontrol çizelgesi.', [
    ['09-28', 'Dünya Okul Sütü Günü’nde süt ve sağlıklı beslenme konulu etkinlik yapıldı.'],
    ['10-16', 'Sağlıklı beslenme ve dengeli öğün konulu pano hazırlandı.'],
    ['11-24', 'Ağız ve Diş Sağlığı Haftası’nda diş fırçalama ve ağız sağlığı bilgilendirmesi yapıldı.'],
    ['12-17', 'El yıkama ve kişisel hijyen konulu sınıf uygulamaları yapıldı.'],
    ['02-24', 'Okul kantininin sağlıklı ürünler açısından incelemesi yapıldı.'],
    ['04-08', 'Dünya Sağlık Haftası’nda sağlıklı yaşam konulu etkinlik düzenlendi.'],
    ['05-14', 'Sağlıklı ve ekonomik ara öğün örnekleri hazırlanarak tanıtıldı.'],
  ]),
  // Satranç Kulübü: EK-4 çizelgesinde ayrı ad olarak yok (satranç orada Zekâ Oyunları Kulübü içinde); yönetmelik okulun
  // listede olmayan kulüp de kurabilmesine izin verdiği için ayrıca eklendi (2026-12-05, kullanıcı isteği).
  K('Satranç Kulübü', 'Öğrencilerin satranç yoluyla analitik ve stratejik düşünme, dikkat, sabır, karar verme ve kurallara uyma becerilerini geliştirmek; centilmenlik ve sportmenlik anlayışı kazandırmak.', 'Okulda ve çevredeki ilkokullarda küçük öğrencilere temel satranç öğretimi; okulda satranç köşesi kurulması ve takımların bakımı.', [
    ['10-16', 'Satranç tahtası, taşların hareketleri ve temel kurallar tanıtıldı; üyelerin seviyeleri belirlenerek çalışma grupları oluşturuldu.'],
    ['11-13', 'Rok, geçerken alma, piyon terfisi gibi özel hamleler ile şah-mat kavramları çalışıldı.'],
    ['12-11', 'Temel açılış ilkeleri (merkez kontrolü, taş gelişimi, şah güvenliği) üzerine uygulama yapıldı.'],
    ['01-08', 'Kulüp içi satranç turnuvası düzenlendi; maç kayıtları (notasyon) tutularak değerlendirildi.'],
    ['02-26', 'Taktik motifler (çatal, şiş, açarak saldırı) üzerine bulmaca çalışması yapıldı.'],
    ['03-26', 'Oyun sonu (son oyun) teknikleri çalışıldı; temel matlar uygulamalı gösterildi.'],
    ['04-16', 'Okul satranç turnuvası düzenlendi; okullar arası / ilçe turnuvasına katılacak öğrenciler belirlendi.'],
    ['05-14', 'Okulda satranç köşesi kuruldu; küçük sınıflara satranç tanıtım etkinliği yapıldı.'],
  ]),
  K('Şehir ve Medeniyet Kulübü', 'Öğrencilerin yaşadıkları şehrin tarihini, kültürünü ve medeniyet birikimini tanımalarını; şehirlilik bilinci kazanmalarını sağlamak.', 'Şehrin tarihî ve kültürel değerlerini tanıtan rehber / harita hazırlanması ve paylaşılması.', [
    ['10-23', 'Yaşanılan şehrin tarihi ve kültürel mirası üzerine araştırma yapıldı.'],
    ['11-25', 'Medeniyet ve şehir kavramları, tarihî şehirlerimiz tanıtıldı.'],
    ['12-17', 'Şehrin eski fotoğrafları ve hikâyeleri derlenerek pano hazırlandı.'],
    ['02-24', 'Şehrin önemli şahsiyetleri ve yapıları üzerine sunumlar yapıldı.'],
    ['04-16', 'Turizm Haftası’nda şehrin turistik değerleri tanıtıldı.'],
    ['05-12', 'Vakıflar Haftası’nda vakıf medeniyeti ve şehirdeki vakıf eserleri tanıtıldı.'],
    ['05-29', 'İstanbul’un Fethi yıl dönümünde fethin medeniyet tarihimizdeki yeri anlatıldı.'],
  ]),
  K('Şiir ve Tefekkür Kulübü', 'Öğrencilerde şiir zevki, güzel ve doğru okuma, düşünme ve kendini ifade etme becerileri geliştirmek.', 'Yaşlı bakım evinde ya da okul etkinliklerinde şiir dinletisi.', [
    ['10-23', 'Türk şiirinin önemli şairleri ve şiir türleri tanıtıldı.'],
    ['11-10', 'Atatürk Haftası için şiirler seçilerek okuma çalışması yapıldı.'],
    ['12-24', 'Mehmet Akif Ersoy’u Anma Haftası’nda şiir dinletisi düzenlendi.'],
    ['02-24', 'Üyelerin yazdığı şiirler okunarak değerlendirildi.'],
    ['03-12', 'İstiklal Marşı’nın anlam ve önemi üzerine tefekkür ve okuma etkinliği yapıldı.'],
    ['04-21', 'Şiir okuma ve ezberleme yarışması düzenlendi.'],
    ['05-13', 'Yıl sonu şiir dinletisi ve şiir panosu hazırlandı.'],
  ]),
  K('Sosyal Yardımlaşma ve Dayanışma, Çocuk Esirgeme Kulübü', 'Öğrencilerde yardımlaşma, paylaşma, dayanışma ve korunmaya muhtaç çocuklara karşı duyarlılık geliştirmek.', 'İhtiyaç sahibi öğrenciler için kırtasiye, giyecek ve kitap toplama kampanyası; çocuk evleri ziyareti.', [
    ['10-23', 'Okulda ihtiyaç sahibi öğrencilere destek için okul yönetimi ve rehberlik servisiyle iş birliği planlandı.'],
    ['11-25', 'Kışlık giyecek toplama kampanyası düzenlendi.'],
    ['12-17', 'Kırtasiye ve kitap yardımı yapıldı.'],
    ['02-24', 'Yardımlaşma ve dayanışma değerleri konulu pano hazırlandı.'],
    ['03-20', 'Yaşlılar Haftası’nda huzurevi ziyareti yapıldı (veli izinleri alınarak).'],
    ['04-23', '23 Nisan’da korunmaya muhtaç çocuklarla ortak etkinlik planlandı.'],
    ['05-14', 'Yardım kermesi düzenlendi, gelir ihtiyaç sahibi öğrencilere aktarıldı.'],
  ]),
  K('Trafik Güvenliği ve İlkyardım Kulübü', 'Öğrencilere trafik kurallarına uyma, güvenli yaya ve yolcu olma ile temel ilk yardım bilgi ve becerisi kazandırmak.', 'Okul çevresinde güvenli geçiş farkındalık çalışması; küçük sınıflara trafik kuralları eğitimi.', [
    ['09-14', 'Dünya İlk Yardım Günü kapsamında ilk yardımın önemi konulu pano hazırlandı.'],
    ['10-23', 'Okul çevresindeki trafik riskleri incelendi, öneriler okul yönetimine sunuldu.'],
    ['11-19', 'Trafik işaretleri ve güvenli yaya geçişi konulu uygulama yapıldı.'],
    ['12-17', 'Okul servisinde güvenli yolculuk kuralları anlatıldı.'],
    ['03-24', 'Temel ilk yardım uygulamaları (kanama, yanık, bayılma) üzerine bilgilendirme yapıldı.'],
    ['05-05', 'Trafik ve İlkyardım Haftası’nda okul genelinde trafik güvenliği etkinliği düzenlendi.'],
    ['05-13', 'Trafik güvenliği konulu afiş ve slogan yarışması düzenlendi.'],
  ]),
  K('Yabancı Diller Kulübü', 'Öğrencilerin yabancı dil öğrenmeye ilgisini artırmak; dili iletişim aracı olarak kullanma ve farklı kültürleri tanıma becerisi kazandırmak.', 'Küçük sınıflara yabancı dilde oyun ve şarkı etkinliği; okul içi yönlendirme levhalarının hazırlanması.', [
    ['10-23', 'Birleşmiş Milletler Günü’nde farklı ülkelerin dilleri ve kültürleri tanıtıldı.'],
    ['11-19', 'Yabancı dilde oyun, şarkı ve bilmece etkinliği yapıldı.'],
    ['12-17', 'Yabancı dilde kısa skeç / diyalog çalışması yapıldı.'],
    ['02-24', 'Yabancı dilde poster ve okul içi bilgilendirme levhaları hazırlandı.'],
    ['03-26', 'Dünya Tiyatrolar Günü’nde yabancı dilde kısa tiyatro gösterisi sunuldu.'],
    ['04-16', 'Turizm Haftası’nda yaşanılan yeri yabancı dilde tanıtan broşür hazırlandı.'],
    ['05-20', 'Yıl sonu yabancı dil şenliği düzenlendi.'],
  ]),
  K('Yayın ve İletişim Kulübü', 'Öğrencilere gazetecilik, yayıncılık, medya okuryazarlığı ve doğru iletişim becerileri kazandırmak.', 'Okul ve çevre haberlerini içeren okul gazetesi / bülteninin hazırlanıp paylaşılması.', [
    ['10-23', 'Okul gazetesi / bülteni için yayın kurulu oluşturuldu, görev dağılımı yapıldı.'],
    ['11-19', 'Haber yazma, röportaj ve doğru bilgiye ulaşma (medya okuryazarlığı) çalışması yapıldı.'],
    ['12-17', 'Okul gazetesinin / bülteninin ilk sayısı hazırlandı.'],
    ['02-24', 'Okul etkinliklerinin haberleri ve fotoğrafları derlendi.'],
    ['03-23', 'Okul personeli ve öğrencilerle röportajlar yapıldı.'],
    ['04-21', 'Okul gazetesinin / bülteninin ikinci sayısı hazırlandı.'],
    ['05-26', 'Yıl sonu sayısı hazırlanarak okul internet sayfasında / panoda paylaşıldı.'],
  ]),
  K('Yeşili Koruma Kulübü', 'Öğrencilerde doğa ve çevre sevgisi, ağaç ve yeşil alanları koruma, geri dönüşüm ve iklim bilinci geliştirmek.', 'Okul bahçesine / çevreye fidan dikimi; geri dönüşüm kutularının yerleştirilmesi ve atık toplama.', [
    ['10-23', 'Okul bahçesindeki yeşil alanlar incelendi; bakım ve düzenleme planı yapıldı.'],
    ['11-11', 'Milli Ağaçlandırma Günü kapsamında fidan dikimi yapıldı (okul yönetimi ve ilgili kurumla iş birliğiyle).'],
    ['12-17', 'Atıkların ayrıştırılması ve geri dönüşüm konulu uygulama yapıldı.'],
    ['02-24', 'Okulda geri dönüşüm kutuları için kampanya başlatıldı.'],
    ['03-23', 'Orman Haftası’nda ormanların önemi konulu pano hazırlandı, fidan dikimi yapıldı.'],
    ['03-22', 'Dünya Su Günü’nde su tasarrufu konulu etkinlik yapıldı.'],
    ['06-10', 'Çevre ve İklim Değişikliği Haftası’nda çevre temizliği ve farkındalık etkinliği düzenlendi.'],
  ]),
  K('Zekâ Oyunları Kulübü', 'Öğrencilerin mantıksal düşünme, strateji geliştirme, problem çözme ve dikkat becerilerini zekâ oyunlarıyla geliştirmek.', 'Küçük sınıflara satranç / akıl oyunları öğretimi; okulda oyun köşesi kurulması.', [
    ['10-16', 'Zekâ oyunları (satranç, mangala, sudoku, tangram vb.) tanıtıldı; üyelerin ilgi alanları belirlendi.'],
    ['11-19', 'Satranç ve mangala kuralları ile temel stratejiler çalışıldı.'],
    ['12-17', 'Kulüp içi zekâ oyunları turnuvası düzenlendi.'],
    ['02-24', 'Sözel ve sayısal mantık bulmacaları çözüldü.'],
    ['03-24', 'Okul içi satranç turnuvası düzenlendi.'],
    ['04-21', 'Okullar arası / ilçe zekâ oyunları yarışmasına hazırlık yapıldı.'],
    ['05-13', 'Okulda zekâ oyunları köşesi kuruldu; yıl sonu turnuvası yapıldı.'],
  ]),
];

const sade = (s) =>
  String(s || '')
    .toLocaleLowerCase('tr')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/û/g, 'u')
    .replace(/kul[uü]b[uü]$/, '')
    .replace(/[^a-zçğıöşü0-9]/g, '');
// Ada göre kulüp ("Zekâ Oyunları", "zeka oyunları kulübü" …) — bulunamazsa null (genel içerik).
export function kulupBul(ad) {
  const s = sade(ad);
  if (!s) return null;
  return KULUPLER.find((k) => sade(k.ad) === s) || null;
}

// Kulübün bütün çalışmaları tarih sırasıyla: [[kural, metin]] (ortak sene başı / dönem / sene sonu + kulübe özel).
// ay: kuralın ayı ('09'…'06'); '@…' kuralları ayına yerleştirilir.
const AY_SIRASI = ['09', '10', '11', '12', '01', '02', '03', '04', '05', '06'];
export const ayOf = (kural) => {
  if (/^\d\d-/.test(kural)) return kural.slice(0, 2);
  if (kural.startsWith('@donem1_sonu')) return '01';
  if (kural.startsWith('@donem2_basi')) return '02';
  if (kural.startsWith('@ders_sonu')) return '06';
  return '09';
};
// Ay içinde sıra: dönem başı ayın başına, dönem / ders yılı sonu ayın sonuna.
const siraAnahtari = (k) =>
  k.startsWith('@donem2_basi') ? '02-00' : k.startsWith('@donem1_sonu') ? `01-9${9 - +(k.match(/-(d+)$/) || [0, 0])[1]}` : k.startsWith('@ders_sonu') ? `06-9${9 - +(k.match(/-(d+)$/) || [0, 0])[1]}` : k;
export function kulupCalismalari(ad) {
  const k = kulupBul(ad) || GENEL;
  const hepsi = [...BASI, ...k.ozel, ...DONEM1, ...DONEM2, ...SONU];
  return hepsi
    .map(([kural, metin], i) => ({ kural, metin, ay: ayOf(kural), i }))
    .sort((a, b) => AY_SIRASI.indexOf(a.ay) - AY_SIRASI.indexOf(b.ay) || siraAnahtari(a.kural).localeCompare(siraAnahtari(b.kural)) || a.i - b.i);
}
export const kulupBilgisi = (ad) => kulupBul(ad) || GENEL;
export const KULUP_ADLARI = KULUPLER.map((k) => k.ad);

// Plan (EK-7/b "yapılacak etkinlikler") için geçmiş zamanlı rapor cümlesini gelecek zamana çevirir:
// "hazırlandı" → "hazırlanacak", "yapıldı" → "yapılacak", "düzenlendi" → "düzenlenecek", "çözüldü" → "çözülecek".
// Çalışma metinleri hep edilgen geçmiş zamanla yazılır (…ıldı / …ildi / …uldu / …üldü / …ndı / …ndi).
const INCE = /[eiöü]/;
const sonUnlu = (s) => (s.match(/[aıoueiöü](?=[^aıoueiöü]*$)/) || ['a'])[0];
export const planHali = (metin) =>
  String(metin).replace(/([A-Za-zÇĞİÖŞÜçğıöşüâîû]*?(?:[ıiuü]l|n))(dı|di|du|dü)(?=[\s.,;:)]|$)/g, (tam, kok) => kok + (INCE.test(sonUnlu(kok)) ? 'ecek' : 'acak'));
