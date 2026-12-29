import { storeBaseUrl } from "@/lib/constants";

export type FaqItem = { id: string; question: string; answer: string };
export type FaqGroup = { id: string; title: string; items: FaqItem[] };

/**
 * /sss sayfası ve FAQPage yapısal verisi buradan beslenir.
 * Yeni bir hizmet alanı (ör. özel BMS ve gömülü sistem tasarımı) açıldığında yeni bir grup eklemek yeterlidir.
 */
export const faqGroups: FaqGroup[] = [
  {
    id: "gunes-enerjisi",
    title: "Güneş enerjisi ve panel sistemleri",
    items: [
      {
        id: "on-off-hibrit",
        question: "On-grid, off-grid ve hibrit sistem arasındaki fark nedir?",
        answer:
          "On-grid sistem şebekeye bağlıdır ve bataryası yoktur; şebeke kesildiğinde güvenlik gereği üretimi durdurur. Off-grid sistem şebekeden bağımsızdır, üretilen enerji bataryada saklanır. Hibrit sistem ikisini birleştirir: şebekeye bağlı çalışır, bataryayı da yönetir ve kesintide kritik yükleri beslemeye devam eder.",
      },
      {
        id: "kac-panel",
        question: "Evim için kaç panel gerekir?",
        answer:
          "Başlangıç noktası yıllık elektrik tüketiminizdir (faturadaki kWh). İç Anadolu'da 1 kWp panel gücü yılda kabaca 1.400–1.600 kWh üretir; kesin değer çatı yönüne, eğime ve gölgeye göre değişir. Tüketiminizi bu değere bölmek kaba bir kWp ihtiyacı verir; panel adedi seçilen panelin gücüne göre hesaplanır. Sitedeki tüketim hesaplayıcısıyla ön tahmin alabilirsiniz.",
      },
      {
        id: "cati-yon-golge",
        question: "Çatı yönü ve gölge üretimi ne kadar etkiler?",
        answer:
          "Türkiye'de güneye bakan ve 25–35 derece eğimli yüzeyler en verimli sonucu verir; doğu-batı yönleri de kullanılabilir ancak üretim düşer. Bir panelin kısmen gölgelenmesi aynı dizideki diğer panelleri de etkileyebilir. Bu yüzden keşifte gölge yapan baca, ağaç ve binalar mutlaka değerlendirilir.",
      },
      {
        id: "sebeke-izin",
        question: "Şebekeye bağlı sistem için izin gerekir mi?",
        answer:
          "Şebekeye bağlanan sistemlerde bölgenizdeki elektrik dağıtım şirketine başvuru ve proje onayı gerekir. Kurallar ve limitler zaman içinde değiştiği için proje aşamasında güncel mevzuatı birlikte kontrol ederiz. Şebekeye bağlanmayan off-grid sistemlerde bu başvuru gerekmez.",
      },
      {
        id: "kesinti",
        question: "Güneş enerjisi sistemi elektrik kesintisinde çalışır mı?",
        answer:
          "Yalnızca paneller yetmez. Kesintide çalışmak için hibrit veya off-grid inverter, batarya ve uygun koruma şeması gerekir. Bataryasız on-grid sistemler şebeke düştüğünde güvenlik gereği üretimi durdurur.",
      },
      {
        id: "bag-evi",
        question: "Bağ evi veya şebekesiz bir yer için hangi sistem gerekir?",
        answer:
          "Genellikle güneş paneli, LiFePO₄ batarya ve off-grid inverterden oluşan bir sistem yeterlidir. Kullanılan cihazların gücü ve günlük çalışma süresi çıkarılır; batarya kapasitesi (kWh) ve inverter gücü (kW) buna göre seçilir. Hazır solar paket sistemler küçük yükler için hızlı bir başlangıç sunar.",
      },
      {
        id: "tarimsal-sulama",
        question: "Tarımsal sulama için güneş enerjisi uygun mu?",
        answer:
          "Evet. Pompa gücü ve kuyu derinliğine uygun sulama inverteri seçilir; panel gücü pompanın başlangıç ve çalışma gücüne göre boyutlanır. Sulama yalnızca gündüz yapılıyorsa çoğu zaman bataryaya gerek kalmaz.",
      },
      {
        id: "panel-omru",
        question: "Güneş panelleri ne kadar dayanır, bakım gerektirir mi?",
        answer:
          "Kaliteli paneller uzun yıllar çalışır; üreticiler ürün ve performans garantisini veri sayfasında belirtir. Bakım genellikle tozlu dönemlerde yüzeyin temizlenmesi ve bağlantıların yılda bir kontrol edilmesinden ibarettir. Temizlikte aşındırıcı malzeme ve basınçlı su kullanılmamalıdır.",
      },
      {
        id: "kurulum-suresi",
        question: "Kurulum ne kadar sürer?",
        answer:
          "Konut tipi bir sistemde saha kurulumu çoğunlukla birkaç gün sürer. Şebekeye bağlı sistemlerde dağıtım şirketinin başvuru ve kabul süreçleri ayrıca zaman alır. Kesin takvimi keşif sonrası teklifte bildiririz.",
      },
    ],
  },
  {
    id: "batarya",
    title: "Batarya ve enerji depolama",
    items: [
      {
        id: "lifepo4-neden",
        question: "LiFePO₄ batarya neden tercih edilir?",
        answer:
          "LiFePO₄ (lityum demir fosfat) kimyası ısıl açıdan kararlıdır ve kurşun asit akülere göre çok daha fazla şarj-deşarj döngüsüne dayanır. Kapasitesinin büyük kısmını kullanabilirsiniz ve ağırlığı daha düşüktür. Uzun ömür için yine de doğru BMS ve doğru şarj ayarları gerekir.",
      },
      {
        id: "kapasite-hesabi",
        question: "Batarya kapasitesini nasıl hesaplarım?",
        answer:
          "Her cihazın gücünü (W) günlük çalışma süresiyle (saat) çarpıp toplayın; sonuç günlük enerji ihtiyacınızdır (Wh). Bunu yedeklemek istediğiniz gün sayısıyla çarpın ve inverter kaybı için yaklaşık yüzde 10–15 pay ekleyin. Örneğin 48 V 100 Ah bir batarya yaklaşık 4,8 kWh enerji saklar.",
      },
      {
        id: "voltaj-secimi",
        question: "12 V, 24 V ve 48 V sistemlerden hangisini seçmeliyim?",
        answer:
          "Küçük karavan, tekne ve aydınlatma sistemlerinde 12 V yeterlidir. Güç arttıkça akım ve kablo kesiti büyüdüğü için birkaç kW ve üzeri sistemlerde 24 V veya 48 V tercih edilir. Konut tipi hibrit sistemlerin çoğu 48 V ile çalışır.",
      },
      {
        id: "aku-yerine-lityum",
        question: "Jel veya AGM akü yerine lityum batarya takılabilir mi?",
        answer:
          "Çoğu durumda evet. Şarj cihazının veya inverterin lityum şarj profilini desteklemesi, voltajın ve deşarj akımının uyumlu olması gerekir. Elektrikli motosiklet, engelli aracı ve golf arabası gibi araçlar için uyumlu paketler hazırlıyoruz; blogumuzdaki dönüşüm rehberinde ayrıntılar var.",
      },
      {
        id: "genisleme",
        question: "Bataryayı sonradan büyütebilir miyim?",
        answer:
          "Paralel bağlanabilen modüler bataryalarda kapasite sonradan artırılabilir. Eklenecek modüllerin aynı model ve yakın şarj seviyesinde olması önerilir. Genişleme ihtimali varsa bunu baştan inverter ve kablo seçiminde hesaba katarız.",
      },
      {
        id: "soguk-hava",
        question: "Lityum batarya soğukta şarj olur mu?",
        answer:
          "LiFePO₄ hücreler 0 °C'nin altında şarj edilmemelidir; deşarj daha düşük sıcaklıklarda da mümkündür. Soğuk bölgelerde ısıtıcılı batarya veya ısı yalıtımlı bir kurulum alanı seçilir. İyi bir BMS düşük sıcaklıkta şarjı otomatik olarak keser.",
      },
      {
        id: "bms",
        question: "BMS nedir, neden önemlidir?",
        answer:
          "Batarya yönetim sistemi (BMS) hücre voltajlarını, akımı ve sıcaklığı izler; aşırı şarj, derin deşarj, aşırı akım ve kısa devreye karşı bataryayı korur ve hücreleri dengeler. İnverterle haberleşen (CAN veya RS485) bir BMS, şarjın batarya durumuna göre yönetilmesini sağlar.",
      },
      {
        id: "ozel-paket",
        question: "Özel ölçüde batarya paketi yaptırabilir miyim?",
        answer:
          "Evet. Voltaj, kapasite, boyut ve konnektör ihtiyacınıza göre paket tasarlayıp üretiyoruz; hücre seçimi, nokta kaynak, BMS ve test aşamaları atölyemizde yapılır. Kişiye özel üretilen ürünlerde cayma hakkı yoktur; üretim hatasında yasal haklarınız geçerlidir.",
      },
      {
        id: "yenileme",
        question: "Eski bataryamı yeniletebilir miyim?",
        answer:
          "Kasası ve elektroniği uygun olan bataryalarda hücre değişimiyle yenileme yapılabilir. Robot süpürge, matkap, elektrikli bisiklet ve scooter bataryaları bu kapsamdadır. Önce bataryayı inceleyip yenilemenin mi yeni paketin mi daha mantıklı olduğunu söyleriz.",
      },
    ],
  },
  {
    id: "inverter",
    title: "İnverter",
    items: [
      {
        id: "inverter-gucu",
        question: "İnverter gücünü nasıl seçerim?",
        answer:
          "Aynı anda çalışacak cihazların toplam gücü inverterin sürekli gücünden düşük olmalıdır. Buzdolabı, pompa ve kompresör gibi motorlu cihazlar çalışırken birkaç kat fazla anlık güç çeker; inverterin tepe gücü bunu karşılamalıdır. Genellikle toplam yükün üzerine yüzde 20–30 pay bırakılır.",
      },
      {
        id: "tam-sinus",
        question: "Tam sinüs inverter neden önemlidir?",
        answer:
          "Tam sinüs inverterler şebekeye yakın kalitede gerilim üretir. Motorlu cihazlar, kombi, buzdolabı ve hassas elektronik cihazlar modifiye sinüs inverterlerde ısınabilir, gürültü yapabilir veya arızalanabilir. Konut ve iş yeri kullanımında tam sinüs önerilir.",
      },
      {
        id: "mevcut-invertere-batarya",
        question: "Mevcut inverterime lityum batarya ekleyebilir miyim?",
        answer:
          "İnverterin batarya giriş voltajı ve lityum şarj profili desteği uygunsa evet. Haberleşmeli kullanım için BMS'in inverterin desteklediği protokolle uyumlu olması gerekir. Model bilgisini paylaşırsanız uyumu kontrol ederiz.",
      },
      {
        id: "mppt-pwm",
        question: "MPPT ve PWM şarj kontrol cihazı arasındaki fark nedir?",
        answer:
          "MPPT cihazlar panelin en verimli çalışma noktasını takip eder ve özellikle panel voltajı batarya voltajından yüksekken daha fazla enerji toplar. PWM cihazlar daha basit ve ekonomiktir, küçük sistemler için uygundur. Birkaç yüz watt üzerindeki sistemlerde MPPT tercih edilir.",
      },
    ],
  },
  {
    id: "siparis-garanti",
    title: "Sipariş, teslimat ve garanti",
    items: [
      {
        id: "garanti",
        question: "Ürünlerin garanti süresi nedir?",
        answer:
          "Aksi belirtilmedikçe ürünlerimiz 2 yıl garantilidir. Bazı ürünlerde üreticinin daha uzun garantisi bulunur; bu durumda ürün sayfasında belirtilir.",
      },
      {
        id: "teslimat",
        question: "Siparişim ne zaman kargoya verilir?",
        answer:
          "Stokta bulunan standart ürünler en geç 3 iş günü içinde kargoya verilir. Ölçüye veya isteğe özel üretilen ürünlerin üretim ve teslim süresi sipariş onayında yazılı olarak bildirilir.",
      },
      {
        id: "iade",
        question: "İade ve cayma hakkı nasıl işler?",
        answer:
          "Standart ürünlerde teslimattan itibaren 14 gün içinde cayma hakkınızı kullanabilirsiniz. Ölçüye veya isteğe özel üretilen ürünlerde cayma hakkı yoktur. Kusurlu üründe yasal haklarınız saklıdır; ürün incelenir ve sorun doğrulanırsa onarım, değişim veya iade yapılır.",
      },
      {
        id: "kurulum-hizmeti",
        question: "Kurulum hizmeti veriyor musunuz?",
        answer:
          "Evet. Keşif, sistem tasarımı, kurulum ve devreye alma hizmeti veriyoruz; Kayseri merkezli çalışıp Türkiye genelinde proje yürütüyoruz. Yalnızca ürün satın alıp kendi elektrikçinizle kurmak isterseniz bağlantı şemasıyla yardımcı oluruz.",
      },
      {
        id: "teklif",
        question: "Teklif nasıl alabilirim?",
        answer:
          "WhatsApp, telefon veya e-posta ile kullanım amacınızı, cihaz listenizi ve kurulum yerini paylaşmanız yeterli. İhtiyaca göre sistem önerisi ve fiyat teklifi hazırlarız; gerekirse saha keşfi yaparız.",
      },
    ],
  },
];

export const faqStoreLinks = {
  delivery: `${storeBaseUrl}/teslimat-ve-iade`,
} as const;
