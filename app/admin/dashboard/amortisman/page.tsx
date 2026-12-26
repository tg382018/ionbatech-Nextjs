import { PaybackTable } from "@/components/ges-proforma/payback-table";
import { fetchUsdRate } from "@/lib/ges-proforma/exchange-rate";

export const dynamic = "force-dynamic";

export default async function AdminAmortismanPage() {
  const tcmb = await fetchUsdRate();

  return (
    <div className="flex flex-1 flex-col p-6 sm:p-8">
      <header className="border-b border-stone-200/90 pb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-stone-900">
          Yıllık fatura ve amortisman
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Yatırım bedeli GES proformadaki satış tutarından gelir.
        </p>
      </header>
      <div className="mt-6 max-w-6xl">
        <PaybackTable tcmb={tcmb} />
      </div>
    </div>
  );
}
