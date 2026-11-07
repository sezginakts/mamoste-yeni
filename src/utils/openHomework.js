// Öğrencinin ödevi açması (ana sayfa ve Ödevlerim aynı yolu kullanır).
//   görev → Task, test → Quiz, cümle ödevi → Study (yarım kaldıysa kaldığı yerden: cevaplananlar atlanır).

// Yarım kalan ödevin ilerlemesi: { done, total } ya da null.
export function hwProgress(hw) {
  const p = hw && hw.progress;
  if (!p || !p.res || hw.result) return null;
  const done = Object.keys(p.res).length;
  return done ? { done, total: Math.max(done, p.total || done) } : null;
}

export function openHomework(navigation, hw, startHomework) {
  if (!hw) return;
  if (hw.type === 'task') {
    navigation.navigate('Task', { id: hw.id });
    return;
  }
  if (hw.type === 'quiz') {
    navigation.navigate('Quiz', { id: hw.id });
    return;
  }
  if (hw.type === 'exam') {
    navigation.navigate('Exam', { id: hw.id });
    return;
  }
  const all = startHomework(hw.id);
  if (!all.length) return;
  const done = (hw.progress && hw.progress.res) || {};
  const kalan = all.filter((s) => done[s.id] == null);
  navigation.navigate('Study', {
    sentences: kalan.length ? kalan : all,
    title: hw.title,
    homeworkId: hw.id,
    offset: kalan.length ? all.length - kalan.length : 0,
    hwTotal: all.length,
  });
}
