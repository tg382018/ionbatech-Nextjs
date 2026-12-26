/** "Proforma R6.xlsm" ve "YILLIK FATURA HESAPLAMA.xlsx" formüllerinin karşılığı. */

export const AC_CABLE_PRICES = { "2.5mm2": 2, "4mm2": 4, "6mm2": 10 } as const;
export type AcCableType = keyof typeof AC_CABLE_PRICES;

export type KitInput = {
  panels: number;
  panelRows: number;
  mppt: number;
  batteries: number;
  upgrade: boolean;
  surgeArresters: number;
  ductMeters: number;
  board: boolean;
  acMeters: number;
  acType: AcCableType;
};

export type KitLine = {
  key: string;
  label: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
};

/** Doldur!B14:F29 */
export function calcKit(k: KitInput) {
  const line = (
    key: string,
    label: string,
    qty: number,
    unit: string,
    price: number,
    total = qty * price
  ): KitLine => ({ key, label, qty, unit, price, total });

  const rails = Math.max(0, (k.panels + k.panelRows) * 2);
  const lines = [
    line("upgrade", "Yükseltme", k.panels, "paket", 10, k.upgrade ? 10 * k.panels : 0),
    line("mc4", "MC4 Konektör", k.mppt * k.panelRows, "ad", 1),
    line("mid", "Mid Clamp", Math.max(0, (k.panels - k.panelRows) * 2), "ad", 1.2),
    line("end", "End Clamp", k.panelRows * 4, "ad", 1.2),
    line("rail", "Alüminyum Ray", rails, "ad", 5.5),
    line(
      "solar",
      "Solar Kablo",
      Math.max(0, (k.mppt * 50 + (k.panelRows - 1) * 15 * 2) * 1.5),
      "mt",
      1
    ),
    line("screw", "Vida", rails * 4, "ad", 0.15),
    line("battery", "Batarya Kablo Seti", k.batteries, "ad", 30),
    line("surge", "Parafudr", k.surgeArresters, "ad", 40),
    line("breaker", "DC Kesici", k.mppt, "ad", k.mppt > 0 && k.panels / k.mppt >= 10 ? 35 : 10),
    line("duct", "Kablo Kanalı + Spiral", k.ductMeters, "mt", 1.5),
    line("board", "Pano", 1, "ad", 20, k.board ? 20 : 0),
    line("ac", "AC Kablo", k.acMeters, k.acType, AC_CABLE_PRICES[k.acType]),
  ];
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const waste = subtotal * 0.1;
  return {
    lines,
    waste,
    total: subtotal + waste,
    installation: 200 + k.panels * 15 * (k.upgrade ? 1.5 : 1),
  };
}

export type ProformaItem = {
  name: string;
  qty: number;
  margin: number;
  unit: string;
  /** Birim maliyet, USD, KDV hariç */
  price: number;
};

export const PAYMENT_METHODS = [
  { key: "cash", label: "Havale", factor: 1 },
  { key: "cc1", label: "KK Tek Çekim", factor: 1.04 },
  { key: "cc3", label: "KK 3 Taksit", factor: 1.04 * 1.08 },
  { key: "cc6", label: "KK 6 Taksit", factor: 1.04 * 1.155 },
] as const;
export type PaymentKey = (typeof PAYMENT_METHODS)[number]["key"];
/** Havale fiyatına göre kart çarpanları; admin değiştirebilir. */
export type PaymentFactors = Record<Exclude<PaymentKey, "cash">, number>;

export function calcTotals(
  items: ProformaItem[],
  vatPercent: number,
  rate: number,
  factors: PaymentFactors
) {
  const vat = 1 + vatPercent / 100;
  const cost = items.reduce((s, i) => s + i.qty * i.price, 0);
  const subtotal = items.reduce((s, i) => s + i.qty * i.price * i.margin, 0);
  const costWithVat = cost * vat;
  const total = subtotal * vat;
  return {
    cost,
    costWithVat,
    subtotal,
    total,
    totalTry: total * rate,
    profit: total - costWithVat,
    profitTry: (total - costWithVat) * rate,
    payments: PAYMENT_METHODS.map(({ key, label }) => {
      const factor = key === "cash" ? 1 : factors[key];
      return { key, label, factor, usd: total * factor, try: total * factor * rate };
    }),
  };
}

export const BILL_INCREASES = [0, 15, 20, 30, 35] as const;

/** 10 yıllık birikimli fatura; ilk yıl katsayısı 1, sonra k(n) = k(n-1) * (1 + artış) + 1. */
export function calcPayback(monthlyBill: number, investment: number, years = 10) {
  const yearlyBill = monthlyBill * 12;
  const scenarios = BILL_INCREASES.map((increase) => {
    let factor = 0;
    const cells = Array.from({ length: years }, (_, i) => {
      factor = factor * (1 + increase / 100) + 1;
      const amount = yearlyBill * factor;
      return { year: i + 1, amount, paidBack: investment > 0 && amount >= investment };
    });
    return {
      increase,
      cells,
      paybackYear: cells.find((c) => c.paidBack)?.year ?? null,
    };
  });
  return { yearlyBill, scenarios };
}
