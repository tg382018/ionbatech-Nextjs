"use client";

import { useState, useTransition } from "react";

import { savePackSettingsAction } from "@/app/admin/dashboard/hesaplayici/actions";
import { getCell } from "@/lib/battery-pack/pack";
import {
  CELL_KEYS,
  DEFAULT_PACK_SETTINGS,
  type CellKey,
  type CellPriceSettings,
  type CellSettings,
  type PackSettings,
} from "@/lib/battery-pack/settings";
import { cn } from "@/lib/utils";

/** Yazarken "0," veya "0." gibi ara değerleri bozmayan sayı alanı. */
function NumField({
  value,
  onChange,
  disabled,
  className,
}: {
  value: number;
  onChange: (n: number) => void;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <input
      type="text"
      inputMode="decimal"
      defaultValue={String(value)}
      disabled={disabled}
      onChange={(e) => {
        const n = Number(e.target.value.replace(",", "."));
        if (e.target.value.trim() !== "" && Number.isFinite(n)) onChange(n);
      }}
      className={cn(
        "h-9 w-full rounded-md border border-stone-300 bg-white px-2.5 text-sm tabular-nums text-stone-900 outline-none focus:border-[#126458] focus:ring-2 focus:ring-[#126458]/20 disabled:bg-stone-100 disabled:text-stone-400",
        className
      )}
    />
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-stone-600">{label}</span>
      {children}
      {hint ? <span className="mt-1 block text-[0.7rem] text-stone-400">{hint}</span> : null}
    </label>
  );
}

