// Görev ödevinin bir teslimi: öğrencinin notu + öğretmenin geri bildirimi ve puanı (sunucuya yazılır, öğrenci görür).
// Ödev ekranında (HomeworkShareScreen) teslim edenlerin listesinde durur — öğrenci sayfası kaldırıldı (2026-11-23).
import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { spacing, font } from '../theme';
import { useTheme } from '../context/ThemeContext';
import { useTeacher } from './TeacherContext';
import { Field, SmallButton, formatTime } from './ui';

export default function GorevTeslim({ classId, student, x }) {
  const { colors } = useTheme();
  const t = useTeacher();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState(x.fb ? x.fb.text : '');
  const [score, setScore] = useState(x.fb && x.fb.score != null ? String(x.fb.score) : '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const save = async () => {
    setBusy(true);
    setErr(null);
    try {
      const n = score.trim() === '' ? null : Math.max(0, Math.min(100, parseInt(score, 10) || 0));
      await t.giveFeedback(classId, student.id, x.sub, text.trim(), n);
      setOpen(false);
    } catch (e) {
      setErr(/fetch|network/i.test(e.message) ? 'İnternet yok.' : e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[st.kutu, { borderColor: colors.border }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={{ color: colors.text, flex: 1, fontWeight: '800' }}>
          ✓ {student.no} {student.nk || student.nick || ''}
        </Text>
        <Text style={{ color: colors.textFaint, fontSize: font.tiny }}>{formatTime(x.at)}</Text>
      </View>
      {x.note ? <Text style={{ color: colors.textMuted, fontSize: font.small, marginTop: 2 }}>“{x.note}”</Text> : null}
      {x.fb && !open ? (
        <Text style={{ color: colors.accent, fontSize: font.small, marginTop: 4 }}>
          💬 {x.fb.text || '—'}{x.fb.score != null ? ` · ${x.fb.score} puan` : ''}
        </Text>
      ) : null}
      {open ? (
        <View style={{ marginTop: spacing.sm }}>
          <Field label="Geri bildirim" value={text} onChangeText={(v) => setText(v.slice(0, 1000))} placeholder="ör. Eskizin çok özenli, ölçüleri de ekle." multiline />
          <Field label="Puan (0–100, isteğe bağlı)" value={score} onChangeText={(v) => setScore(v.replace(/\D/g, '').slice(0, 3))} keyboardType="number-pad" placeholder="ör. 90" />
          {err ? <Text style={{ color: colors.danger, marginBottom: 6 }}>{err}</Text> : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <SmallButton title={busy ? 'Gönderiliyor…' : 'Gönder'} filled onPress={save} disabled={busy} />
            <SmallButton title="Vazgeç" color={colors.textMuted} onPress={() => setOpen(false)} />
          </View>
        </View>
      ) : (
        <SmallButton title={x.fb ? 'Geri bildirimi düzenle' : '💬 Geri bildirim ver'} onPress={() => setOpen(true)} style={{ alignSelf: 'flex-start', marginTop: 6 }} />
      )}
    </View>
  );
}

const st = StyleSheet.create({
  kutu: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
});
