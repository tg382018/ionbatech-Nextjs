"use client";

import { Eraser, FilePlus2, ListPlus, Printer, RotateCcw, Search } from "lucide-react";
import { useState, useTransition } from "react";

import {
  incrementProformaNoAction,
  setProformaNoAction,
} from "@/app/admin/dashboard/ges-proforma/actions";
import { CatalogDialog } from "@/components/ges-proforma/catalog-dialog";
import {
  buttonClass,
  Card,
  inputClass,
  NumField,
  orangeClass,
} from "@/components/ges-proforma/fields";
import { OfferForm } from "@/components/ges-proforma/offer-form";
import { ProformaNoControl } from "@/components/ges-proforma/proforma-no-control";
import { RateCard } from "@/components/ges-proforma/rate-card";
import {
  AC_CABLE_PRICES,
  calcKit,
  calcTotals,
  type AcCableType,
  type KitInput,
  type PaymentKey,
  type ProformaItem,
} from "@/lib/ges-proforma/calc";
import { fold, type CatalogItem } from "@/lib/ges-proforma/catalog";
import {
  DEFAULT_DRAFT,
  emptyItem,
  placeItem,
  setPanelCount,
  useProformaDraft,
  type ProformaDraft,
} from "@/lib/ges-proforma/draft";
import type { UsdRate } from "@/lib/ges-proforma/exchange-rate";
import { fmt, tl, usd } from "@/lib/ges-proforma/format";
import { formatProformaNo, type ProformaNo } from "@/lib/ges-proforma/proforma-no";
import { cn } from "@/lib/utils";

const th = "px-1.5 py-2 text-left text-xs font-medium text-stone-500";
const td = "px-1.5 py-1 align-top";
const iconButton =
  "inline-flex size-9 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900";

function Labeled({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-xs font-medium text-stone-600">{label}</span>
      {children}
    </label>
  );
}

