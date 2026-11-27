// Başka dersin sınıfına dokununca: önce o ders öne alınır (switchBranch). Ders değişince planlar yüklenirken App.js
// yükleme ekranı gösterir ve gezinme yığını sıfırlanır (ana sayfaya dönülür) — doğrudan navigate kaybolur.
// Bu yüzden açılacak sınıf burada bekletilir; ana sayfa yeniden açılınca alır ve sınıfı açar (TeacherHomeScreen).
let bekleyen = null;
export const sinifiBeklet = (classId) => {
  bekleyen = classId || null;
};
export const bekleyenSinifiAl = () => {
  const id = bekleyen;
  bekleyen = null;
  return id;
};
