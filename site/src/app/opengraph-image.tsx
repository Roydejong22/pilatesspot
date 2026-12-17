import { ImageResponse } from "next/og";
import { allCities, studios } from "@/lib/data";
import { SITE } from "@/lib/site";

export const alt = `${SITE.name}: ${SITE.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fdf6f7", padding: 80, color: "#2b1a21" }}>
        <div style={{ fontSize: 40, color: "#be3d6c" }}>{SITE.name}</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, lineHeight: 1.1 }}>Vind een pilatesstudio bij jou in de buurt</div>
          <div style={{ fontSize: 34, marginTop: 28, color: "#7d6168" }}>{`${studios.length} studio's in ${allCities.length} plaatsen in Nederland`}</div>
        </div>
      </div>
    ),
    size,
  );
}
