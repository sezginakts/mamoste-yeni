// Krokide öğrenciye dokununca açılan pencere (kullanıcı kararı, 2026-11-23): öğrenci adı, altında YALNIZ + ve −
// (kategori yok) ve hatırlatmalı not (1 hafta sonra ya da takvimden gün + saat).
// Artı ve eksi AYRI sayılır, birbirini götürmez: ayrı etiketler ARTI_ETIKET / EKSI_ETIKET (aynı gün kendi içinde birikir;
// sunucuda class_points gün+etiket ayrı satır). Öğrenci yalnız artıları yıldız olarak görür.
// Not öğrencinin notlarına eklenir (TeacherContext.addNote → yerel bildirim notify.scheduleReminder; web'de bildirim
// yok, not yine kaydedilir). Öğrencinin açık notları altta, ✓ ile kapanır. Perdeye ya da ✕'e dokununca kapanır.
// İki sekme (kullanıcı kararı: öğrenci sayfası krokiden, karışıklık olmadan): "Puan ve not" (açılış) ve "Bilgi"
// (ödev / çıktı özeti, uyarılar, puan kayıtları ✕ ile silinir — 4 ölçütlü gözlem YOK, kullanıcı kararı, ÖĞRENCİ AYARLARI: katılım durumu,
// telefon bağlama kodu (numara/ad düzeltme başlıkta, ada dokununca), öğrenciyi silme). Ayrı öğrenci sayfası YOK (2026-11-23, kullanıcı kararı);
// görev ödevine geri bildirim ödev ekranında (GorevTeslim).
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Modal, TextInput, ScrollView } from 'react-native';
import { spacing, font, radius } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useTeacher } from './TeacherContext';
import { Chip, SmallButton, formatDate } from './ui';
import { PlanCalendar } from './planUi';
import { addDays, pointTag, pointsThisWeek, POINT_EMOJI } from './analytics';
import { ogrenciOzeti } from './degerlendirme';
import { dayKey } from '../utils/helpers';
import OgrenciAvatar from '../components/OgrenciAvatar';
import VeliSekmesi from './VeliSekmesi';

export const ARTI_ETIKET = 'Artı';
export const EKSI_ETIKET = 'Eksi';

// Öğrencinin artı / eksi SAYACI (pencerede düğmelerin altında, Öğrenciler tablosunda "+ / −" sütunu): toplam, öğretmen
// "Sıfırla" dediyse o andan sonrası (s.puanSayac). Kayıtlar silinmez.
export function puanSayaci(s) {
  const toplam = (etiket) => (s ? (s.points || []).filter((p) => p && p.tag === etiket).reduce((a, p) => a + p.d, 0) : 0);
  const taban = (s && s.puanSayac) || {};
  const artiTop = toplam(ARTI_ETIKET);
  const eksiTop = toplam(EKSI_ETIKET);
  return { arti: Math.max(0, artiTop - (taban.arti || 0)), eksi: Math.min(0, eksiTop - (taban.eksi || 0)), artiTop, eksiTop };
}
const SAATLER = ['08:30', '12:30', '15:30', '19:00'];
const saatGecerli = (s) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
// Yazarken iki noktayı kendisi koyar: "0830" → "08:30" (geçersizse kutu kırmızı olur).
const saatDuzelt = (v) => {
  const r = String(v).replace(/[^\d]/g, '').slice(0, 4);
  return r.length <= 2 ? r : `${r.slice(0, 2)}:${r.slice(2)}`;
};

