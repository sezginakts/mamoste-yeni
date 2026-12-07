// Kullanım modu: 'student' | 'teacher' | 'parent' | null (henüz seçilmedi) + öğretmenin dersleri (data/branches.js).
// Rol ilk açılışta seçilir ve kalıcıdır. Öğretmen en çok 3 ders (branş) seçebilir; bunlar Profil → DERSLERİM'den
// değiştirilebilir. Her dersin verisi ayrı tutulur (sınıflar branşla etiketli, planlar branş anahtarında);
// ders programı ise TEKTİR ve hücreler hangi derse ait olduğunu taşır (bkz. DeskContext).
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BRANCH_BY_ID, branchOf } from '../data/branches';
import { loadBranchNames, setBranchName } from '../teacher/branchNames';
import { FIXED_ROLE } from '../utils/appVariant';

const KEY = '@ingapp/role/v1';
const BRANCH_KEY = '@ingapp/branch/v1';
const LIST_KEY = '@ingapp/branch-list/v1';
export const MAX_BRANCHES = 3;
const RoleContext = createContext(null);

const temizListe = (list) => {
  const out = [];
  for (const id of Array.isArray(list) ? list : []) {
    if (BRANCH_BY_ID[id] && !out.includes(id) && out.length < MAX_BRANCHES) out.push(id);
  }
  return out;
};

