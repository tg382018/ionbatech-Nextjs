import "server-only";

import { createHash, timingSafeEqual } from "crypto";

const sha256 = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(sha256(a), sha256(b));

/** Giriş bilgileri ADMIN_USERNAME ve ADMIN_PASSWORD ortam değişkenlerinden okunur. */
export function isValidAdminCredentials(
  username: string,
  password: string
): boolean {
  const expectedUser = process.env.ADMIN_USERNAME;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedUser || !expectedPassword) {
    console.error("[admin] ADMIN_USERNAME veya ADMIN_PASSWORD tanımlı değil");
    return false;
  }
  const userOk = same(username, expectedUser);
  const passwordOk = same(password, expectedPassword);
  return userOk && passwordOk;
}
