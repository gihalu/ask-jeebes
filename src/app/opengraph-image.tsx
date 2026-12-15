import { ImageResponse } from "next/og";

import { PROFILE } from "@/data/profile";

// The card that LinkedIn, Slack and others show when the link is shared.
// Next.js renders it once at build time and adds the og:image tags.
export const alt = "Ask Jeebes: chat with a digital butler about Aaron Wagner";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: "#020617", // slate-950, the site's background
        borderTop: "16px solid #fbbf24", // amber-400, the site's accent
        color: "#f1f5f9",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            alignSelf: "flex-start",
            padding: "6px 16px",
            borderRadius: 8,
            background: "#fbbf24",
            color: "#020617",
            fontSize: 26,
            letterSpacing: 2,
          }}
        >
          DIGITAL BUTLER
        </div>
        <div style={{ display: "flex", marginTop: 28, fontSize: 104 }}>
          Ask Jeebes
        </div>
        <div
          style={{
            display: "flex",
            marginTop: 20,
            fontSize: 40,
            color: "#cbd5e1",
          }}
        >
          {`Chat about ${PROFILE.name}'s work, and read the React behind it.`}
        </div>
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          fontSize: 30,
          color: "#94a3b8",
        }}
      >
        <span>{`${PROFILE.name} · ${PROFILE.headline}`}</span>
        <span style={{ color: "#fcd34d" }}>ask-jeebes.vercel.app</span>
      </div>
    </div>,
    size,
  );
}
