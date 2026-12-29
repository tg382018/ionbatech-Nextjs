import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const alt = "IonBATech: batarya, enerji depolama ve güneş enerjisi sistemleri";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Kendi görseli olmayan sayfalar paylaşıldığında görünen kapak. */
export default async function OpengraphImage() {
  const logo = await readFile(join(process.cwd(), "public/og-logo.png"));
  const logoSrc = `data:image/png;base64,${logo.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "linear-gradient(135deg, #060a1c 0%, #0c1a3a 60%, #123b22 100%)",
          color: "white",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoSrc} width={520} height={99} alt="IonBATech" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.05, fontWeight: 700 }}>Güneşi saklıyoruz.</div>
          <div style={{ marginTop: 28, fontSize: 34, color: "rgba(255,255,255,0.75)" }}>
            LiFePO₄ batarya · enerji depolama · güneş enerjisi · inverter
          </div>
        </div>
        <div style={{ display: "flex", fontSize: 28, color: "rgba(255,255,255,0.6)" }}>
          Kayseri · Türkiye geneli kurulum · ionbatech.com
        </div>
      </div>
    ),
    size
  );
}
