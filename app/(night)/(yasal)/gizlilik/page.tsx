import type { Metadata } from "next";

import { company } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Gizlilik ve KVKK aydınlatma metni",
  alternates: { canonical: "/gizlilik" },
};

export default function PrivacyPage() {
  return (
    <>
      <h1>Gizlilik ve KVKK aydınlatma metni</h1>
      <p>Veri sorumlusu: {company.legalName}, {company.address}. MERSİS: {company.mersis}.</p>
      <h2>Hangi verileri işliyoruz</h2>
      <p>Bize telefon, WhatsApp veya e-posta ile yazdığınızda adınızı, iletişim bilgilerinizi ve mesajınızın içeriğini işleriz. Siteyi ziyaret ettiğinizde barındırma altyapısı IP adresi ve tarayıcı bilgisi gibi teknik kayıtlar tutar.</p>
      <h2>Amaç ve hukuki sebep</h2>
      <p>Talebinizi yanıtlamak, teklif hazırlamak ve sözleşmeyi kurup yerine getirmek (KVKK md. 5/2-c); yasal yükümlülüklerimizi yerine getirmek (md. 5/2-ç); sitenin güvenliğini sağlamak (md. 5/2-f).</p>
      <h2>Aktarım</h2>
      <p>Veriler, hizmetin yürütülmesi için kullandığımız barındırma, veritabanı ve iletişim hizmeti sağlayıcılarıyla (bir kısmı yurt dışındadır) ve yasal olarak yetkili kurumlarla paylaşılabilir.</p>
      <h2>Çerezler</h2>
      <p>Bu sitede reklam veya analiz çerezi kullanılmaz. Yalnızca yönetici girişi için zorunlu çerez bulunur. Mağaza sitemizin çerez uygulaması mağazadaki Çerez Politikası sayfasında açıklanır.</p>
      <h2>Haklarınız</h2>
      <p>KVKK md. 11 kapsamındaki haklarınızı (bilgi alma, düzeltme, silme, itiraz vb.) {company.email} adresine veya {company.kep} KEP adresine başvurarak kullanabilirsiniz.</p>
    </>
  );
}
