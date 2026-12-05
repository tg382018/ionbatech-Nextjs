import Link from "next/link";

import { BatteryPackCalculator } from "@/components/battery-pack/battery-pack-calculator";
import { loadPackSettings } from "@/lib/battery-pack/settings-db";

export const dynamic = "force-dynamic";

export default async function AdminHesaplayiciPage() {
  const { settings } = await loadPackSettings();

  return (
    <div className="flex flex-1 flex-col p-6 sm:p-8">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200/90 pb-6">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-stone-900">
            Batarya hesaplayıcı
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Dizilim, yerleşim, net ölçü, ağırlık, maliyet ve satış fiyatı.
          </p>
        </div>
        <Link
          href="/admin/dashboard/hesaplayici/ayarlar"
          className="text-sm font-medium text-[#126458] hover:underline"
        >
          Fiyat ve katsayıları düzenle
        </Link>
      </header>
      <div className="mt-6 max-w-5xl">
        <BatteryPackCalculator settings={settings} />
      </div>
    </div>
  );
}
