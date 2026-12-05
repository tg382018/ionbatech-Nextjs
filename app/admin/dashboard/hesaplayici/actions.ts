"use server";

import { revalidatePath } from "next/cache";

import { isAdminSessionValid } from "@/lib/admin-session";
import { savePackSettings } from "@/lib/battery-pack/settings-db";
import { mergePackSettings } from "@/lib/battery-pack/settings";

/** Ayarları kaydeder. Gelen veri doğrulanıp varsayılanlarla birleştirilir. */
export async function savePackSettingsAction(
  raw: unknown
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!(await isAdminSessionValid())) {
    return { ok: false, error: "Oturum geçersiz. Yeniden giriş yapın." };
  }
  const result = await savePackSettings(mergePackSettings(raw));
  if (result.ok) {
    revalidatePath("/admin/dashboard/hesaplayici");
    revalidatePath("/admin/dashboard/hesaplayici/ayarlar");
  }
  return result;
}
