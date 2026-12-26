import "server-only";

import { createHmac, timingSafeEqual } from "crypto";

import { cookies } from "next/headers";

export const ADMIN_SESSION_COOKIE = "ionbatech_admin";

/** saniye — 7 gün */
export const ADMIN_SESSION_MAX_AGE = 60 * 60 * 24 * 7;

/**
 * ADMIN_SESSION_SECRET yoksa anahtar şifreden türetilir; şifre değişince
 * açık oturumlar da geçersiz olur. İkisi de yoksa oturum açılamaz.
 */
function getSecret(): string | null {
  const { ADMIN_SESSION_SECRET, ADMIN_PASSWORD } = process.env;
  if (ADMIN_SESSION_SECRET) return ADMIN_SESSION_SECRET;
  return ADMIN_PASSWORD ? `ionbatech-admin-session:${ADMIN_PASSWORD}` : null;
}

export function createSessionToken(): string {
  const secret = getSecret();
  if (!secret) throw new Error("ADMIN_PASSWORD tanımlı değil");
  const exp = Math.floor(Date.now() / 1000) + ADMIN_SESSION_MAX_AGE;
  const payload = Buffer.from(JSON.stringify({ v: 1 as const, exp }), "utf8").toString(
    "base64url"
  );
  const sig = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifySessionToken(token: string): boolean {
  const secret = getSecret();
  if (!secret) return false;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return false;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = createHmac("sha256", secret)
    .update(payload)
    .digest("base64url");
  if (sig.length !== expected.length) return false;
  try {
    if (!timingSafeEqual(Buffer.from(sig, "utf8"), Buffer.from(expected, "utf8"))) {
      return false;
    }
  } catch {
    return false;
  }
  try {
    const json = Buffer.from(payload, "base64url").toString("utf8");
    const data = JSON.parse(json) as { v?: number; exp?: number };
    if (data.v !== 1 || typeof data.exp !== "number") return false;
    if (data.exp < Math.floor(Date.now() / 1000)) return false;
    return true;
  } catch {
    return false;
  }
}

export async function isAdminSessionValid(): Promise<boolean> {
  const jar = await cookies();
  const raw = jar.get(ADMIN_SESSION_COOKIE)?.value;
  if (!raw) return false;
  return verifySessionToken(raw);
}
