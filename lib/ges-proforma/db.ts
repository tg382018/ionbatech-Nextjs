import "server-only";

import type { CatalogItem } from "@/lib/ges-proforma/catalog";
import type { ProformaNo } from "@/lib/ges-proforma/proforma-no";
import { createAdminClient } from "@/lib/supabase/admin";

const currentYear = () =>
  Number(
    new Intl.DateTimeFormat("en", { timeZone: "Europe/Istanbul", year: "numeric" }).format(
      new Date()
    )
  );

/** Geçerli numara. Yılın kaydı yoksa sayaç fonksiyonu 1 olarak oluşturur. */
export async function loadProformaNo(): Promise<ProformaNo | null> {
  try {
    const year = currentYear();
    const { data, error } = await createAdminClient()
      .from("ges_proforma_counter")
      .select("last_no")
      .eq("year", year)
      .maybeSingle();
    if (error) throw error;
    return data ? { year, no: (data as { last_no: number }).last_no } : await incrementProformaNo();
  } catch (e) {
    console.error("[ges proforma] numara okunamadı", e);
    return null;
  }
}

export async function incrementProformaNo(): Promise<ProformaNo> {
  const year = currentYear();
  const { data, error } = await createAdminClient().rpc("ges_proforma_next_no", {
    p_year: year,
  });
  if (error) throw error;
  return { year, no: data as number };
}

export async function saveProformaNo(no: number): Promise<ProformaNo> {
  const year = currentYear();
  const { error } = await createAdminClient()
    .from("ges_proforma_counter")
    .upsert({ year, last_no: no, updated_at: new Date().toISOString() });
  if (error) throw error;
  return { year, no };
}

const PAGE = 1000;

export async function loadCatalog(): Promise<CatalogItem[] | null> {
  try {
    const supabase = createAdminClient();
    const items: CatalogItem[] = [];
    for (;;) {
      const { data, error } = await supabase
        .from("ges_price_list")
        .select("id, source, category, code, name, unit, price")
        .order("position")
        .order("id")
        .range(items.length, items.length + PAGE - 1);
      if (error) throw error;
      items.push(...(data as CatalogItem[]));
      if (data.length < PAGE) return items;
    }
  } catch (e) {
    console.error("[ges proforma] fiyat listesi okunamadı", e);
    return null;
  }
}
