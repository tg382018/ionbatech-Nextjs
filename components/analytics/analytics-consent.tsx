"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect, useState } from "react";

import { gaMeasurementId } from "@/lib/constants";

const STORAGE_KEY = "ionbatech-analytics-consent";
export const OPEN_CONSENT_EVENT = "ionbatech:open-consent";

type Choice = "granted" | "denied";

function readChoice(): Choice | null {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return v === "granted" || v === "denied" ? v : null;
  } catch {
    return null;
  }
}

function saveChoice(choice: Choice) {
  try {
    window.localStorage.setItem(STORAGE_KEY, choice);
  } catch {
    /* depolama kapalıysa seçim yalnızca bu oturumda geçerli olur */
  }
}

/**
 * Google Analytics 4, yalnızca ziyaretçi onay verirse yüklenir.
 * Onay yoksa hiçbir analitik çerezi yazılmaz ve Google'a istek gitmez.
 */
export function AnalyticsConsent() {
  const [{ choice, open }, setState] = useState<{ choice: Choice | null; open: boolean }>({
    choice: null,
    open: false,
  });

  useEffect(() => {
    if (!gaMeasurementId) return;
    const stored = readChoice();
    // localStorage yalnızca tarayıcıda okunabildiği için ilk değer burada atanır.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState({ choice: stored, open: stored === null });
    const reopen = () => setState((s) => ({ ...s, open: true }));
    window.addEventListener(OPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, reopen);
  }, []);

  const pathname = usePathname();
  // Yönetim paneli ve kartvizit sayfaları ölçülmez.
  if (!gaMeasurementId || /^\/(admin|kartvizit)/.test(pathname ?? "")) return null;

  const decide = (next: Choice) => {
    saveChoice(next);
    if (choice === "granted" && next === "denied") {
      // Yüklenmiş etiketi durdurmanın en temiz yolu sayfayı yenilemektir.
      window.location.reload();
      return;
    }
    setState({ choice: next, open: false });
  };

  return (
    <>
      {choice === "granted" ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaMeasurementId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${gaMeasurementId}');`}
          </Script>
        </>
      ) : null}

      {open ? (
        <div
          role="dialog"
          aria-live="polite"
          aria-label="Çerez tercihi"
          className="fixed inset-x-3 bottom-3 z-[100] mx-auto max-w-xl rounded-2xl border border-white/15 bg-[#0c1230]/95 p-4 text-sm text-white/80 shadow-2xl backdrop-blur sm:inset-x-auto sm:right-5 sm:bottom-5"
        >
          <p>
            Ziyaret istatistiklerini ölçmek için Google Analytics çerezlerini kullanmak istiyoruz. Onay
            vermezseniz analitik yüklenmez; site aynı şekilde çalışır. Ayrıntılar:{" "}
            <Link href="/gizlilik" className="underline hover:text-white">
              Gizlilik ve KVKK
            </Link>
            .
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => decide("granted")}
              className="rounded-full bg-primary px-4 py-2 font-semibold text-[#060a1c] hover:bg-primary/90"
            >
              Kabul et
            </button>
            <button
              type="button"
              onClick={() => decide("denied")}
              className="rounded-full border border-white/25 px-4 py-2 font-semibold text-white hover:bg-white/10"
            >
              Reddet
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Alt bilgideki "Çerez tercihleri" bağlantısı: onay penceresini yeniden açar. */
export function CookiePreferencesButton({ className }: { className?: string }) {
  if (!gaMeasurementId) return null;
  return (
    <button
      type="button"
      className={className}
      onClick={() => window.dispatchEvent(new Event(OPEN_CONSENT_EVENT))}
    >
      Çerez tercihleri
    </button>
  );
}
