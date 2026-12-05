// Görev ödevi (tüm branşlar): başlık + açıklama + son gün.
// FOTO / VİDEO EKİ KALDIRILDI (2026-11-14, kullanıcı kararı: sunucuya — Storage — ağır yük). Yeni ödevde ek yok;
// eski ödevlerdeki ekler öğrencide görünmeye devam eder (att alanı okunur). teacher/media.js duruyor, kullanılmıyor.
// Öğrenci bildirim alır, açar, "Tamamladım" der (isterse not). Öğrenci dosya gönderemez (şimdilik).
import React, { useState } from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { spacing, font, radius } from '../../theme';
import { useTheme } from '../../context/ThemeContext';
import { useTeacher } from '../../teacher/TeacherContext';
import DuePicker, { nextWeekDue } from '../../teacher/DuePicker';
import { Header, Card, SectionTitle, Field, SmallButton, Chip } from '../../teacher/ui';

export default function TaskCreateScreen({ route, navigation }) {
  const { classId, studentId } = route.params;
  const { colors } = useTheme();
  const t = useTeacher();
  const cls = t.getClass(classId);
  const student = studentId ? cls.students[studentId] : null;
  const [target, setTarget] = useState(student ? student.id : 'all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [due, setDue] = useState(nextWeekDue);

  const create = () => {
    const to = target === 'all' ? undefined : target;
    const { list } = t.addHomeworks(classId, [{ type: 'task', title: title.trim(), body: body.trim(), att: [], due, to }]);
    navigation.replace('HomeworkShare', { classId, hwIds: list.map((h) => h.id) });
  };

  const canCreate = title.trim().length > 0;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <Header title="Yeni görev ödevi" subtitle={cls.name} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ padding: spacing.md, paddingBottom: 120 }} keyboardShouldPersistTaps="handled">
        <SectionTitle>KİME</SectionTitle>
        <View style={st.wrap}>
          <Chip label={`👥 Tüm sınıf (${Object.keys(cls.students).length})`} active={target === 'all'} onPress={() => setTarget('all')} />
          {student ? <Chip label={`👤 ${student.no} ${student.nk || ''}`} active={target === student.id} onPress={() => setTarget(student.id)} /> : null}
        </View>

        <Field label="Başlık" value={title} onChangeText={(v) => setTitle(v.slice(0, 80))} placeholder="ör. Kalemlik eskizi" />
        <Field
          label="Açıklama"
          value={body}
          onChangeText={(v) => setBody(v.slice(0, 4000))}
          placeholder="Öğrenci ne yapacak? Adımları yaz."
          multiline
          style={{ minHeight: 110, textAlignVertical: 'top' }}
        />

        <SectionTitle>SON GÜN</SectionTitle>
        <DuePicker value={due} onChange={setDue} />

        <Card style={{ marginTop: spacing.md }}>
          <Text style={{ color: colors.textMuted, fontSize: font.small }}>
            Oluşturunca ödev sınıfa gönderilir; katılmış öğrencilerin telefonuna bildirim gider.
          </Text>
        </Card>
      </ScrollView>
      <View style={[st.footer, { backgroundColor: colors.bgDolu || colors.bg, borderColor: colors.border }]}>
        <SmallButton title="Oluştur ve gönder →" filled onPress={create} disabled={!canCreate} style={{ paddingVertical: 14 }} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
});
