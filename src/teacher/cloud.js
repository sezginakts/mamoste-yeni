// Öğretmen verisinin sunucuyla (Supabase) eşitlenmesi.
// Cihazdaki veri asıl kaynaktır; burada sınıf/öğrenci/ödev sunucuya yazılır, öğrenci katılımları ve sonuçlar çekilir.
// GİZLİLİK: öğrencinin cihazdaki adı (nk) sunucuya GÖNDERİLMEZ; yalnızca okul numarası gider.
import { supabase } from '../lib/supabase';
import { pointTag } from './analytics';
import { dayKey } from '../utils/helpers';

const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
const validNo = (no) => /^[0-9]{1,6}$/.test(String(no));

// Bir sınıfı eşitle. Döner: mutate'e uygulanacak sonuç (applySync ile).
// branch: öğretmenin branşı (sınıf ilk açılırken yazılır, sonra değişmez).
export async function syncClass(cls, userId, branch = 'ingilizce') {
  let sid = cls.rid;
  let cc = cls.cc;
  if (!sid) {
    const row = must(await supabase.from('classes').insert({ teacher_id: userId, name: cls.name.slice(0, 40), branch }).select('id, join_code').single());
    sid = row.id;
    cc = row.join_code;
  } else if (cls.syncedName !== cls.name) {
    must(await supabase.from('classes').update({ name: cls.name.slice(0, 40) }).eq('id', sid));
  }
  // Davet kodu (öğretmen başka cihazda yenilemiş olabilir). Sunucuda migration yoksa hata verir; eşitleme yine de sürsün.
  const join = (await supabase.from('classes').select('invite_code, branch').eq('id', sid).single()).data || {};

  // Öğretmenin eklediği numaralar (isim değil) sunucuya.
  const nums = Object.values(cls.students)
    .filter((s) => !s.rid && validNo(s.no))
    .map((s) => ({ class_id: sid, number: String(s.no) }));
  if (nums.length) must(await supabase.from('students').upsert(nums, { onConflict: 'class_id,number', ignoreDuplicates: true }));
  const students = must(await supabase.from('students').select('id, number, nickname, avatar, joined_at').eq('class_id', sid));
  const byNo = Object.fromEntries(students.map((s) => [s.number, s.id]));

  // Öğretmenin yazdığı ad (2026-12-06): öğrenci uygulamasında yalnız o öğrencinin kendisine görünür (takma ad kaldırıldı).
  // Yalnız değişenler gider (s.adGitti = sunucuya giden son ad). Sunucuda sütun yoksa (migration uygulanmamış) sessizce geçilir.
  const adGitti = {};
  for (const s of Object.values(cls.students)) {
    const rid = byNo[String(s.no)];
    const ad = String(s.nk || '').trim().slice(0, 60);
    if (!rid || (s.adGitti || '') === ad) continue;
    const r = await supabase.from('students').update({ ad: ad || null }).eq('id', rid);
    if (r.error) break;
    adGitti[String(s.no)] = ad;
  }

  // Sıralama ayarı ve eski puanların ilk yüklemesi (yeni sunucu tablosu yoksa ikisi de sessizce geçilir).
  const lb = await supabase.from('classes').select('leaderboard').eq('id', sid).maybeSingle();
  const leaderboard = !lb.error && lb.data ? lb.data.leaderboard : null;
  let pointsUp = !!cls.pointsUp;
  if (!pointsUp && leaderboard != null) {
    const rows = {};
    Object.values(cls.students).forEach((s) => {
      const rid = byNo[String(s.no)];
      if (!rid) return;
      (s.points || []).forEach((p) => {
        if (!p || !p.at || !p.d) return;
        const tag = pointTag(p.tag, p.d);
        const day = dayKey(new Date(p.at));
        const k = `${rid}|${day}|${tag}`;
        rows[k] = rows[k] || { class_id: sid, student_id: rid, day, tag, delta: 0 };
        rows[k].delta += p.d;
      });
    });
    const list = Object.values(rows).filter((r) => r.delta).map((r) => ({ ...r, delta: Math.max(-50, Math.min(50, r.delta)) }));
    const up = list.length ? await supabase.from('class_points').upsert(list, { onConflict: 'student_id,day,tag' }) : { error: null };
    pointsUp = !up.error;
  }

  // Henüz gönderilmemiş ödevler.
  const hwSids = {};
  for (const hw of cls.homeworks || []) {
    if (hw.rid) continue;
    const to = hw.to && cls.students[hw.to] ? byNo[String(cls.students[hw.to].no)] : null;
    if (hw.to && !to) continue; // hedef öğrenci sunucuda yoksa sonra tekrar dene
    const row = must(
      await supabase
        .from('homeworks')
        .insert({
          class_id: sid,
          title: String(hw.title || 'Ödev').slice(0, 80),
          // Görev ödevi: açıklama + öğretmenin foto/videoları; cümle ödevi: payload.
          // Test ödevi sunucuda GÖREV türüyle durur, sorular payload'da (qs): yeni öğrenci uygulaması qs'yi görüp
          // test olarak açar; eski sürüm (1.0.x) onu görev olarak gösterir ve açıklamada güncelleme notunu okur.
          // Böylece sunucudaki ödev türü kısıtına dokunulmaz.
          // Deneme sınavı da test gibi görev türüyle durur (payload.exam ile ayrılır).
          kind: hw.type === 'task' || hw.type === 'quiz' || hw.type === 'exam' ? 'task' : 'sentences',
          body:
            hw.type === 'task'
              ? String(hw.body || '').slice(0, 4000)
              : hw.type === 'quiz'
                ? `🧪 ${(hw.qs || []).length} soruluk test ödevi. Çözmek için uygulamayı güncelle (App Store / Google Play).`
                : hw.type === 'exam'
                  ? `📝 ${(hw.qs || []).length} soruluk deneme sınavı. Çözmek için uygulamayı güncelle (App Store / Google Play).`
                  : null,
          attachments: hw.type === 'task' ? (hw.att || []).map((a) => ({ path: a.path, url: a.url, type: a.type, name: a.name || '' })) : [],
          payload:
            hw.type === 'task'
              ? {}
              : hw.type === 'quiz'
                ? { qs: hw.qs, src: hw.src }
                : hw.type === 'exam'
                  ? { qs: hw.qs, src: 'deneme', exam: hw.exam }
                  : { kind: hw.kind, p: hw.p, n: hw.n, r: hw.r, ids: hw.ids },
          due_date: hw.due || null,
          target_student_id: to,
        })
        .select('id')
        .single()
    );
    hwSids[hw.id] = row.id;
  }

  // Sunucunun kendisinin açtığı tekrar testleri (otomatik tekrar): cihazda yoksa eklenecek.
  // Sunucuda sütun/fonksiyon yoksa (migration uygulanmamış) sessizce geçilir.
  let autoHw = [];
  {
    const known = new Set((cls.homeworks || []).map((h) => h.rid).filter(Boolean));
    let aq = supabase.from('homeworks').select('id, title, payload, due_date, created_at').eq('class_id', sid).contains('payload', { auto: true }).order('created_at', { ascending: true });
    aq = aq.gte('created_at', cls.autoSince || new Date(Date.now() - 30 * 86400000).toISOString());
    const ar = await aq;
    if (!ar.error) autoHw = (ar.data || []).filter((h) => !known.has(h.id));
  }
  // Sınıfın otomatik tekrar ayarı (öğretmen başka cihazda değiştirmiş olabilir).
  const rv = await supabase.from('classes').select('review_auto, review_count').eq('id', sid).maybeSingle();
  const review = !rv.error && rv.data ? { on: !!rv.data.review_auto, n: rv.data.review_count } : null;

  // Yeni sonuçlar (son eşitlemeden sonra gelenler).
  const allHw = [...(cls.homeworks || []).map((h) => hwSids[h.id] || h.rid), ...autoHw.map((h) => h.id)].filter(Boolean);
  let subs = [];
  if (allHw.length) {
    let q = supabase
      .from('submissions')
      .select('id, homework_id, student_id, results, duration_s, submitted_at, note')
      .in('homework_id', allHw)
      .order('submitted_at', { ascending: true });
    if (cls.subsSince) q = q.gt('submitted_at', cls.subsSince);
    subs = must(await q);
  }
  // Yarım kalan ödevlerin ilerlemesi: yalnız son eşitlemeden beri değişenler (cls.progSince = görülen en yeni
  // updated_at; aynı an kaçmasın diye gte — aynı satır tekrar gelirse üzerine yazılır). Sunucuda tablo yoksa
  // (migration uygulanmamış) boş geçilir.
  let progress = [];
  if (allHw.length) {
    let pq = supabase.from('homework_progress').select('homework_id, student_id, results, done, total, updated_at').in('homework_id', allHw);
    if (cls.progSince) pq = pq.gte('updated_at', cls.progSince);
    const pr = await pq;
    if (!pr.error) progress = pr.data || [];
  }
  return { rid: sid, cc, code: join.invite_code || null, branch: join.branch || null, students, hwSids, subs, progress, leaderboard, pointsUp, syncedName: cls.name, autoHw, review, adGitti };
}

