import type { Metadata } from "next";

import { company } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Gizlilik ve KVKK aydınlatma metni",
  description:
    "IonBATech gizlilik ve KVKK aydınlatma metni: hangi kişisel verileri hangi amaçla işlediğimiz, kimlerle paylaştığımız, çerezler ve Google Analytics onayı ile başvuru haklarınız.",
  alternates: { canonical: "/gizlilik" },
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Gizlilik ve KVKK aydınlatma metni</h1>
      <p>Son güncelleme: Aralık 2026</p>
      <p>Veri sorumlusu: {company.legalName}, {company.address}. MERSİS: {company.mersis}.</p>
      <h2>Hangi verileri işliyoruz</h2>
      <p>Bize telefon, WhatsApp veya e-posta ile yazdığınızda adınızı, iletişim bilgilerinizi ve mesajınızın içeriğini işleriz. Siteyi ziyaret ettiğinizde barındırma altyapısı IP adresi ve tarayıcı bilgisi gibi teknik kayıtlar tutar.</p>
      <h2>Amaç ve hukuki sebep</h2>
      <p>Talebinizi yanıtlamak, teklif hazırlamak ve sözleşmeyi kurup yerine getirmek (KVKK md. 5/2-c); yasal yükümlülüklerimizi yerine getirmek (md. 5/2-ç); sitenin güvenliğini sağlamak (md. 5/2-f).</p>
      <h2>Aktarım</h2>
      <p>Veriler, hizmetin yürütülmesi için kullandığımız barındırma, veritabanı, analitik ve iletişim hizmeti sağlayıcılarıyla (bir kısmı yurt dışındadır) ve yasal olarak yetkili kurumlarla paylaşılabilir.</p>
      <h2>Çerezler</h2>
      <p>Bu sitede reklam çerezi kullanılmaz. Yönetici girişi için zorunlu bir çerez bulunur.</p>
      <p>Ziyaret istatistiklerini ölçmek için Google Analytics kullanırız; bu araç yalnızca çerez penceresinde &quot;Kabul et&quot; derseniz yüklenir ve tarayıcınıza analitik çerezleri (_ga ile başlayan) yazar. Hangi sayfaların ziyaret edildiği, yaklaşık konum, cihaz ve tarayıcı türü gibi bilgiler Google LLC tarafından yurt dışındaki sunucularda işlenir. Hukuki sebebi açık rızanızdır (KVKK md. 5/1). Onayınızı istediğiniz zaman alt bilgideki &quot;Çerez tercihleri&quot; bağlantısından geri alabilirsiniz.</p>
      <p>Mağaza sitemizin çerez uygulaması mağazadaki <a href="https://market.ionbatech.com/cerez-politikasi">Çerez Politikası</a> sayfasında açıklanır.</p>
      <h2>Haklarınız</h2>
      <p>KVKK md. 11 kapsamındaki haklarınızı (bilgi alma, düzeltme, silme, itiraz vb.) {company.email} adresine veya {company.kep} KEP adresine başvurarak kullanabilirsiniz.</p>
    </>
  );
}
