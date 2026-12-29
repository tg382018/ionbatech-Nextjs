import type { Metadata } from "next";

import {
  company,
  contactHref,
  googleMapsEmbedUrl,
  googleMapsUrl,
  googleReviewsUrl,
  googleWriteReviewUrl,
  instagramUrl,
  openingHours,
  storeBaseUrl,
} from "@/lib/constants";

const description =
  "IonBATech iletişim bilgileri: Talas/Kayseri adresi, telefon ve WhatsApp hattı, e-posta, çalışma saatleri, harita ve Google yorumları. Batarya, inverter ve güneş enerjisi için bize ulaşın.";

export const metadata: Metadata = {
  title: "İletişim: Adres, Telefon ve Çalışma Saatleri",
  description,
  alternates: { canonical: "/iletisim" },
  openGraph: {
    title: "IonBATech iletişim",
    description,
    url: "/iletisim",
    images: "/opengraph-image",
  },
};

export default function ContactPage() {
  return (
    <>
      <h1>İletişim</h1>
      <p>
        Batarya, inverter, güneş enerjisi paketi veya özel batarya projesi için bize telefonla, WhatsApp&apos;tan ya da
        e-postayla ulaşabilirsiniz. Teklif isterken kullanım alanını, gerilim ve kapasite ihtiyacını, varsa mevcut
        cihazların modelini yazmanız daha hızlı ve doğru yanıt vermemizi sağlar.
      </p>

      <h2>Bize ulaşın</h2>
      <p><strong>Telefon:</strong> <a href="tel:+905520089637">{company.phone}</a></p>
      <p><strong>WhatsApp:</strong> <a href={contactHref}>{company.phone} numarasına yazın</a></p>
      <p><strong>E-posta:</strong> <a href={`mailto:${company.email}`}>{company.email}</a></p>
      <p><strong>Çalışma saatleri:</strong> {openingHours.text}</p>
      <p>
        Çalışma saatleri dışında gelen mesajları ilk iş günü yanıtlarız. Siparişlerinizle ilgili sorular için sipariş
        numaranızı yazmayı unutmayın.
      </p>

      <h2>Adres ve yol tarifi</h2>
      <p>{company.address}</p>
      <p>
        Ziyarete gelmeden önce aramanızı öneririz; böylece ilgilendiğiniz ürün veya proje için doğru kişi sizi
        karşılar. <a href={googleMapsUrl} target="_blank" rel="noopener">Google Haritalar&apos;da aç</a>
      </p>
      <div className="mt-4 overflow-hidden rounded-lg border border-white/10">
        <iframe
          title="IonBATech konumu"
          src={googleMapsEmbedUrl}
          className="h-72 w-full"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>

      <h2>Müşteri yorumları</h2>
      <p>
        Bizimle çalışan müşterilerimizin Google&apos;daki değerlendirmelerini okuyabilir, siz de deneyiminizi
        paylaşabilirsiniz.
      </p>
      <p>
        <a href={googleReviewsUrl} target="_blank" rel="noopener">Google yorumlarını okuyun</a>
        {" · "}
        <a href={googleWriteReviewUrl} target="_blank" rel="noopener">Yorum yazın</a>
      </p>

      <h2>Mağaza ve sipariş</h2>
      <p>
        Ürünlerimizi <a href={storeBaseUrl}>market.ionbatech.com</a> adresindeki mağazamızdan sipariş edebilirsiniz.
        Teslimat, iade ve garanti koşulları <a href={`${storeBaseUrl}/teslimat-ve-iade`}>Teslimat ve iade</a>{" "}
        sayfasında, sipariş durumu <a href={`${storeBaseUrl}/siparis-takip`}>Sipariş takip</a> sayfasındadır.
      </p>

      <h2>Sosyal medya</h2>
      <p><a href={instagramUrl} rel="me noopener">Instagram: @ionbatech</a></p>

      <h2>Şirket bilgileri</h2>
      <p><strong>Ticaret unvanı:</strong> {company.legalName}</p>
      <p><strong>MERSİS numarası:</strong> {company.mersis}</p>
      <p><strong>Merkez adresi:</strong> {company.address}</p>
      <p><strong>KEP adresi:</strong> {company.kep}</p>
    </>
  );
}
