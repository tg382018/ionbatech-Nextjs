"use client";

import { RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";

import { buttonClass, Card, NumField } from "@/components/ges-proforma/fields";
import type { UsdRate } from "@/lib/ges-proforma/exchange-rate";
import { cn } from "@/lib/utils";

export function RateCard({
  tcmb,
  manualRate,
  onChange,
}: {
  tcmb: UsdRate | null;
  manualRate: number | null;
  onChange: (n: number | null) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <Card title="Dolar kuru">
      <div className="flex flex-wrap items-center gap-2">
        <NumField
          label="Dolar kuru"
          value={manualRate ?? tcmb?.value ?? 0}
          onChange={onChange}
          grouped={false}
          blankZero
          className="w-28"
        />
        <button
          type="button"
          disabled={pending}
          onClick={() => {
            onChange(null);
            startTransition(() => router.refresh());
          }}
          className={buttonClass}
        >
          <RefreshCw className={cn("size-4", pending && "animate-spin")} aria-hidden />
          Güncel kuru al
        </button>
      </div>
      <p className={cn("mt-2 text-xs", tcmb ? "text-stone-500" : "text-red-700")}>
        {manualRate !== null
          ? "Elle girilen kur kullanılıyor. "
          : ""}
        {tcmb
          ? `TCMB efektif satış, ${tcmb.date}: ${tcmb.value.toLocaleString("tr-TR", { maximumFractionDigits: 4 })}`
          : "TCMB kuru alınamadı. Kuru elle girin veya yeniden deneyin."}
      </p>
    </Card>
  );
}
