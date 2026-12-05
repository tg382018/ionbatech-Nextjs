import Link from "next/link";

import { PackSettingsForm } from "@/components/battery-pack/pack-settings-form";
import { loadPackSettings } from "@/lib/battery-pack/settings-db";

export const dynamic = "force-dynamic";

export default async function AdminHesaplayiciAyarlarPage() {
  const { settings, fromDb, error } = await loadPackSettings();

  return (
    <div className="flex flex-1 flex-col p-6 sm:p-8">
      <header className="border-b border-stone-200/90 pb-6">
        <Link
          href="/admin/dashboard/hesaplayici"
          className="text-sm font-medium text-[#126458] hover:underline"
        >
          Hesaplayıcıya dön
        </Link>
        <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-stone-900">
          Fiyat ve katsayılar
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Birim fiyatlar, reçete kalemleri ve ölçü değerleri. Kaydettiğiniz
          değerler hesaplayıcıda hemen kullanılır.
        </p>
      </header>
      <div className="mt-6 max-w-5xl">
        <PackSettingsForm initial={settings} fromDb={fromDb} loadError={error} />
      </div>
    </div>
  );
}
