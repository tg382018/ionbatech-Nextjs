import { BatteryPackCalculator } from "@/components/battery-pack/battery-pack-calculator";

export default function AdminHesaplayiciPage() {
  return (
    <div className="flex flex-1 flex-col p-6 sm:p-8">
      <header className="border-b border-stone-200/90 pb-6">
        <h1 className="font-heading text-2xl font-bold tracking-tight text-stone-900">
          Batarya hesaplayıcı
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Hücre, gerilim ve kapasiteye göre dizilim, yerleşim ve net ölçü.
        </p>
      </header>
      <div className="mt-6 max-w-5xl">
        <BatteryPackCalculator />
      </div>
    </div>
  );
}
