import type { Metadata } from "next";

import { company, contactHref } from "@/lib/constants";

export const metadata: Metadata = {
  title: "İletişim ve şirket bilgileri",
  alternates: { canonical: "/iletisim" },
};

export default function ContactPage() {
  return (
    <>
      <h1>İletişim ve şirket bilgileri</h1>
      <p><strong>Ticaret unvanı:</strong> {company.legalName}</p>
      <p><strong>MERSİS numarası:</strong> {company.mersis}</p>
      <p><strong>Merkez adresi:</strong> {company.address}</p>
      <p><strong>Telefon:</strong> <a href="tel:+905520089637">{company.phone}</a></p>
      <p><strong>E-posta:</strong> <a href={`mailto:${company.email}`}>{company.email}</a></p>
      <p><strong>KEP adresi:</strong> {company.kep}</p>
      <p><a href={contactHref}>WhatsApp ile yazın</a></p>
    </>
  );
}