export function RoleProvider({ children }) {
  // Mağaza uygulamalarında rol sabittir (Okul = öğretmen, Okul Öğrenci = öğrenci); rol seçim ekranı hiç çıkmaz.
  const [role, setRoleState] = useState(FIXED_ROLE);
  const [branchId, setBranchState] = useState(null);
  const [myBranches, setMyBranchesState] = useState([]);
  const [prevBranch, setPrevBranch] = useState(null); // branş değiştirirken vazgeçilirse dönülecek branş
  const [branchNames, setBranchNamesState] = useState({}); // seçmeli derslerin özel adları (id → ad)
  const [loaded, setLoaded] = useState(false);
  const [kayitliRol, setKayitliRol] = useState(null); // cihazda kayıtlı seçim (öğrenci uygulamasında öğrenci/veli seçimi)

  useEffect(() => {
    (async () => {
      try {
        const [saved, br, list] = await Promise.all([AsyncStorage.getItem(KEY), AsyncStorage.getItem(BRANCH_KEY), AsyncStorage.getItem(LIST_KEY)]);
        // Sabit rol kayda YAZILMAZ: yalnızca bu uygulamada geçerlidir. Geliştirmede (web) Metro önbelleği
        // başka türün ayarını taşırsa kayıtlı rol bozulmasın.
        setKayitliRol(saved || null);
        // Veli (2026-12-07): öğrenci uygulamasında da açılır ("Veliyim"); öğretmen uygulamasında yok.
        if (saved === 'parent' && FIXED_ROLE !== 'teacher') setRoleState('parent');
        else if (FIXED_ROLE) setRoleState(FIXED_ROLE);
        else if (saved === 'student' || saved === 'teacher') setRoleState(saved);
        if (br && BRANCH_BY_ID[br]) {
          setBranchState(br);
          const kayitli = temizListe(list ? JSON.parse(list) : []);
          setMyBranchesState(kayitli.length ? (kayitli.includes(br) ? kayitli : temizListe([br, ...kayitli])) : [br]);
        }
      } catch (e) {}
      try {
        setBranchNamesState(await loadBranchNames());
      } catch (e) {}
      setLoaded(true);
    })();
  }, []);

  // Seçmeli ders adını değiştir (ör. "Seçmeli Ders 1" → "Yaşayan Diller").
  const renameBranch = async (id, ad) => {
    if (!BRANCH_BY_ID[id]) return;
    const next = await setBranchName(id, ad);
    setBranchNamesState(next);
  };

  // Rol yalnızca bir kez seçilir (ilk açılış); sonradan değiştirilemez.
  const setRole = (r) => {
    if (role) return;
    if (r === 'parent' && FIXED_ROLE === 'teacher') return;
    setRoleState(r);
    AsyncStorage.setItem(KEY, r).catch(() => {});
  };

  const kaydetListe = (list) => {
    const next = temizListe(list);
    setMyBranchesState(next);
    AsyncStorage.setItem(LIST_KEY, JSON.stringify(next)).catch(() => {});
    return next;
  };

  // İlk giriş: ders seçimi (tek ders ya da en çok 3 ders birlikte).
  // list verilirse çoklu seçim kaydedilir; yalnız b verilirse tek ders.
  const setBranch = (b, list) => {
    if (branchId) return;
    const secili = list ? temizListe(list) : [];
    const ilk = secili[0] || b;
    if (!BRANCH_BY_ID[ilk]) return;
    setBranchState(ilk);
    setPrevBranch(null);
    AsyncStorage.setItem(BRANCH_KEY, ilk).catch(() => {});
    kaydetListe(secili.length ? secili : [ilk]);
  };

  // Profil → DERSLERİM: listeyi güncelle (en çok 3). Aktif ders listede yoksa ilkine geç.
  const setMyBranches = (list) => {
    const next = kaydetListe(list);
    if (next.length && !next.includes(branchId)) {
      setBranchState(next[0]);
      AsyncStorage.setItem(BRANCH_KEY, next[0]).catch(() => {});
    }
    return next;
  };

  // Ders ekle/çıkar (profil): en çok 3.
  const toggleMyBranch = (id) => {
    if (!BRANCH_BY_ID[id]) return myBranches;
    const var_ = myBranches.includes(id);
    if (!var_ && myBranches.length >= MAX_BRANCHES) return myBranches;
    return setMyBranches(var_ ? myBranches.filter((x) => x !== id) : [...myBranches, id]);
  };

  // Aktif dersi değiştir (yalnız seçili dersler arasında).
  const switchBranch = (id) => {
    if (!myBranches.includes(id)) return;
    setBranchState(id);
    AsyncStorage.setItem(BRANCH_KEY, id).catch(() => {});
  };

  // Dersi "ana ders" yap: listede birinci sıraya alır ve aktif ders yapar.
  // Dersin kendi verisi (sınıflar, plan, notlar) branşa bağlı olduğu için korunur; sıra yalnız görüntü/öncelik.
  const makePrimary = (id) => {
    if (!myBranches.includes(id)) return;
    kaydetListe([id, ...myBranches.filter((x) => x !== id)]);
    setBranchState(id);
    AsyncStorage.setItem(BRANCH_KEY, id).catch(() => {});
  };

  // Branş seçimine dön (her öğretmen). Kayıtlı branş, yenisi seçilene kadar silinmez: uygulama kapanırsa eskisiyle açılır.
  const resetBranch = () => {
    if (branchId) setPrevBranch(branchId);
    setBranchState(null);
  };
  const cancelBranchChange = () => {
    if (prevBranch) setBranchState(prevBranch);
    setPrevBranch(null);
  };
  // Yalnızca yönetici (AuthContext.isAdmin) için: rol seçimine geri dön.
  const resetRole = () => {
    if (FIXED_ROLE) return; // mağaza uygulamasında rol değişmez
    setBranchState(null);
    setPrevBranch(null);
    setMyBranchesState([]);
    AsyncStorage.removeItem(BRANCH_KEY).catch(() => {});
    AsyncStorage.removeItem(LIST_KEY).catch(() => {});
    setRoleState(null);
    AsyncStorage.removeItem(KEY).catch(() => {});
  };

  // Veli modu: öğrenci uygulamasında (rol sabit öğrenci) de seçilebilir — derse katılmamış cihazda "Veliyim".
  // Veli modundan çıkınca uygulama öğrenci (ya da geliştirmede rol seçimi) olarak açılır.
  const veliOl = () => {
    if (FIXED_ROLE === 'teacher') return;
    setRoleState('parent');
    setKayitliRol('parent');
    AsyncStorage.setItem(KEY, 'parent').catch(() => {});
  };
  // Öğrenci uygulamasının ilk açılışında "Öğrenciyim" (2026-12-07, kullanıcı isteği: indirince Öğrenciyim / Veliyim).
  const ogrenciSec = () => {
    setRoleState('student');
    setKayitliRol('student');
    AsyncStorage.setItem(KEY, 'student').catch(() => {});
  };
  const velidenCik = () => {
    setKayitliRol(null);
    setRoleState(FIXED_ROLE);
    AsyncStorage.removeItem(KEY).catch(() => {});
  };

  const value = useMemo(
    () => ({
      role,
      setRole,
      branchId,
      branch: branchId ? branchOf(branchId) : null,
      setBranch,
      myBranches,
      myBranchObjects: myBranches.map((id) => branchOf(id)),
      setMyBranches,
      toggleMyBranch,
      switchBranch,
      makePrimary,
      resetBranch,
      prevBranch,
      cancelBranchChange,
      resetRole,
      // Öğrenci uygulamasında henüz Öğrenciyim / Veliyim seçilmedi (App.js, derse katılmış cihazda sormaz).
      rolSecimiGerekli: FIXED_ROLE === 'student' && !kayitliRol,
      ogrenciSec,
      fixedRole: FIXED_ROLE, // mağaza uygulamasında sabit rol (null = geliştirme, rol seçilir)
      branchNames,
      renameBranch,
      loaded,
      isTeacher: role === 'teacher',
      isParent: role === 'parent',
      veliOl,
      velidenCik,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [role, branchId, myBranches, prevBranch, loaded, branchNames, kayitliRol]
  );
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error('useRole, RoleProvider içinde kullanılmalı');
  return ctx;
}
