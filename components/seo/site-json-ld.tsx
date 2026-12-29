import { company, googleMapsUrl, logoSrc, openingHours, sameAsLinks, storeBaseUrl } from "@/lib/constants";
import { siteDescription, siteUrl } from "@/lib/seo";

export const organizationId = `${siteUrl}/#organization`;

/** JSON-LD'yi güvenli biçimde sayfaya yazar (`<` karakteri kaçırılır). */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

/** Her sayfada: şirket kimliği ve site. Mağaza aynı kuruluşun parçası olarak bağlanır. */
export function SiteJsonLd() {
  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": ["Organization", "LocalBusiness"],
            "@id": organizationId,
            name: "IonBATech",
            alternateName: ["İonBATech", "Ionbatech Enerji"],
            legalName: company.legalName,
            url: siteUrl,
            logo: `${siteUrl}${logoSrc}`,
            description: siteDescription,
            email: company.email,
            telephone: "+905520089637",
            address: {
              "@type": "PostalAddress",
              streetAddress: "Mevlana Mah. Şehit Fatih Duman Sk. No:34B",
              addressLocality: "Talas",
              addressRegion: "Kayseri",
              postalCode: "38280",
              addressCountry: "TR",
            },
            hasMap: googleMapsUrl,
            image: `${siteUrl}/opengraph-image`,
            openingHoursSpecification: {
              "@type": "OpeningHoursSpecification",
              dayOfWeek: [...openingHours.days],
              opens: openingHours.opens,
              closes: openingHours.closes,
            },
            areaServed: { "@type": "Country", name: "Türkiye" },
            knowsAbout: [
              "LiFePO4 batarya",
              "Enerji depolama sistemleri",
              "Batarya yönetim sistemi (BMS)",
              "Güneş enerjisi sistemleri",
              "Hibrit ve off-grid inverter",
              "Tarımsal solar sulama",
              "Elektrikli araç şarj istasyonları",
              "Özel batarya paketi üretimi",
            ],
            contactPoint: {
              "@type": "ContactPoint",
              contactType: "customer service",
              telephone: "+905520089637",
              email: company.email,
              availableLanguage: ["tr"],
            },
            sameAs: [...sameAsLinks],
          },
          {
            "@type": "WebSite",
            "@id": `${siteUrl}/#website`,
            url: siteUrl,
            name: "IonBATech",
            inLanguage: "tr-TR",
            publisher: { "@id": organizationId },
          },
          {
            "@type": "OnlineStore",
            "@id": `${storeBaseUrl}/#store`,
            name: "IonBATech Mağaza",
            url: storeBaseUrl,
            parentOrganization: { "@id": organizationId },
          },
        ],
      }}
    />
  );
}