export default function PuanPenceresi({ classId, studentId, onClose }) {
  const { colors } = useTheme();
  const t = useTeacher();
  const cls = t.getClass(classId);
  const s = cls && studentId ? cls.students[studentId] : null;
  const [not, setNot] = useState('');
  const [gun, setGun] = useState(null); // hatırlatma günü 'YYYY-MM-DD' ya da null
  const [saat, setSaat] = useState('08:30');
  const [takvim, setTakvim] = useState(false);
  const [hata, setHata] = useState(null);
  const [kaydedildi, setKaydedildi] = useState(false);
  const [sekme, setSekme] = useState('puan'); // 'puan' | 'bilgi' | 'veli'
  const [sifirOnay, setSifirOnay] = useState(false);
  // Numara / ad düzeltme pencerenin BAŞLIĞINDA: ada dokununca açılır (2026-12-05, kullanıcı isteği; eskiden Bilgi sekmesindeydi).
  const [duzen, setDuzen] = useState(null); // { no, nk, hata }
  const duzenKaydet = () => {
    const no = duzen.no.trim();
    if (!/^[0-9]{1,6}$/.test(no)) return setDuzen({ ...duzen, hata: 'Okul numarası yalnız rakam olmalı (en çok 6 hane).' });
    if (Object.values(cls.students).some((x) => x.id !== s.id && String(x.no) === no)) return setDuzen({ ...duzen, hata: `${no} numaralı öğrenci zaten listede.` });
    t.updateStudent(classId, s.id, { no, nk: duzen.nk.trim() });
    setDuzen(null);
  };

  const kapat = () => {
    setSifirOnay(false);
    setNot('');
    setGun(null);
    setSaat('08:30');
    setHata(null);
    setKaydedildi(false);
    setSekme('puan');
    setDuzen(null);
    onClose();
  };

  const bugun = dayKey();
  // Sayaç: artı ve eksi ayrı ayrı TOPLAM; gün geçince sıfırlanmaz, yalnız öğretmen "Sıfırla" deyince
  // (kullanıcı kararı, 2026-11-28). Sıfırlama kayıtları SİLMEZ (yıldızlar, haftalık özet, sunucu aynen kalır):
  // o anki toplam `s.puanSayac = {arti, eksi}` olarak saklanır, sayaç toplamdan bu başlangıcı çıkarır. Yalnız cihazda.
  const { arti, eksi, artiTop, eksiTop } = puanSayaci(s);
  // Onay pencere İÇİNDE (confirmAction'ın penceresi bu Modal'ın arkasında kalıyor).
  const sifirla = () => {
    t.updateStudent(classId, s.id, { puanSayac: { arti: artiTop, eksi: eksiTop, at: Date.now() } });
    setSifirOnay(false);
  };

  // Hatırlatma: yalnız "1 hafta sonra" ya da takvimden gün; seçili olana yeniden dokunmak kaldırır.
  const haftaya = addDays(bugun, 7);
  const ozelGun = gun && gun !== haftaya;

  const kaydet = async () => {
    if (!not.trim()) return;
    if (gun) {
      if (!saatGecerli(saat)) return setHata('Saati 08:30 biçiminde yaz.');
      if (new Date(`${gun}T${saat}:00`).getTime() < Date.now()) return setHata('Bu saat geçti; ileri bir saat seç.');
    }
    await t.addNote(classId, s.id, not, gun, gun ? saat : null);
    setNot('');
    setGun(null);
    setHata(null);
    setKaydedildi(true);
  };

  const acikNotlar = s ? (s.notes || []).filter((n) => !n.done).slice(0, 4) : [];

  return (
    <Modal visible={!!s} transparent animationType="fade" onRequestClose={kapat}>
      <Pressable style={st.perde} onPress={kapat}>
        <Pressable style={[st.pencere, { backgroundColor: colors.card }]} onPress={() => {}}>
          {s ? (
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: spacing.md }}>
              <View style={st.baslik}>
                {duzen ? (
                  <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3, flex: 1 }}>Numara ve ad</Text>
                ) : (
                  <Pressable
                    onPress={() => setDuzen({ no: String(s.no), nk: s.nk || '', hata: null })}
                    style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}
                    accessibilityLabel="Numarayı ve adı düzenle"
                  >
                    {s.avatar ? <OgrenciAvatar value={s.avatar} size={26} /> : null}
                    <Text style={{ color: colors.text, fontWeight: '900', fontSize: font.h3, flexShrink: 1 }} numberOfLines={1}>
                      {s.no} {s.nk || ''}
                    </Text>
                    <Text style={{ color: colors.textMuted, fontSize: font.small }}>{s.nk ? '✏️' : '✏️ Ad ekle'}</Text>
                  </Pressable>
                )}
                <Pressable onPress={kapat} hitSlop={10} accessibilityLabel="Kapat">
                  <Text style={{ color: colors.textMuted, fontSize: 20 }}>✕</Text>
                </Pressable>
              </View>

              {duzen ? (
                <View style={{ marginBottom: spacing.md }}>
                  <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginBottom: 2 }}>Okul numarası</Text>
                  <TextInput value={duzen.no} onChangeText={(v) => setDuzen({ ...duzen, no: v.replace(/\D/g, '').slice(0, 6), hata: null })} keyboardType="number-pad" style={[st.input, { minHeight: 0, color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]} />
                  <Text style={{ color: colors.textMuted, fontSize: font.tiny, marginTop: spacing.sm, marginBottom: 2 }}>Adı soyadı (öğrencinin uygulamasında da görünür)</Text>
                  <TextInput value={duzen.nk} autoFocus onChangeText={(v) => setDuzen({ ...duzen, nk: v.slice(0, 40), hata: null })} onSubmitEditing={duzenKaydet} returnKeyType="done" placeholder="ör. Ali Demir" placeholderTextColor={colors.textFaint} style={[st.input, { minHeight: 0, color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]} />
                  {duzen.hata ? <Text style={{ color: colors.danger, marginTop: 4 }}>{duzen.hata}</Text> : null}
                  <View style={[st.cipler, { justifyContent: 'flex-end', marginTop: spacing.sm }]}>
                    <SmallButton title="Vazgeç" onPress={() => setDuzen(null)} />
                    <SmallButton title="Kaydet" filled onPress={duzenKaydet} />
                  </View>
                  {/* Öğrenciyi sil (2026-12-11, kullanıcı isteği): ✏️ düzenlemede de; Bilgi → "Sınıftan çıkar" ile aynı işlem, pencere içinde onay. */}
                  {duzen.sil ? (
                    <View style={[st.silKutu, { borderColor: colors.danger }]}>
                      <Text style={{ color: colors.text, fontWeight: '800' }}>{s.no} {s.nk || ''} silinsin mi?</Text>
                      <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>Bütün kayıtları silinir, telefonundaki bu ders de kalkar. Geri alınamaz.</Text>
                      <View style={[st.cipler, { justifyContent: 'flex-end', marginTop: spacing.sm }]}>
                        <SmallButton title="Vazgeç" onPress={() => setDuzen({ ...duzen, sil: false })} />
                        <SmallButton title="Evet, sil" filled color={colors.danger} onPress={() => (t.removeStudent(classId, s.id), kapat())} />
                      </View>
                    </View>
                  ) : (
                    <Pressable onPress={() => setDuzen({ ...duzen, sil: true })} style={{ alignSelf: 'flex-start', marginTop: spacing.sm }} accessibilityRole="button">
                      <Text style={{ color: colors.danger, fontWeight: '800', fontSize: font.small }}>🗑 Öğrenciyi sil</Text>
                    </Pressable>
                  )}
                </View>
              ) : null}

              <View style={[st.sekmeler, { borderColor: colors.border }]}>
                {[['puan', '＋ − Puan'], ['bilgi', 'ℹ️ Bilgi'], ['veli', '✉️ Veli']].map(([k, l]) => (
                  <Pressable key={k} onPress={() => setSekme(k)} style={[st.sekme, sekme === k && { borderBottomColor: colors.accent }]}>
                    <Text style={{ color: sekme === k ? colors.text : colors.textMuted, fontWeight: '800' }}>{l}</Text>
                  </Pressable>
                ))}
              </View>

              {sekme === 'veli' ? (
                <VeliSekmesi cls={cls} s={s} cloudOn={t.cloudOn} />
              ) : sekme === 'bilgi' ? (
                <Bilgi cls={cls} s={s} t={t} classId={classId} onSilindi={kapat} />
              ) : (
              <>
              {/* + / − */}
              <View style={st.puanSira}>
                <Pressable
                  onPress={() => t.addPoint(classId, s.id, -1, EKSI_ETIKET)}
                  style={({ pressed }) => [st.puanDugme, { borderColor: colors.danger }, pressed && { opacity: 0.7 }]}
                  accessibilityLabel="Eksi bir"
                >
                  <Text style={[st.puanYazi, { color: colors.danger }]}>−</Text>
                  <Text style={{ color: colors.danger, fontWeight: '800', fontSize: font.small }}>{eksi ? `−${Math.abs(eksi)}` : 'eksi'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => t.addPoint(classId, s.id, 1, ARTI_ETIKET)}
                  style={({ pressed }) => [st.puanDugme, { borderColor: colors.success, backgroundColor: colors.success + '14' }, pressed && { opacity: 0.7 }]}
                  accessibilityLabel="Artı bir"
                >
                  <Text style={[st.puanYazi, { color: colors.success }]}>+</Text>
                  <Text style={{ color: colors.success, fontWeight: '800', fontSize: font.small }}>{arti ? `+${arti}` : 'artı'}</Text>
                </Pressable>
              </View>
              {sifirOnay ? (
                <View style={[st.silKutu, { borderColor: colors.border, alignItems: 'center' }]}>
                  <Text style={{ color: colors.text, fontWeight: '800', textAlign: 'center' }}>Artı ve eksi sayacı sıfırlansın mı?</Text>
                  <Text style={{ color: colors.textMuted, fontSize: font.small, textAlign: 'center', marginTop: 2 }}>Eski puan kayıtları silinmez, Bilgi sekmesinde durur.</Text>
                  <View style={[st.cipler, { marginTop: spacing.sm }]}>
                    <SmallButton title="Vazgeç" onPress={() => setSifirOnay(false)} />
                    <SmallButton title="Sıfırla" onPress={sifirla} />
                  </View>
                </View>
              ) : arti || eksi ? (
                <Pressable onPress={() => setSifirOnay(true)} hitSlop={8} style={{ alignSelf: 'center', marginTop: 6 }} accessibilityLabel="Sayacı sıfırla">
                  <Text style={{ color: colors.textFaint, fontSize: font.small, fontWeight: '700' }}>↺ Sıfırla</Text>
                </Pressable>
              ) : null}

              {/* Not + hatırlatma */}
              <Text style={[st.grup, { color: colors.textMuted }]}>NOT</Text>
              <TextInput
                value={not}
                onChangeText={(v) => (setNot(v.slice(0, 500)), setKaydedildi(false))}
                placeholder="ör. Kitabını getirmedi — Cuma tekrar sor"
                placeholderTextColor={colors.textFaint}
                multiline
                style={[st.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.bgDolu || colors.bg }]}
              />
              <Text style={[st.grup, { color: colors.textMuted }]}>HATIRLAT</Text>
              <View style={st.cipler}>
                <Chip small label="1 hafta sonra" active={gun === haftaya} onPress={() => (setGun(gun === haftaya ? null : haftaya), setHata(null))} />
                <Chip small label={ozelGun ? `📅 ${formatDate(gun)}` : '📅 Tarih'} active={!!ozelGun} onPress={() => setTakvim(true)} />
                {ozelGun ? <Chip small label="✕" onPress={() => setGun(null)} /> : null}
              </View>
              {gun ? (
                <View style={[st.cipler, { alignItems: 'center', marginTop: spacing.xs }]}>
                  <Text style={{ color: colors.text, fontWeight: '700', marginRight: 4 }}>Saat</Text>
                  <TextInput
                    value={saat}
                    onChangeText={(v) => (setSaat(saatDuzelt(v)), setHata(null))}
                    keyboardType="number-pad"
                    maxLength={5}
                    style={[st.saat, { color: colors.text, borderColor: saatGecerli(saat) ? colors.border : colors.danger, backgroundColor: colors.bgDolu || colors.bg }]}
                  />
                  {SAATLER.map((x) => (
                    <Chip key={x} small label={x} active={saat === x} onPress={() => (setSaat(x), setHata(null))} />
                  ))}
                </View>
              ) : null}
              {hata ? <Text style={{ color: colors.danger, marginTop: spacing.xs }}>{hata}</Text> : null}
              <View style={[st.cipler, { justifyContent: 'flex-end', marginTop: spacing.sm, alignItems: 'center' }]}>
                {kaydedildi ? <Text style={{ color: colors.success, fontWeight: '800', marginRight: spacing.sm }}>✓ Not kaydedildi</Text> : null}
                <SmallButton title={gun ? '⏰ Notu kaydet' : 'Notu kaydet'} filled disabled={!not.trim()} onPress={kaydet} />
              </View>

              {acikNotlar.length ? (
                <>
                  <Text style={[st.grup, { color: colors.textMuted }]}>NOTLARI</Text>
                  {acikNotlar.map((n) => (
                    <View key={n.id} style={[st.notSatir, { borderColor: colors.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: colors.text }}>{n.text}</Text>
                        {n.remind ? (
                          <Text style={{ color: n.remind <= bugun ? colors.danger : colors.textFaint, fontSize: font.tiny, marginTop: 2 }}>
                            ⏰ {formatDate(n.remind)}{n.saat ? ` · ${n.saat}` : ''}
                          </Text>
                        ) : null}
                      </View>
                      <Pressable onPress={() => t.toggleNote(classId, s.id, n.id)} hitSlop={8} accessibilityLabel="Notu tamamlandı yap">
                        <Text style={{ color: colors.accent, fontWeight: '900' }}>✓</Text>
                      </Pressable>
                    </View>
                  ))}
                </>
              ) : null}
              </>
              )}
            </ScrollView>
          ) : null}
        </Pressable>
      </Pressable>
      {takvim ? (
        <PlanCalendar visible legend={false} selected={gun || bugun} onClose={() => setTakvim(false)} onPick={(k) => (setGun(k < bugun ? bugun : k), setTakvim(false), setHata(null))} />
      ) : null}
    </Modal>
  );
}