// syncClass sonucunu cihazdaki sınıf kopyasına uygula (mutate içinde çağrılır).
export function applySync(c, r, { newId, emptyStudent }) {
  c.rid = r.rid;
  c.cc = r.cc;
  c.code = r.code;
  if (r.branch) c.branch = r.branch;
  if (r.leaderboard != null) c.leaderboard = r.leaderboard;
  if (r.pointsUp) c.pointsUp = true;
  c.syncedName = r.syncedName;
  const localByNo = {};
  Object.values(c.students).forEach((s) => (localByNo[String(s.no)] = s));
  r.students.forEach((ss) => {
    let s = localByNo[ss.number];
    if (!s) {
      s = emptyStudent(newId(), ss.number, '');
      c.students[s.id] = s;
      localByNo[ss.number] = s;
    }
    s.rid = ss.id;
    s.joined = !!ss.joined_at;
    if (r.adGitti && r.adGitti[ss.number] != null) s.adGitti = r.adGitti[ss.number];
    s.avatar = ss.avatar || null; // öğrencinin seçtiği avatar (ders içi puan karolarında)
  });
  (c.homeworks || []).forEach((h) => {
    if (r.hwSids[h.id]) h.rid = r.hwSids[h.id];
  });
  // Sunucunun açtığı tekrar testleri cihaza da eklenir (sonuçları öğretmende görünsün).
  (r.autoHw || []).forEach((a) => {
    if ((c.homeworks || []).some((h) => h.rid === a.id)) return;
    const p = a.payload || {};
    c.homeworks = c.homeworks || [];
    c.homeworks.unshift({ id: newId(), rid: a.id, type: 'quiz', title: a.title, qs: p.qs || [], src: 'tekrar', auto: true, ciktilar: p.ciktilar || [], due: a.due_date, createdAt: new Date(a.created_at).getTime() });
    if (!c.autoSince || a.created_at > c.autoSince) c.autoSince = a.created_at;
  });
  if (r.review) c.review = r.review;
  const stBySid = {};
  Object.values(c.students).forEach((s) => s.rid && (stBySid[s.rid] = s));
  const hwBySid = {};
  (c.homeworks || []).forEach((h) => h.rid && (hwBySid[h.rid] = h));
  r.subs.forEach((sub) => {
    const s = stBySid[sub.student_id];
    const h = hwBySid[sub.homework_id];
    if (!s || !h || (s.submissions || []).some((x) => x.sub === sub.id)) return;
    const at = new Date(sub.submitted_at).getTime();
    const entries = Object.entries(sub.results || {});
    // Cümle denemeleri (kalıp istatistiği) yalnız cümle ödevinden; test soruları ayrı sayılır (submission c/t).
    if (h.type !== 'quiz' && h.type !== 'exam') {
      entries.forEach(([id, v]) => {
        const a = s.attempts[id] || { p: 0, f: 0, last: 0 };
        if (v === 1) a.p += 1;
        else a.f += 1;
        a.last = Math.max(a.last, at);
        s.attempts[id] = a;
      });
    }
    s.submissions.unshift({
      sub: sub.id,
      h: h.id,
      at,
      c: entries.filter(([, v]) => v === 1).length,
      t: entries.length,
      dur: sub.duration_s != null ? Math.max(1, Math.round(sub.duration_s / 60)) : null,
      title: h.title,
      ...(h.type === 'task' ? { task: true, note: sub.note || '' } : {}),
      // Eski öğrenci sürümü testi görev sanıp "Tamamladım" derse sonuç boş gelir: çözülmemiş sayılır.
      ...(h.type === 'quiz' ? { quiz: true, ...(entries.length ? {} : { eski: true, note: sub.note || '' }) } : {}),
      // Deneme ve testte soru bazında sonuç tutulur (sıralama, ders netleri, soru analizi).
      ...(h.type === 'exam' ? { exam: true, res: sub.results || {}, ...(entries.length ? {} : { eski: true }) } : {}),
      ...(h.type === 'quiz' && entries.length ? { res: sub.results || {} } : {}),
    });
    if (!c.subsSince || sub.submitted_at > c.subsSince) c.subsSince = sub.submitted_at;
  });
  // Kısmi ilerleme: öğrenci başına { [ödev yerel id]: { done, total, c (doğru), at } } — yalnız değişenler gelir.
  (r.progress || []).forEach((p) => {
    if (!c.progSince || p.updated_at > c.progSince) c.progSince = p.updated_at;
    const s = stBySid[p.student_id];
    const h = hwBySid[p.homework_id];
    if (!s || !h) return;
    s.progress = s.progress || {};
    s.progress[h.id] = {
      done: p.done,
      total: p.total,
      c: Object.values(p.results || {}).filter((v) => v === 1).length,
      at: new Date(p.updated_at).getTime(),
    };
  });
}