export function ProformaEditor({
  tcmb,
  today,
  initialNo,
  catalog,
}: {
  tcmb: UsdRate | null;
  today: string;
  initialNo: ProformaNo | null;
  catalog: CatalogItem[] | null;
}) {
  const [proformaNo, setProformaNo] = useState(initialNo);
  const [noError, setNoError] = useState<string | null>(null);
  const [noPending, startNo] = useTransition();
  /** Listeden seçim: "new" boş satıra ekler, sayı o satırı değiştirir. */
  const [picking, setPicking] = useState<"new" | number | null>(null);
  const [draft, update] = useProformaDraft();
  const { kit, items } = draft;
  const rate = draft.manualRate ?? tcmb?.value ?? 0;
  const kitResult = calcKit(kit);
  const totals = calcTotals(items, draft.vat, rate, draft.paymentFactors);

  const patch = (p: Partial<ProformaDraft>) => update((d) => ({ ...d, ...p }));
  const setKit = (p: Partial<KitInput>) => update((d) => ({ ...d, kit: { ...d.kit, ...p } }));
  const setItem = (i: number, p: Partial<ProformaItem>) =>
    update((d) => ({
      ...d,
      items: d.items.map((it, j) => (j === i ? { ...it, ...p } : it)),
    }));
  const setCustomer = (p: Partial<ProformaDraft["customer"]>) =>
    update((d) => ({ ...d, customer: { ...d.customer, ...p } }));
  const setBank = (p: Partial<ProformaDraft["bank"]>) =>
    update((d) => ({ ...d, bank: { ...d.bank, ...p } }));

  function changeNo(action: () => ReturnType<typeof incrementProformaNoAction>) {
    setNoError(null);
    return new Promise<boolean>((resolve) => {
      startNo(async () => {
        try {
          const res = await action();
          if (res.ok) setProformaNo(res.value);
          else setNoError(res.error);
          resolve(res.ok);
        } catch {
          setNoError("Sunucuya ulaşılamadı. Yeniden deneyin.");
          resolve(false);
        }
      });
    });
  }

  const setFactor = (key: Exclude<PaymentKey, "cash">, factor: number) =>
    update((d) => ({ ...d, paymentFactors: { ...d.paymentFactors, [key]: factor } }));

  function newProforma() {
    if (!confirm("Sıradaki numarayla yeni proforma açılsın mı? Müşteri bilgileri temizlenir, ürünler kalır.")) return;
    void changeNo(incrementProformaNoAction).then((ok) => {
      if (ok) patch({ customer: DEFAULT_DRAFT.customer });
    });
  }

  function resetTemplate() {
    if (!confirm("Ürün tablosu ve malzeme hesabı başlangıç haline dönsün mü? Girdiğiniz fiyatlar silinir.")) return;
    patch({ kit: DEFAULT_DRAFT.kit, items: DEFAULT_DRAFT.items, margin: DEFAULT_DRAFT.margin });
  }

  const kitNumber = (key: keyof KitInput, label: string) => (
    <NumField
      label={label}
      integer
      value={kit[key] as number}
      onChange={(n) =>
        key === "panels" ? update((d) => setPanelCount(d, n)) : setKit({ [key]: n })
      }
      className={orangeClass}
    />
  );
  const yesNo = (key: "upgrade" | "board", label: string) => (
    <select
      aria-label={label}
      value={kit[key] ? "Var" : "Yok"}
      onChange={(e) => setKit({ [key]: e.target.value === "Var" })}
      className={cn(inputClass, orangeClass, "px-1")}
    >
      <option>Var</option>
      <option>Yok</option>
    </select>
  );
  /** Miktarı veya birimi elle girilen malzeme satırları. */
  const kitQtyField: Record<string, React.ReactNode> = {
    upgrade: yesNo("upgrade", "Yükseltme"),
    surge: kitNumber("surgeArresters", "Parafudr miktarı"),
    duct: kitNumber("ductMeters", "Kablo kanalı metre"),
    board: yesNo("board", "Pano"),
    ac: kitNumber("acMeters", "AC kablo metre"),
  };

  /** Malzeme ve montaj satırları için soldaki hesaptan gelen fiyat. */
  const suggestedPrice = (name: string) => {
    const n = fold(name);
    if (n.includes("kurulum malzeme")) return Math.round(kitResult.total * 100) / 100;
    if (n.includes("montaj hizmet")) return Math.round(kitResult.installation * 100) / 100;
    return null;
  };

  return (
    <div className="space-y-5 print:space-y-0">
      <div className="space-y-5 print:hidden">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={newProforma} disabled={noPending} className={cn(buttonClass, "disabled:opacity-50")}>
            <FilePlus2 className="size-4" aria-hidden />
            Yeni proforma
          </button>
          <button type="button" onClick={resetTemplate} className={buttonClass}>
            <RotateCcw className="size-4" aria-hidden />
            Tabloyu sıfırla
          </button>
        </div>

        <div className="grid items-start gap-5 2xl:grid-cols-[26rem_minmax(0,1fr)]">
          <div className="min-w-0 space-y-5">
            <RateCard
              tcmb={tcmb}
              manualRate={draft.manualRate}
              onChange={(manualRate) => patch({ manualRate })}
            />
            <Card title="Malzeme hesabı" description="Turuncu alanları siz girersiniz, gerisi hesaplanır.">
              <div className="grid grid-cols-2 gap-3">
                <Labeled label="Panel Sayısı">{kitNumber("panels", "Panel Sayısı")}</Labeled>
                <Labeled label="MPPT Sayısı">{kitNumber("mppt", "MPPT Sayısı")}</Labeled>
                <Labeled label="Panel Sıra Sayısı">
                  {kitNumber("panelRows", "Panel Sıra Sayısı")}
                </Labeled>
                <Labeled label="Batarya Ad">{kitNumber("batteries", "Batarya Ad")}</Labeled>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200">
                      <th className={th}>Malzeme</th>
                      <th className={cn(th, "w-20")}>Miktar</th>
                      <th className={th}>Birim</th>
                      <th className={cn(th, "text-right")}>Fiyat</th>
                      <th className={cn(th, "text-right")}>Toplam</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {kitResult.lines.map((l) => (
                      <tr key={l.key} className="border-b border-stone-100">
                        <td className={cn(td, "align-middle")}>{l.label}</td>
                        <td className={cn(td, "align-middle")}>
                          {kitQtyField[l.key] ?? l.qty.toLocaleString("tr-TR")}
                        </td>
                        <td className={cn(td, "align-middle")}>
                          {l.key === "ac" ? (
                            <select
                              aria-label="AC kablo kesiti"
                              value={kit.acType}
                              onChange={(e) => setKit({ acType: e.target.value as AcCableType })}
                              className={cn(inputClass, orangeClass, "w-20 px-0.5")}
                            >
                              {Object.keys(AC_CABLE_PRICES).map((t) => (
                                <option key={t}>{t}</option>
                              ))}
                            </select>
                          ) : (
                            l.unit
                          )}
                        </td>
                        <td className={cn(td, "text-right align-middle")}>{fmt(l.price)}</td>
                        <td className={cn(td, "text-right align-middle")}>{fmt(l.total)}</td>
                      </tr>
                    ))}
                    <tr className="border-b border-stone-200">
                      <td className={td} colSpan={4}>Fire (%10)</td>
                      <td className={cn(td, "text-right")}>{fmt(kitResult.waste)}</td>
                    </tr>
                    <tr className="font-semibold">
                      <td className={td} colSpan={3}>Genel Toplam</td>
                      <td colSpan={2} className={cn(td, "whitespace-nowrap text-right")}>{usd(kitResult.total)}</td>
                    </tr>
                    <tr className="font-semibold">
                      <td className={td} colSpan={3}>Montaj Hizmeti</td>
                      <td colSpan={2} className={cn(td, "whitespace-nowrap text-right")}>{usd(kitResult.installation)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-stone-500">
                Nakliye için referans: şehir içi $ 100, şehir dışı $ 300.
              </p>
            </Card>
          </div>

          <div className="min-w-0 space-y-5">
            <Card title="Ürün tablosu" description="Birim fiyat KDV hariç maliyettir, dolar olarak girilir.">
              <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                <div className="w-36">
                <Labeled label="Kar oranı (tüm satırlar)">
                  <NumField
                    label="Kar oranı, tüm satırlar"
                    grouped={false}
                    value={draft.margin}
                    onChange={(margin) =>
                      update((d) => ({
                        ...d,
                        margin,
                        items: d.items.map((it) => ({ ...it, margin })),
                      }))
                    }
                  />
                </Labeled>
                </div>
                <button type="button" onClick={() => setPicking("new")} className={buttonClass}>
                  <ListPlus className="size-4" aria-hidden />
                  Listeden ürün ekle
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[52rem] text-sm">
                  <thead>
                    <tr className="border-b border-stone-200">
                      <th className={cn(th, "w-7")}>#</th>
                      <th className={th}>Ürün Adı</th>
                      <th className={cn(th, "w-20")}>Miktar</th>
                      <th className={cn(th, "w-20")}>Kar</th>
                      <th className={cn(th, "w-20")}>Birim</th>
                      <th className={cn(th, "w-36")}>Birim Fiyat (KDV Hariç)</th>
                      <th className={cn(th, "w-28 text-right")}>Toplam Fiyat</th>
                      <th className={cn(th, "w-20")}><span className="sr-only">İşlemler</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item, i) => {
                      const suggested = suggestedPrice(item.name);
                      return (
                      <tr key={i} className="border-b border-stone-100">
                        <td className={cn(td, "pt-3 text-stone-500")}>{i + 1}</td>
                        <td className={td}>
                          <input
                            aria-label={`${i + 1}. ürün adı`}
                            value={item.name}
                            onChange={(e) => setItem(i, { name: e.target.value })}
                            className={inputClass}
                          />
                        </td>
                        <td className={td}>
                          <NumField
                            label={`${i + 1}. ürün miktarı`}
                            value={item.qty}
                            onChange={(qty) => setItem(i, { qty })}
                          />
                        </td>
                        <td className={td}>
                          <NumField
                            label={`${i + 1}. ürün kar oranı`}
                            grouped={false}
                            value={item.margin}
                            onChange={(margin) => setItem(i, { margin })}
                          />
                        </td>
                        <td className={td}>
                          <input
                            aria-label={`${i + 1}. ürün birimi`}
                            value={item.unit}
                            onChange={(e) => setItem(i, { unit: e.target.value })}
                            className={inputClass}
                          />
                        </td>
                        <td className={td}>
                          <NumField
                            label={`${i + 1}. ürün birim fiyatı`}
                            blankZero
                            value={item.price}
                            onChange={(price) => setItem(i, { price })}
                          />
                          {suggested !== null && suggested !== item.price ? (
                            <button
                              type="button"
                              onClick={() => setItem(i, { price: suggested })}
                              className="mt-1 text-left text-xs font-medium text-[#126458] hover:underline"
                            >
                              Hesaptan al: {usd(suggested)}
                            </button>
                          ) : null}
                        </td>
                        <td className={cn(td, "whitespace-nowrap pt-3 text-right tabular-nums")}>
                          {usd(item.qty * item.price)}
                        </td>
                        <td className={cn(td, "whitespace-nowrap")}>
                          <button
                            type="button"
                            title="Listeden seç"
                            aria-label={`${i + 1}. satır için listeden seç`}
                            onClick={() => setPicking(i)}
                            className={iconButton}
                          >
                            <Search className="size-4" aria-hidden />
                          </button>
                          <button
                            type="button"
                            title="Satırı temizle"
                            aria-label={`${i + 1}. satırı temizle`}
                            onClick={() => setItem(i, emptyItem(draft.margin))}
                            className={iconButton}
                          >
                            <Eraser className="size-4" aria-hidden />
                          </button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>

            <Card title="Maliyet ve satış" description="Yalnızca burada görünür, teklif formuna yazılmaz.">
              <dl className="grid gap-x-8 gap-y-2 text-sm tabular-nums sm:grid-cols-2">
                {[
                  ["Maliyet", usd(totals.cost)],
                  ["KDV Dahil Maliyet", usd(totals.costWithVat)],
                  ["Kar", usd(totals.profit)],
                  ["Kar (TL)", tl(totals.profitTry)],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-stone-100 pb-1">
                    <dt className="text-stone-500">{k}</dt>
                    <dd className="font-medium">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-sm tabular-nums">
                  <thead>
                    <tr className="border-b border-stone-200">
                      <th className={th} />
                      {totals.payments.map((p) => (
                        <th key={p.key} className={cn(th, "text-right")}>{p.label}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-stone-100">
                      <th scope="row" className={th}>Satış ($)</th>
                      {totals.payments.map((p) => (
                        <td key={p.key} className={cn(td, "whitespace-nowrap text-right")}>{usd(p.usd)}</td>
                      ))}
                    </tr>
                    <tr className="font-semibold">
                      <th scope="row" className={th}>Satış (TL)</th>
                      {totals.payments.map((p) => (
                        <td key={p.key} className={cn(td, "whitespace-nowrap text-right")}>{tl(p.try)}</td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>

            <Card
              title="Alternatif ödemeler"
              description="Oranı veya tutarı değiştirin, diğeri hesaplanır. Teklif formuna yansır."
            >
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-stone-200">
                      <th className={th}>Ödeme</th>
                      <th className={cn(th, "w-32")}>Fark (%)</th>
                      <th className={cn(th, "w-40")}>Tutar ($)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {totals.payments.map(({ key, label, factor, usd: amount }) =>
                      key === "cash" ? null : (
                        <tr key={key} className="border-b border-stone-100">
                          <td className={cn(td, "align-middle")}>{label}</td>
                          <td className={td}>
                            <NumField
                              label={`${label} fark yüzdesi`}
                              grouped={false}
                              value={(factor - 1) * 100}
                              onChange={(n) => setFactor(key, 1 + n / 100)}
                            />
                          </td>
                          <td className={td}>
                            {totals.total > 0 ? (
                              <NumField
                                label={`${label} tutarı`}
                                value={Math.round(amount * 100) / 100}
                                onChange={(n) => {
                                  if (n > 0) setFactor(key, n / totals.total);
                                }}
                              />
                            ) : (
                              <span className="block py-2 text-stone-500">Önce ürün fiyatı girin</span>
                            )}
                          </td>
                        </tr>
                      )
                    )}
                  </tbody>
                </table>
              </div>
              <button
                type="button"
                onClick={() => patch({ paymentFactors: DEFAULT_DRAFT.paymentFactors })}
                className={cn(buttonClass, "mt-3")}
              >
                <RotateCcw className="size-4" aria-hidden />
                Varsayılan oranlara dön
              </button>
            </Card>

            <Card title="Teklif bilgileri" description="Bu tarayıcıda saklanır. Banka bilgilerini bir kez girmeniz yeterli.">
              <div className="grid gap-3 sm:grid-cols-2">
                <Labeled label="Müşteri">
                  <input className={inputClass} value={draft.customer.name} onChange={(e) => setCustomer({ name: e.target.value })} />
                </Labeled>
                <Labeled label="Adres">
                  <input className={inputClass} value={draft.customer.address} onChange={(e) => setCustomer({ address: e.target.value })} />
                </Labeled>
                <Labeled label="Vergi No / Vergi Dairesi">
                  <input className={inputClass} value={draft.customer.tax} onChange={(e) => setCustomer({ tax: e.target.value })} />
                </Labeled>
                <Labeled label="İletişim">
                  <input className={inputClass} value={draft.customer.contact} onChange={(e) => setCustomer({ contact: e.target.value })} />
                </Labeled>
                <Labeled label="KDV %">
                  <NumField label="KDV yüzdesi" grouped={false} value={draft.vat} onChange={(vat) => patch({ vat })} />
                </Labeled>
                <Labeled label="IBAN">
                  <input className={inputClass} value={draft.bank.iban} onChange={(e) => setBank({ iban: e.target.value })} />
                </Labeled>
                <Labeled label="Alıcı Adı">
                  <input className={inputClass} value={draft.bank.holder} onChange={(e) => setBank({ holder: e.target.value })} />
                </Labeled>
                <Labeled label="Banka">
                  <input className={inputClass} value={draft.bank.bank} onChange={(e) => setBank({ bank: e.target.value })} />
                </Labeled>
              </div>
            </Card>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-3 border-t border-stone-200 pt-5">
          <h2 className="text-lg font-semibold text-stone-900">Fiyat teklif formu</h2>
          <div className="flex flex-col gap-3 sm:items-end">
          <button
            type="button"
            onClick={() => window.print()}
            className={cn(buttonClass, "border-[#126458] bg-[#126458] text-white hover:bg-[#0f5449]")}
          >
            <Printer className="size-4" aria-hidden />
            Yazdır / PDF kaydet
          </button>
          <ProformaNoControl
            current={proformaNo}
            pending={noPending}
            error={noError}
            onIncrement={() => void changeNo(incrementProformaNoAction)}
            onSet={(no) => changeNo(() => setProformaNoAction(no))}
          />
          </div>
        </div>
      </div>

      <OfferForm
        draft={draft}
        rate={rate}
        today={today}
        proformaNo={proformaNo ? formatProformaNo(proformaNo) : ""}
      />
      {picking !== null ? (
        <CatalogDialog
          items={catalog}
          title={picking === "new" ? "Listeden ürün ekle" : `${picking + 1}. satır için ürün seç`}
          onClose={() => setPicking(null)}
          onPick={(item) => {
            update((d) => placeItem(d, picking === "new" ? null : picking, item));
            setPicking(null);
          }}
        />
      ) : null}
    </div>
  );
}
