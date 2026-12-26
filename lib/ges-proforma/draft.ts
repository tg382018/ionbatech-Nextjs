"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import {
  AC_CABLE_PRICES,
  PAYMENT_METHODS,
  type AcCableType,
  type KitInput,
  type PaymentKey,
  type ProformaItem,
} from "@/lib/ges-proforma/calc";

export type ProformaDraft = {
  proformaNo: string;
  customer: { name: string; address: string; tax: string; contact: string };
  /** Depo herkese açık olduğu için banka bilgileri koda yazılmaz, panelden girilir. */
  bank: { iban: string; holder: string; bank: string };
  kit: KitInput;
  margin: number;
  items: ProformaItem[];
  vat: number;
  /** null: TCMB kuru kullanılır */
  manualRate: number | null;
  payment: PaymentKey;
  monthlyBill: number;
};

const ITEM_COUNT = 10;
const DEFAULT_MARGIN = 1.2;

/** Tabloda malzeme ve montaj satırları (Excel'deki 4. ve 5. satır). */
export const KIT_ROW = 3;
export const INSTALLATION_ROW = 4;

const TEMPLATE: [string, number][] = [
  ["Apex Pro 11KW Akıllı İnverter", 2],
  ["51,2V 314 Ah 16kw Apex Lityum Akü", 2],
  ["550W A+ Panel", 35],
  ["Panel Set Kurulum Malzemeleri", 1],
  ["Montaj Hizmeti", 1],
  ["Nakliye", 1],
];

export const DEFAULT_DRAFT: ProformaDraft = {
  proformaNo: "PF-2026-3413",
  customer: { name: "", address: "", tax: "", contact: "" },
  bank: { iban: "", holder: "", bank: "" },
  kit: {
    panels: 35,
    panelRows: 4,
    mppt: 4,
    batteries: 2,
    upgrade: false,
    surgeArresters: 2,
    ductMeters: 30,
    board: true,
    acMeters: 50,
    acType: "6mm2",
  },
  margin: DEFAULT_MARGIN,
  items: Array.from({ length: ITEM_COUNT }, (_, i) => ({
    name: TEMPLATE[i]?.[0] ?? "",
    qty: TEMPLATE[i]?.[1] ?? 1,
    margin: DEFAULT_MARGIN,
    unit: "ad",
    price: 0,
  })),
  vat: 20,
  manualRate: null,
  payment: "cash",
  monthlyBill: 0,
};

/** Yıl değişince sayaç 1'den başlar (Excel makrosundaki kural). */
export function nextProformaNo(current: string, year: number): string {
  const m = /^PF-(\d{4})-(\d+)$/.exec(current.trim());
  const no = m && Number(m[1]) === year ? Number(m[2]) + 1 : 1;
  return `PF-${year}-${String(no).padStart(3, "0")}`;
}

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" ? (v as Record<string, unknown>) : {};

/** Kayıttaki değerlerden yalnızca varsayılanla aynı türde olanları alır. */
function pick<T extends object>(raw: unknown, base: T): T {
  const src = obj(raw);
  const out = { ...base } as Record<string, unknown>;
  for (const [k, d] of Object.entries(base)) {
    const v = src[k];
    if (typeof v !== typeof d || (typeof d === "object" && d !== null)) continue;
    if (typeof v === "number" && !(Number.isFinite(v) && v >= 0)) continue;
    out[k] = v;
  }
  return out as T;
}

function parseDraft(raw: string | null): ProformaDraft {
  if (!raw) return DEFAULT_DRAFT;
  let src: Record<string, unknown>;
  try {
    src = obj(JSON.parse(raw));
  } catch {
    return DEFAULT_DRAFT;
  }
  const d = DEFAULT_DRAFT;
  const kit = pick(src.kit, d.kit);
  const items = Array.isArray(src.items) ? src.items : [];
  const top = pick(src, d);
  return {
    ...top,
    payment: PAYMENT_METHODS.some((m) => m.key === top.payment) ? top.payment : d.payment,
    manualRate:
      typeof src.manualRate === "number" && src.manualRate >= 0 ? src.manualRate : null,
    customer: pick(src.customer, d.customer),
    bank: pick(src.bank, d.bank),
    kit: { ...kit, acType: (kit.acType in AC_CABLE_PRICES ? kit.acType : d.kit.acType) as AcCableType },
    items: d.items.map((base, i) => pick(items[i], base)),
  };
}

const KEY = "ionbatech-ges-proforma";
const listeners = new Set<() => void>();
/** localStorage kapalıysa oturum boyunca bellekte tutulur. */
let memory: string | null = null;

function read(): string | null {
  try {
    return localStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(draft: ProformaDraft) {
  memory = JSON.stringify(draft);
  try {
    localStorage.setItem(KEY, memory);
  } catch {
    /* bellek yedeği yeterli */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** Proforma ve amortisman sayfalarının ortak taslağı. */
export function useProformaDraft() {
  const raw = useSyncExternalStore(subscribe, read, () => null);
  const draft = useMemo(() => parseDraft(raw), [raw]);
  const update = useCallback((fn: (d: ProformaDraft) => ProformaDraft) => {
    write(fn(parseDraft(read())));
  }, []);
  return [draft, update] as const;
}
