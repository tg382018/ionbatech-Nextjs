import { ImageResponse } from "next/og";

export const alt = "IonBATech: batarya, enerji depolama ve güneş enerjisi sistemleri";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Kendi görseli olmayan sayfalar paylaşıldığında görünen kapak. */
export default function OpengraphImage() {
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
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700, color: "#7ed321" }}>IonBATech</div>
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
