import Image from "next/image";

import { calcTotals } from "@/lib/ges-proforma/calc";
import type { ProformaDraft } from "@/lib/ges-proforma/draft";
import { fmt, tl, usd } from "@/lib/ges-proforma/format";

const TERMS = [
  "Teklif süresi 3 gündür.",
  "Ücretler havale ile ödeme yöntemine göre hesaplanmıştır.",
  "Nihai fiyat ve teslim koşulları sipariş onayı sırasında ayrıca teyit edilir.",
  "Fiyatlara nakliye dahil değildir.",
];

const NOTES = [
  "Bu proforma bilgi amaçlı düzenlenmiştir.",
  "Nihai fiyat ve teslim koşulları sipariş onayı sırasında ayrıca teyit edilir.",
  "Bu belge fatura yerine geçmez.",
  "Sevkiyat, ödeme teyidinin alınmasını takiben gerçekleştirilir.",
  "Stok durumu, tedarik koşulları ve kur değişimine bağlı olarak ön bildirim yapılmaksızın güncellenebilir.",
  "Aksi belirtilmedikçe nakliye giderleri alıcıya aittir.",
  "Aksi belirtilmedikçe fiyatlara kurulum, devreye alma ve yerinde teknik hizmet bedelleri dâhil değildir.",
];

const cell = "border border-stone-300 px-2 py-1";

function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <table className="w-full border-collapse">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row" className={`${cell} w-2/5 bg-stone-50 text-left font-medium`}>
              {label}
            </th>
            <td className={`${cell} break-words`}>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Excel'deki Sayfa1: müşteriye verilen form. Maliyet ve satır fiyatı içermez. */
export function OfferForm({
  draft,
  rate,
  today,
  proformaNo,
}: {
  draft: ProformaDraft;
  rate: number;
  today: string;
  proformaNo: string;
}) {
  const totals = calcTotals(draft.items, draft.vat, rate, draft.paymentFactors);
  const items = draft.items.filter((i) => i.name.trim() !== "" || i.qty * i.price > 0);
  const { customer, bank } = draft;

  return (
    <article className="mx-auto w-full max-w-[794px] bg-white p-8 text-[12px] leading-snug text-stone-900 shadow-sm ring-1 ring-stone-200 [print-color-adjust:exact] print:max-w-none print:p-px print:text-[11px] print:shadow-none print:ring-0">
      <div className="flex items-center justify-between gap-4 border-b-2 border-[#3f9b1f] pb-3">
        <Image
          src="/logo-proforma.png"
          alt="IonBATech"
          width={920}
          height={190}
          loading="eager"
          className="h-auto w-64"
        />
        <address className="text-right not-italic text-stone-600">
          www.ionbatech.com
          <br />
          Mevlana Mh Şehit Fatih Duman Sk
          <br />
          No: 34/B Talas / Kayseri
          <br />
          İletişim: +90 552 008 96 37
        </address>
      </div>

      <h2 className="my-3 text-center text-lg font-bold">FİYAT TEKLİF FORMU</h2>

      <Rows
        rows={[
          ["Müşteri Bilgileri", customer.name],
          ["Adres", customer.address],
          ["Vergi No / Vergi Dairesi", customer.tax],
          ["İletişim", customer.contact],
        ]}
      />

      <div className="my-3 flex justify-between font-medium">
        <span>Proforma No : {proformaNo}</span>
        <span>Tarih : {today}</span>
      </div>

      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-stone-100 text-left">
            <th className={`${cell} w-8`}>#</th>
            <th className={cell}>Ürün Adı</th>
            <th className={`${cell} w-16 text-right`}>Miktar</th>
            <th className={`${cell} w-14`}>Birim</th>
            <th className={`${cell} w-24`}>Birim Fiyat</th>
            <th className={`${cell} w-24`}>Toplam Fiyat</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, i) => (
            <tr key={i} className="break-inside-avoid">
              <td className={cell}>{i + 1}</td>
              <td className={`${cell} break-words`}>{item.name}</td>
              <td className={`${cell} text-right tabular-nums`}>
                {item.qty.toLocaleString("tr-TR")}
              </td>
              <td className={cell}>{item.unit}</td>
              <td className={cell} />
              <td className={cell} />
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 grid grid-cols-2 items-start gap-4 tabular-nums">
        <div>
          <p className="mb-1 font-semibold">Alternatif Ödemeler</p>
          <Rows
            rows={totals.payments
              .filter((p) => p.key !== "cash")
              .map((p): [string, string] => [p.label, usd(p.usd)])}
          />
        </div>
        <Rows
          rows={[
            ["Ara Toplam", usd(totals.subtotal)],
            ["KDV %", fmt(draft.vat)],
            ["Toplam ($)", usd(totals.total)],
            ["Dolar Kuru", rate > 0 ? fmt(rate) : ""],
            ["Toplam (TL)", rate > 0 ? tl(totals.totalTry) : ""],
          ]}
        />
      </div>

      <ul className="mt-3">
        {TERMS.map((t) => (
          <li key={t}>* {t}</li>
        ))}
      </ul>

      <p className="mb-1 mt-3 font-semibold">Ödeme Bilgileri</p>
      <Rows
        rows={[
          ["IBAN", bank.iban],
          ["Alıcı Adı", bank.holder],
          ["Banka", bank.bank],
        ]}
      />

      <ul className="mt-3 list-disc border-t border-stone-300 pl-4 pt-2 text-[10px] text-stone-600">
        {NOTES.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </article>
  );
}
