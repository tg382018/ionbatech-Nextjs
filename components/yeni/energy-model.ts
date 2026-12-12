/**
 * Bir günlük (24 saat) ev enerji modeli — /yeni sayfasındaki sahneyi besler.
 * Saf hesap: 15 kWh batarya, 6,2 kW tepe PV, akşam tepe yükü ve 21:00–22:48 arası şebeke kesintisi.
 * Değerler anlatım içindir; gerçek bir proje hesabı değildir.
 */

export const OUTAGE = { from: 21.0, to: 22.8 } as const;

const CAPACITY_KWH = 15;
const PV_PEAK_KW = 6.2;
const BATTERY_MAX_KW = 5;
const MIN_SOC = 0.1;
const MIN_SOC_OUTAGE = 0.04;
const STEP_H = 1 / 60;

export type Flow = {
  hour: number;
  /** PV üretimi (kW). */
  pv: number;
  /** Ev tüketimi (kW). */
  load: number;
  /** Batarya doluluk (0–1). */
  soc: number;
  /** Bataryayı dolduran güç (kW). */
  charge: number;
  /** Bataryadan çekilen güç (kW). */
  discharge: number;
  /** Şebekeden çekilen (kW). */
  gridImport: number;
  /** Şebekeye verilen (kW). */
  gridExport: number;
  /** Şebeke kesintisi var mı. */
  outage: boolean;
};

const gauss = (h: number, mean: number, sigma: number) =>
  Math.exp(-0.5 * ((h - mean) / sigma) ** 2);

export function pvAt(h: number): number {
  if (h <= 6.3 || h >= 19.2) return 0;
  return PV_PEAK_KW * Math.pow(Math.sin((Math.PI * (h - 6.3)) / 12.9), 1.4);
}

export function loadAt(h: number): number {
  return (
    0.42 + 1.0 * gauss(h, 7.6, 0.8) + 0.7 * gauss(h, 13, 2.2) + 2.3 * gauss(h, 20, 1.4)
  );
}

export const isOutage = (h: number) => h >= OUTAGE.from && h < OUTAGE.to;

function simulate(startSoc: number): Flow[] {
  const out: Flow[] = [];
  let soc = startSoc;
  for (let i = 0; i <= 1440; i++) {
    const h = i / 60;
    const pv = pvAt(h);
    const load = loadAt(h);
    const outage = isOutage(h);
    const direct = Math.min(pv, load);
    const surplus = pv - direct;
    const deficit = load - direct;

    let charge = 0;
    let discharge = 0;
    let gridImport = 0;
    let gridExport = 0;

    if (surplus > 0) {
      const room = ((1 - soc) * CAPACITY_KWH) / STEP_H;
      charge = Math.min(surplus, BATTERY_MAX_KW, room);
      gridExport = outage ? 0 : surplus - charge;
    }
    if (deficit > 0) {
      const floor = outage ? MIN_SOC_OUTAGE : MIN_SOC;
      const avail = (Math.max(0, soc - floor) * CAPACITY_KWH) / STEP_H;
      discharge = Math.min(deficit, BATTERY_MAX_KW, avail);
      gridImport = outage ? 0 : deficit - discharge;
    }
    out.push({ hour: h, pv, load, soc, charge, discharge, gridImport, gridExport, outage });
    soc += ((charge - discharge) * STEP_H) / CAPACITY_KWH;
    soc = Math.min(1, Math.max(0, soc));
  }
  return out;
}

/** Gün sonu doluluğu ertesi günün başlangıcıdır: birkaç tur çalıştırıp dengeye getir. */
const TABLE: Flow[] = (() => {
  let soc = 0.2;
  for (let i = 0; i < 3; i++) {
    const day = simulate(soc);
    soc = day[day.length - 1].soc;
  }
  return simulate(soc);
})();

/** Saat (0–24) için akış değerleri; dakikalık tablodan doğrusal ara değer. */
export function flowAt(hour: number): Flow {
  const h = Math.min(24, Math.max(0, hour));
  const f = h * 60;
  const i = Math.min(1439, Math.floor(f));
  const t = f - i;
  const a = TABLE[i];
  const b = TABLE[i + 1];
  const mix = (x: number, y: number) => x + (y - x) * t;
  return {
    hour: h,
    pv: mix(a.pv, b.pv),
    load: mix(a.load, b.load),
    soc: mix(a.soc, b.soc),
    charge: mix(a.charge, b.charge),
    discharge: mix(a.discharge, b.discharge),
    gridImport: mix(a.gridImport, b.gridImport),
    gridExport: mix(a.gridExport, b.gridExport),
    outage: isOutage(h),
  };
}

export const formatClock = (hour: number) => {
  const total = Math.min(24 * 60 - 1, Math.max(0, Math.floor(hour * 60)));
  const hh = Math.floor(total / 60);
  const mm = total % 60;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;
};