// "Bilgi" sekmesi: öğrenci sayfasının özü, sade. Ayrıntılar (düzenle, görev, teslimler, katılım kodu) tam sayfada.
function Bilgi({ cls, s, t, classId, onSilindi }) {
  const { colors } = useTheme();
  const [silOnay, setSilOnay] = useState(false);
  const [kod, setKod] = useState(null); // { kod } | { hata } | 'yukleniyor'
  const kodUret = async () => {
    setKod('yukleniyor');
    try {
      setKod({ kod: await t.deviceLinkCode(classId, s.id) });
    } catch (e) {
      setKod({ hata: e.message });
    }
  };
  const oz = ogrenciOzeti(s, cls);
  const hafta = pointsThisWeek(s);
  const kayitlar = (s.points || []).filter((p) => p && p.at).sort((a, b) => b.at - a.at).slice(0, 6);
  const sayi = (v, l, renk) => (
    <View style={[st.sayi, { backgroundColor: colors.cardSoft }]}>
      <Text style={{ color: renk || colors.text, fontWeight: '900', fontSize: font.body }}>{v}</Text>
      <Text style={{ color: colors.textMuted, fontSize: font.tiny }}>{l}</Text>
    </View>
  );
  return (
    <View>
      <View style={st.sayilar}>
        {sayi(oz.odev.beklenen ? `${oz.odev.yapilan}/${oz.odev.beklenen}` : '—', 'ödev', oz.odev.geciken.length ? '#D97706' : null)}
        {sayi(oz.cikti.toplam ? `${oz.cikti.kazanmis}/${oz.cikti.toplam}` : '—', 'çıktı')}
      </View>

      {oz.uyari.length ? (
        <View style={{ marginTop: spacing.sm }}>
          {oz.uyari.map((u, i) => (
            <Text key={i} style={{ color: '#D97706', fontWeight: '700', fontSize: font.small }}>⚠️ {u.metin}</Text>
          ))}
        </View>
      ) : null}

      <Text style={[st.grup, { color: colors.textMuted }]}>PUAN · BU HAFTA <Text style={{ color: colors.success }}>+{hafta.arti}</Text>  <Text style={{ color: colors.danger }}>{hafta.eksi ? `−${Math.abs(hafta.eksi)}` : '−0'}</Text></Text>
      {kayitlar.length ? (
        kayitlar.map((p) => {
          const tag = pointTag(p.tag, p.d);
          return (
            <View key={p.id} style={[st.notSatir, { borderColor: colors.border }]}>
              <Text style={{ color: p.d > 0 ? colors.success : colors.danger, fontWeight: '900', width: 36 }}>{p.d > 0 ? `+${p.d}` : `−${Math.abs(p.d)}`}</Text>
              <Text style={{ color: colors.text, flex: 1 }}>{POINT_EMOJI[tag] || ''} {tag}</Text>
              <Text style={{ color: colors.textFaint, fontSize: font.tiny }}>{formatDate(dayKey(new Date(p.at)))}</Text>
              <Pressable onPress={() => t.removePoint(classId, s.id, p.id)} hitSlop={8} accessibilityLabel="Kaydı sil">
                <Text style={{ color: colors.textFaint }}>✕</Text>
              </Pressable>
            </View>
          );
        })
      ) : (
        <Text style={{ color: colors.textFaint, fontSize: font.small }}>Henüz puan yok.</Text>
      )}

      {/* Öğrenci ayarları: başka yerde olmayan üç iş */}
      <Text style={[st.grup, { color: colors.textMuted }]}>ÖĞRENCİ AYARLARI</Text>
      <Text style={{ color: colors.textMuted, fontSize: font.small }}>
        {t.cloudOn ? (s.joined ? '📱 Uygulamadan katıldı' : `◌ Henüz katılmadı — “Okul Öğrenci”de sınıf kodu ve ${s.no} numarasıyla katılır.`) : '📴 Sunucuya bağlı değilsin.'}
      </Text>

      {silOnay ? (
        <View style={[st.silKutu, { borderColor: colors.danger }]}>
          <Text style={{ color: colors.text, fontWeight: '800' }}>{s.no} {s.nk || ''} sınıftan çıkarılsın mı?</Text>
          <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>Bütün kayıtları silinir, telefonundaki bu ders de kalkar. Geri alınamaz.</Text>
          <View style={[st.cipler, { justifyContent: 'flex-end', marginTop: spacing.sm }]}>
            <SmallButton title="Vazgeç" onPress={() => setSilOnay(false)} />
            <SmallButton title="Evet, çıkar" filled color={colors.danger} onPress={() => (t.removeStudent(classId, s.id), onSilindi())} />
          </View>
        </View>
      ) : (
        <View style={[st.cipler, { marginTop: spacing.sm }]}>
          {t.cloudOn && s.joined ? <SmallButton title="🔗 Telefon değişti" onPress={kodUret} /> : null}
          <SmallButton title="Sınıftan çıkar" color={colors.danger} onPress={() => setSilOnay(true)} />
        </View>
      )}
      {kod === 'yukleniyor' ? <Text style={{ color: colors.textMuted, marginTop: spacing.xs }}>Kod üretiliyor…</Text> : null}
      {kod && kod.kod ? (
        <Text style={{ color: colors.text, marginTop: spacing.sm }}>
          Bağlama kodu: <Text style={{ fontSize: 22, fontWeight: '900', letterSpacing: 3, color: colors.accent }} selectable>{kod.kod}</Text>
          {'\n'}
          <Text style={{ color: colors.textMuted, fontSize: font.small }}>10 dakika geçerli, tek kullanımlık. Öğrenci yeni telefonda “Sınıfa katıl → Yeni telefona geç”e yazar.</Text>
        </Text>
      ) : null}
      {kod && kod.hata ? <Text style={{ color: colors.danger, marginTop: spacing.xs }}>{kod.hata}</Text> : null}
    </View>
  );
}

const st = StyleSheet.create({
  sekmeler: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, marginBottom: spacing.md },
  sekme: { flex: 1, alignItems: 'center', paddingVertical: 8, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  sayilar: { flexDirection: 'row', gap: spacing.sm },
  sayi: { flex: 1, borderRadius: radius.md, paddingVertical: 8, alignItems: 'center' },
  silKutu: { borderWidth: 1.5, borderRadius: radius.md, padding: spacing.sm, marginTop: spacing.sm },
  perde: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  pencere: { width: '100%', maxWidth: 440, maxHeight: '90%', borderRadius: radius.lg, overflow: 'hidden' },
  baslik: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  puanSira: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.lg },
  puanDugme: { width: 96, height: 78, borderWidth: 2, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  puanYazi: { fontSize: 34, fontWeight: '900', lineHeight: 38 },
  grup: { fontSize: font.tiny, fontWeight: '900', letterSpacing: 1, marginTop: spacing.md, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: radius.md, padding: spacing.sm, minHeight: 64, textAlignVertical: 'top' },
  cipler: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  saat: { borderWidth: 1, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4, width: 70, textAlign: 'center', fontWeight: '800' },
  notSatir: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, gap: spacing.sm },
});
