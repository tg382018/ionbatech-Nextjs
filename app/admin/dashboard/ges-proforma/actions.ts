"use server";

import { revalidatePath } from "next/cache";

import { isAdminSessionValid } from "@/lib/admin-session";
import { incrementProformaNo, saveProformaNo } from "@/lib/ges-proforma/db";
import type { ProformaNo } from "@/lib/ges-proforma/proforma-no";

type Result = { ok: true; value: ProformaNo } | { ok: false; error: string };

async function run(fn: () => Promise<ProformaNo>): Promise<Result> {
  if (!(await isAdminSessionValid())) {
    return { ok: false, error: "Oturum geçersiz. Yeniden giriş yapın." };
  }
  try {
    const value = await fn();
    revalidatePath("/admin/dashboard/ges-proforma");
    return { ok: true, value };
  } catch (e) {
    console.error("[ges proforma] numara kaydedilemedi", e);
    return { ok: false, error: "Numara kaydedilemedi. Yeniden deneyin." };
  }
}

export async function incrementProformaNoAction(): Promise<Result> {
  return run(incrementProformaNo);
}

export async function setProformaNoAction(no: number): Promise<Result> {
  if (!Number.isInteger(no) || no < 1 || no > 999_999) {
    return { ok: false, error: "1 ile 999999 arasında bir sayı girin." };
  }
  return run(() => saveProformaNo(no));
}
