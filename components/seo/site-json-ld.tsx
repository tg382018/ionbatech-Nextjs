import { FAQJsonLd, OrganizationJsonLd } from "next-seo";

import { company, faqSection } from "@/lib/constants";
import { siteDescription, siteUrl } from "@/lib/seo";

export function SiteJsonLd() {
  const description = siteDescription;

  const faqQuestions = faqSection.items.map((item) => ({
    question: item.question,
    answer: item.answer,
  }));

  return (
    <>
      <OrganizationJsonLd
        type="Organization"
        name="IonBATech"
        url={siteUrl}
        description={description}
        legalName={company.legalName}
        email={company.email}
        telephone="+905520089637"
        address={{
          "@type": "PostalAddress",
          streetAddress: "Mevlana Mah. Şehit Fatih Duman Sk. No:34B",
          addressLocality: "Talas",
          addressRegion: "Kayseri",
          postalCode: "38280",
          addressCountry: "TR",
        }}
        scriptKey="ionbatech-organization"
      />
      <FAQJsonLd
        questions={faqQuestions}
        scriptKey="ionbatech-faq"
      />
    </>
  );
}
