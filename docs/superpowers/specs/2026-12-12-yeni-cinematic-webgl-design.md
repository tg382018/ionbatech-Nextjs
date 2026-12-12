# /yeni — Sinematik WebGL ve "Hücreden pakete" bölümü

## Amaç
`/yeni` açılış sayfasını sinematik hale getirmek. Ziyaretçiye IonBATech'in bataryayı
hücreden kendisinin ürettiğini göstermek ("satıcı değil, üretici").

## Kapsam
- Çalışma `/yeni` üzerinde. Ana sayfa (`/`) değişmez; `noindex` kalır.
- Güneş paneli / 24 saat sahnesi (`DayScene`) içerik ve davranış olarak aynen kalır.
- Yeni WebGL katmanları: `three` + `@react-three/fiber` (+ `@react-three/drei` gerekirse).

## Tasarım
1. **Sinematik atmosfer**: tüm sayfa üstünde hafif film greni + vinyet; DayScene arkasında
   WebGL toz/ışık parçacıkları (sahneyi kapatmaz, pointer-events yok).
2. **Hücreden pakete (yeni bölüm)**: DayScene ile Manifesto arasında, sticky tam ekran
   WebGL sahnesi, kaydırmaya bağlı 5 adım:
   1. Hücre seçimi (silindirik hücre yakın plan, 18650 / 21700 / 32700 / 32140)
   2. Eşleştirme ve diziliş (hücreler holder ızgarasına iner)
   3. Nikel kaynak (şeritler yerleşir, nokta kaynak kıvılcımları)
   4. BMS ve kablolama (kart üstte yerine oturur)
   5. Shirink ve test (paket kapanır, döner, ışıklanır)
   Her adımda serif başlık + tek cümle. Sonunda "Teklif al" CTA.
3. **UI**: cam efektli header, bölüm geçişlerinde kararma, çözüm kartlarında derinlik/ışık.
4. **Performans/erişilebilirlik**: WebGL `next/dynamic` ile `ssr:false`, ekrana yaklaşınca
   yüklenir; `prefers-reduced-motion` ve WebGL yoksa statik düzen; mobilde düşük DPR ve
   daha az nesne.

## Yaklaşımlar
- **A (seçilen)**: Mevcut SVG sahnesini koru, WebGL'i yeni bölüm ve atmosfer için kullan.
  Güneş kısmı kullanıcının istediği gibi korunur, risk düşük.
- B: Tüm sayfayı tek bir tam ekran WebGL sahnesine taşımak — güneş sahnesini yeniden
  yazmak demek, istenen "güneş kısmı kalsın" ile çelişir.
- C: Sadece CSS/SVG ile sinematik efektler — "WebGL kullan" isteğini karşılamaz.
