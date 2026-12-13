import { ImageResponse } from "next/og";

export const alt = "TEAM KULKOG - OLD LANDFILL FIGHTERS";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#121212",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 26,
            background: "repeating-linear-gradient(45deg,#E8590C 0 20px,#121212 20px 40px)",
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 26,
            background: "repeating-linear-gradient(45deg,#E8590C 0 20px,#121212 20px 40px)",
          }}
        />
        <div
          style={{
            display: "flex",
            fontSize: 128,
            fontWeight: 700,
            letterSpacing: -2,
            color: "#E8590C",
          }}
        >
          TEAM KULKOG
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 18 }}>
          <div style={{ width: 90, height: 2, background: "#FFC107" }} />
          <div style={{ fontSize: 38, letterSpacing: 10, color: "#FAF7F2", fontWeight: 600 }}>
            OLD LANDFILL FIGHTERS
          </div>
          <div style={{ width: 90, height: 2, background: "#FFC107" }} />
        </div>
        <div style={{ marginTop: 46, fontSize: 27, color: "rgba(250,247,242,0.55)" }}>
          Mga larawan, komento at chat ng team
        </div>
      </div>
    ),
    size,
  );
}