// Silme / yeniden adlandırma anında sunucuya (hata olursa sessizce geçer; sonraki eşitleme düzeltmez — kayıt yerelde zaten silindi).
export const cloudDeleteClass = (rid) => supabase.from('classes').delete().eq('id', rid);
export const cloudDeleteHomework = (rid) => supabase.from('homeworks').delete().eq('id', rid);
export const cloudUpdateStudentNo = (rid, no) => supabase.from('students').update({ number: String(no) }).eq('id', rid);
export const cloudDeleteStudent = (rid) => supabase.from('students').delete().eq('id', rid);
// Ders içi puan: gün + etiket başına net toplam (0 → satır silinir). Sunucuda tablo yoksa hata döner, çağıran yutar.
export const cloudSetPoint = async (classRid, studentRid, day, tag, delta) => {
  const tg = String(tag || 'Katılım').slice(0, 30);
  if (!delta) return must(await supabase.from('class_points').delete().eq('student_id', studentRid).eq('day', day).eq('tag', tg));
  const d = Math.max(-50, Math.min(50, delta));
  return must(
    await supabase
      .from('class_points')
      .upsert({ class_id: classRid, student_id: studentRid, day, tag: tg, delta: d, updated_at: new Date().toISOString() }, { onConflict: 'student_id,day,tag' })
  );
};
// Otomatik tekrar soruları: aç/kapat + soru sayısı.
export const cloudSetReview = async (classRid, on, n) => must(await supabase.from('classes').update({ review_auto: !!on, review_count: n }).eq('id', classRid));
// Yaklaşan derslerin tekrar takvimi: gelecekteki bekleyenler silinip yenileri yazılır.
export async function cloudSetReviewSchedule(classRid, rows) {
  must(await supabase.from('review_schedule').delete().eq('class_id', classRid).eq('durum', 'bekliyor').gt('at', new Date().toISOString()));
  if (rows.length) must(await supabase.from('review_schedule').upsert(rows.map((r) => ({ ...r, class_id: classRid })), { onConflict: 'class_id,at', ignoreDuplicates: true }));
}
// Haftalık sınıf sıralaması öğrencilere açık / kapalı.
export const cloudSetLeaderboard = async (classRid, on) => must(await supabase.from('classes').update({ leaderboard: on }).eq('id', classRid));
// Görev sonucuna geri bildirim + puan (0–100, boş bırakılabilir).
export const cloudFeedback = async (subRid, text, score) =>
  must(await supabase.from('submissions').update({ feedback: text || null, score: score ?? null, feedback_at: new Date().toISOString() }).eq('id', subRid));
export const cloudDeviceLink = async (studentRid) => must(await supabase.rpc('create_device_link', { p_student_id: studentRid }));
// Davet kodunu yenile (eski kod çalışmaz, sınıftakiler kalır): tek sınıf / öğretmenin tüm sınıfları.
export const cloudNewCode = async (rid) => must(await supabase.rpc('teacher_new_code', { p_class_id: rid }));
export const cloudNewCodesAll = async () => must(await supabase.rpc('teacher_new_codes_all'));
// Öğretmen profili (öğrenciler derslerinde görür).
export const cloudTeacherProfile = async (userId) =>
  must(await supabase.from('teachers').select('display_name, avatar, school, bio, contact_hours').eq('id', userId).maybeSingle());
export const cloudSaveTeacherProfile = async (userId, p) => must(await supabase.from('teachers').update(p).eq('id', userId));
