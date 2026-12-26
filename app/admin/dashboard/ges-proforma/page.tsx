import { ProformaEditor } from "@/components/ges-proforma/proforma-editor";
import { loadCatalog, loadProformaNo } from "@/lib/ges-proforma/db";
import { fetchUsdRate } from "@/lib/ges-proforma/exchange-rate";

export const dynamic = "force-dynamic";

export default async function AdminGesProformaPage() {
  const [tcmb, proformaNo, catalog] = await Promise.all([
    fetchUsdRate(),
    loadProformaNo(),
    loadCatalog(),
  ]);
  const today = new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="flex flex-1 flex-col p-6 sm:p-8 print:p-0">
      <header className="border-b border-stone-200/90 pb-6 print:hidden">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-stone-900">
          GES proforma
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Ürün tablosunu doldurun, fiyat teklif formu otomatik hazırlansın.
        </p>
      </header>
      <div className="mt-6 print:mt-0">
        <ProformaEditor tcmb={tcmb} today={today} initialNo={proformaNo} catalog={catalog} />
      </div>
    </div>
  );
}