function Card({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-stone-200 bg-white p-5">
      <h2 className="text-base font-semibold text-stone-900">{title}</h2>
      {description ? (
        <p className="mt-0.5 text-sm text-stone-500">{description}</p>
      ) : null}
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Toggle({
  checked,
  onChange,
  children,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="flex items-center gap-2 text-sm font-medium text-stone-700">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[#126458]"
      />
      {children}
    </label>
  );
}

const DEFAULT_PRICE: CellPriceSettings = {
  costUsd: 0,
  sarfUsd: 0,
  profitUsd: 0,
  webMargin: 1.15,
  marketMargin: 1.12,
  commission: 0.15,
  overheadIncludesFire: false,
};

export function PackSettingsForm({
  initial,
  fromDb,
  loadError,
}: {
  initial: PackSettings;
  fromDb: boolean;
  loadError: string | null;
}) {
  const [s, setS] = useState<PackSettings>(initial);
  /** Varsayılana dönünce alanları yeniden oluşturmak için. */
  const [version, setVersion] = useState(0);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const set = <K extends keyof PackSettings>(k: K, v: PackSettings[K]) =>
    setS((p) => ({ ...p, [k]: v }));

  const setCell = (k: CellKey, patch: Partial<CellSettings>) =>
    setS((p) => ({ ...p, cells: { ...p.cells, [k]: { ...p.cells[k], ...patch } } }));

  const setPrice = (k: CellKey, patch: Partial<CellPriceSettings>) =>
    setS((p) => {
      const cur = p.cells[k].price ?? DEFAULT_PRICE;
      return {
        ...p,
        cells: { ...p.cells, [k]: { ...p.cells[k], price: { ...cur, ...patch } } },
      };
    });

  function save() {
    setMessage(null);
    startTransition(async () => {
      const res = await savePackSettingsAction(s);
      setMessage(
        res.ok
          ? { ok: true, text: "Kaydedildi." }
          : { ok: false, text: res.error }
      );
    });
  }

  function reset() {
    if (!confirm("Tüm değerler Excel'deki varsayılanlara dönsün mü? (Kaydedene kadar kalıcı olmaz.)")) return;
    setS(DEFAULT_PACK_SETTINGS);
    setVersion((v) => v + 1);
    setMessage(null);
  }

  return (
    <div key={version} className="space-y-5">
      {!fromDb ? (
        <p className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {loadError
            ? `Ayarlar veritabanından okunamadı (${loadError}). Varsayılanlar gösteriliyor. `
            : "Henüz kayıtlı ayar yok, varsayılanlar gösteriliyor. "}
          Kaydedebilmek için Supabase&apos;te{" "}
          <code className="rounded bg-amber-100 px-1">
            supabase/migrations/20261205120000_battery_pack_settings.sql
          </code>{" "}
          dosyasındaki tabloyu oluşturun.
        </p>
      ) : null}

      <Card title="Genel" description="Kur, KDV, fire ve BMS değerleri. Tutarlar USD, aksi belirtilmedikçe.">
        <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
          <Field label="Dolar kuru (TL)">
            <NumField value={s.usdTry} onChange={(n) => set("usdTry", n)} />
          </Field>
          <Field label="KDV katsayısı" hint="1,2 = %20">
            <NumField value={s.kdv} onChange={(n) => set("kdv", n)} />
          </Field>
          <Field label="Fire oranı" hint="0,1 = %10">
            <NumField value={s.fireRate} onChange={(n) => set("fireRate", n)} />
          </Field>
          <Field label="Genel gider ($)">
            <NumField value={s.overheadUsd} onChange={(n) => set("overheadUsd", n)} />
          </Field>
          <Field label="BMS fiyatı (TL)">
            <NumField value={s.bmsTl} onChange={(n) => set("bmsTl", n)} />
          </Field>
          <Field label="BMS bölen kur" hint="BMS ($) = TL / bu değer">
            <NumField value={s.bmsRate} onChange={(n) => set("bmsRate", n)} />
          </Field>
          <Field label="Tutuculu genişlik payı (mm)">
            <NumField value={s.extraWidthMm} onChange={(n) => set("extraWidthMm", n)} />
          </Field>
        </div>
        <h3 className="mb-3 mt-6 text-sm font-semibold text-stone-800">
          Liste fiyatı BMS bedeli
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Küçük paket ($)">
            <NumField value={s.bmsListSmallUsd} onChange={(n) => set("bmsListSmallUsd", n)} />
          </Field>
          <Field label="Büyük paket ($)">
            <NumField value={s.bmsListLargeUsd} onChange={(n) => set("bmsListLargeUsd", n)} />
          </Field>
          <Field label="Eşik (Ah)" hint="Bu değer ve altı küçük paket">
            <NumField
              value={s.bmsListThresholdAh}
              onChange={(n) => set("bmsListThresholdAh", n)}
            />
          </Field>
        </div>
      </Card>

      <Card
        title="Reçete kalemleri"
        description="Her kalem: sabit tutar + hücre başı tutar × hücre adedi (USD). Fire'ye dahil olanların toplamı üzerinden fire hesaplanır."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[480px] text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-stone-500">
                <th className="py-2 pr-3 font-medium">Kalem</th>
                <th className="w-32 py-2 pr-3 font-medium">Sabit ($)</th>
                <th className="w-32 py-2 pr-3 font-medium">Hücre başı ($)</th>
                <th className="w-24 py-2 font-medium">Fire&apos;ye dahil</th>
              </tr>
            </thead>
            <tbody>
              {s.recipe.map((line, i) => {
                const patch = (p: Partial<typeof line>) =>
                  set(
                    "recipe",
                    s.recipe.map((l, j) => (j === i ? { ...l, ...p } : l))
                  );
                return (
                  <tr key={line.key} className="border-b border-stone-100">
                    <td className="py-1.5 pr-3 font-medium text-stone-800">{line.label}</td>
                    <td className="py-1.5 pr-3">
                      <NumField value={line.fixed} onChange={(n) => patch({ fixed: n })} />
                    </td>
                    <td className="py-1.5 pr-3">
                      <NumField value={line.perCell} onChange={(n) => patch({ perCell: n })} />
                    </td>
                    <td className="py-1.5">
                      <input
                        type="checkbox"
                        checked={line.inFire}
                        onChange={(e) => patch({ inFire: e.target.checked })}
                        aria-label={`${line.label} fire'ye dahil`}
                        className="size-4 accent-[#126458]"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        {CELL_KEYS.map((k) => {
          const c = s.cells[k];
          const spec = getCell(k);
          const prismatic = spec.form === "prismatic";
          return (
            <Card key={k} title={prismatic ? `${spec.label} prizmatik` : `${k} hücre`}>
              <div className="space-y-5">
                <div>
                  <h3 className="mb-2 text-sm font-semibold text-stone-800">Ölçü</h3>
                  {prismatic && spec.form === "prismatic" ? (
                    <p className="text-xs text-stone-500">
                      Ölçü: {spec.thicknessMm} × {spec.faceMm} × {spec.lengthMm} mm.
                      Tutucu aralığı bu hücrede kullanılmaz.
                    </p>
                  ) : (
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Field label="Holder aralığı (mm)">
                      <NumField
                        value={c.holderPitchMm}
                        onChange={(n) => setCell(k, { holderPitchMm: n })}
                      />
                    </Field>
                  </div>
                  )}
                  {!prismatic ? (
                  <div className="mt-3">
                    <Toggle
                      checked={c.heightMm !== null}
                      onChange={(on) => setCell(k, { heightMm: on ? [80, 150] : null })}
                    >
                      Tutuculu yüksekliği elle gir
                    </Toggle>
                    {c.heightMm ? (
                      <div className="mt-2 grid gap-3 sm:grid-cols-3">
                        <Field label="1 kat (mm)">
                          <NumField
                            value={c.heightMm[0]}
                            onChange={(n) => setCell(k, { heightMm: [n, c.heightMm![1]] })}
                          />
                        </Field>
                        <Field label="2 kat (mm)">
                          <NumField
                            value={c.heightMm[1]}
                            onChange={(n) => setCell(k, { heightMm: [c.heightMm![0], n] })}
                          />
                        </Field>
                      </div>
                    ) : (
                      <p className="mt-1 text-xs text-stone-400">
                        Kapalıyken hücre boyu + tutucu payından hesaplanır.
                      </p>
                    )}
                  </div>
                  ) : null}
                </div>

                <div>
                  <Toggle
                    checked={c.weight !== null}
                    onChange={(on) =>
                      setCell(k, { weight: on ? { perCellG: 150, baseG: 300 } : null })
                    }
                  >
                    Ağırlık hesapla
                  </Toggle>
                  {c.weight ? (
                    <div className="mt-2 grid gap-3 sm:grid-cols-3">
                      <Field label="Hücre başı (g)">
                        <NumField
                          value={c.weight.perCellG}
                          onChange={(n) =>
                            setCell(k, { weight: { ...c.weight!, perCellG: n } })
                          }
                        />
                      </Field>
                      <Field label="Sabit (g)">
                        <NumField
                          value={c.weight.baseG}
                          onChange={(n) =>
                            setCell(k, { weight: { ...c.weight!, baseG: n } })
                          }
                        />
                      </Field>
                    </div>
                  ) : null}
                </div>

                <div>
                  <Toggle
                    checked={c.price !== null}
                    onChange={(on) => setCell(k, { price: on ? DEFAULT_PRICE : null })}
                  >
                    Fiyat hesapla
                  </Toggle>
                  {c.price ? (
                    <div className="mt-2 grid gap-3 sm:grid-cols-3">
                      <Field label="Hücre maliyeti ($)" hint="KDV'siz">
                        <NumField
                          value={c.price.costUsd}
                          onChange={(n) => setPrice(k, { costUsd: n })}
                        />
                      </Field>
                      <Field label="Sarf ($/hücre)">
                        <NumField
                          value={c.price.sarfUsd}
                          onChange={(n) => setPrice(k, { sarfUsd: n })}
                        />
                      </Field>
                      <Field label="Kâr ($/hücre)">
                        <NumField
                          value={c.price.profitUsd}
                          onChange={(n) => setPrice(k, { profitUsd: n })}
                        />
                      </Field>
                      <Field label="Web katsayısı">
                        <NumField
                          value={c.price.webMargin}
                          onChange={(n) => setPrice(k, { webMargin: n })}
                        />
                      </Field>
                      <Field label="Pazaryeri katsayısı">
                        <NumField
                          value={c.price.marketMargin}
                          onChange={(n) => setPrice(k, { marketMargin: n })}
                        />
                      </Field>
                      <Field label="Komisyon" hint="0,15 = %15">
                        <NumField
                          value={c.price.commission}
                          onChange={(n) => setPrice(k, { commission: n })}
                        />
                      </Field>
                      <div className="sm:col-span-3">
                        <Toggle
                          checked={c.price.overheadIncludesFire}
                          onChange={(v) => setPrice(k, { overheadIncludesFire: v })}
                        >
                          Genel gider fireyi de içerir (Excel 33140 mantığı)
                        </Toggle>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-stone-400">
                      Kapalıyken bu hücre için maliyet ve fiyat gösterilmez.
                    </p>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <div className="sticky bottom-0 -mx-6 flex flex-wrap items-center gap-3 border-t border-stone-200 bg-stone-50/95 px-6 py-3 backdrop-blur sm:-mx-8 sm:px-8">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="h-10 rounded-lg bg-[#126458] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0e5047] disabled:opacity-60"
        >
          {pending ? "Kaydediliyor" : "Kaydet"}
        </button>
        <button
          type="button"
          onClick={reset}
          disabled={pending}
          className="h-10 rounded-lg border border-stone-300 px-4 text-sm font-medium text-stone-700 hover:bg-white disabled:opacity-60"
        >
          Varsayılana dön
        </button>
        {message ? (
          <p
            role="status"
            className={cn("text-sm", message.ok ? "text-emerald-700" : "text-red-600")}
          >
            {message.text}
          </p>
        ) : null}
      </div>
    </div>
  );
}
