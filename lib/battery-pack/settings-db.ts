import "server-only";

import {
  DEFAULT_PACK_SETTINGS,
  mergePackSettings,
  type PackSettings,
} from "@/lib/battery-pack/settings";
import { createAdminClient } from "@/lib/supabase/admin";

const ROW_ID = "default";

export type LoadedSettings = {
  settings: PackSettings;
  /** Veritabanından mı okundu (false: varsayılanlar kullanılıyor). */
  fromDb: boolean;
  /** Okuma hatası varsa kısa açıklama (ör. tablo henüz oluşturulmamış). */
  error: string | null;
};

export async function loadPackSettings(): Promise<LoadedSettings> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("battery_pack_settings")
      .select("data")
      .eq("id", ROW_ID)
      .maybeSingle();
    if (error) {
      return { settings: DEFAULT_PACK_SETTINGS, fromDb: false, error: error.message };
    }
    if (!data) {
      return { settings: DEFAULT_PACK_SETTINGS, fromDb: false, error: null };
    }
    return {
      settings: mergePackSettings((data as { data: unknown }).data),
      fromDb: true,
      error: null,
    };
  } catch (e) {
    return {
      settings: DEFAULT_PACK_SETTINGS,
      fromDb: false,
      error: e instanceof Error ? e.message : "Ayarlar okunamadı.",
    };
  }
}

export async function savePackSettings(
  settings: PackSettings
): Promise<{ ok: true } | { ok: false; error: string }> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("battery_pack_settings").upsert({
    id: ROW_ID,
    data: settings,
    updated_at: new Date().toISOString(),
  });
  return error ? { ok: false, error: error.message } : { ok: true };
}
