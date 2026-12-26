"use client";

import Link from "next/link";

import { Card, inputClass, NumField } from "@/components/ges-proforma/fields";
import { calcPayback, calcTotals, type PaymentKey } from "@/lib/ges-proforma/calc";
import { useProformaDraft } from "@/lib/ges-proforma/draft";
import type { UsdRate } from "@/lib/ges-proforma/exchange-rate";
import { tl } from "@/lib/ges-proforma/format";
import { cn } from "@/lib/utils";

const cell = "whitespace-nowrap border border-stone-200 px-3 py-2 text-right";

export function PaybackTable({ tcmb }: { tcmb: UsdRate | null }) {
  const [draft, update] = useProformaDraft();
  const rate = draft.manualRate ?? tcmb?.value ?? 0;
  const { payments } = calcTotals(draft.items, draft.vat, rate, draft.paymentFactors);
  const investment = payments.find((p) => p.key === draft.payment)?.try ?? 0;
  const { yearlyBill, scenarios } = calcPayback(draft.monthlyBill, investment);

  return (
    <div className="space-y-5">
      <Card title="Yatırım ve fatura">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-stone-600">Ödeme şekli</span>
            <select
              value={draft.payment}
              onChange={(e) =>
                update((d) => ({ ...d, payment: e.target.value as PaymentKey }))
              }
              className={inputClass}
            >
              {payments.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}: {tl(p.try)}
                </option>
              ))}
            </select>
          </label>
          <div>
            <p className="mb-1 text-xs font-medium text-stone-600">Yatırım Bedeli</p>
            <p className="text-xl font-semibold tabular-nums text-stone-900">{tl(investment)}</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-stone-600">Aylık Fatura (₺)</span>
            <NumField
              label="Aylık fatura"
              blankZero
              value={draft.monthlyBill}
              onChange={(monthlyBill) => update((d) => ({ ...d, monthlyBill }))}
            />
          </label>
          <div>
            <p className="mb-1 text-xs font-medium text-stone-600">Yıllık Fatura</p>
            <p className="text-xl font-semibold tabular-nums text-stone-900">{tl(yearlyBill)}</p>
          </div>
        </div>
        {investment <= 0 ? (
          <p className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Yatırım bedeli henüz yok.{" "}
            <Link href="/admin/dashboard/ges-proforma" className="font-medium underline">
              GES proforma
            </Link>{" "}
            sayfasında ürün fiyatlarını ve dolar kurunu doldurun.
          </p>
        ) : null}
      </Card>

      <Card
        title="Yıllara göre toplam fatura"
        description="Sütunlar, elektrik faturasının her yıl ne kadar arttığını gösterir."
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm tabular-nums">
            <thead>
              <tr className="bg-stone-50">
                <th className={cn(cell, "text-left")}>Yıl</th>
                {scenarios.map((s) => (
                  <th key={s.increase} className={cell}>%{s.increase} Artış</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {scenarios[0].cells.map((_, i) => (
                <tr key={i}>
                  <th scope="row" className={cn(cell, "text-left font-medium")}>{i + 1}. Yıl</th>
                  {scenarios.map((s) => (
                    <td
                      key={s.increase}
                      className={cn(cell, s.cells[i].paidBack && "bg-[#92D050] font-semibold text-stone-900")}
                    >
                      {tl(s.cells[i].amount)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-stone-50 font-semibold">
                <th scope="row" className={cn(cell, "text-left")}>Amorti yılı</th>
                {scenarios.map((s) => (
                  <td key={s.increase} className={cell}>
                    {s.paybackYear ? `${s.paybackYear}. yıl` : "10 yıldan uzun"}
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-3 flex items-center gap-2 text-sm text-stone-600">
          <span className="size-4 shrink-0 rounded-sm bg-[#92D050]" aria-hidden />
          Yeşil: yatırım kendini amorti etti, kâra geçildi.
        </p>
      </Card>
    </div>
  );
}
