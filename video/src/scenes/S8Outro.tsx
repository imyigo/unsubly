import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Stage } from "../unsubly/Stage";
import { C } from "../unsubly/theme";

const CHIPS = ["12 languages", "No data collected", "Free & open source"];

/** Sahne 8 — kapanış: marka, vaat, adres. */
export const S8Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);

  return (
    <Stage>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        <Img
          src={staticFile("icon.png")}
          style={{
            width: 190,
            height: 190,
            borderRadius: 42,
            marginBottom: 34,
            scale: interpolate(frame, [0, 26], [0.82, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: ease,
              output: "perceptual-scale",
            }),
            opacity: interpolate(frame, [0, 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        />
        <div
          style={{
            fontSize: 132,
            fontWeight: 600,
            color: C.white,
            letterSpacing: -4,
            opacity: interpolate(frame, [10, 28], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
              easing: ease,
            }),
          }}
        >
          Unsubly
        </div>
        <div
          style={{
            fontSize: 46,
            color: "rgba(255,255,255,.85)",
            marginTop: 4,
            opacity: interpolate(frame, [18, 34], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          Bulk unsubscribe for Gmail
        </div>
        <div style={{ display: "flex", gap: 16, marginTop: 44 }}>
          {CHIPS.map((c, i) => (
            <div
              key={c}
              style={{
                background: "rgba(255,255,255,.16)",
                border: "1px solid rgba(255,255,255,.3)",
                color: C.white,
                borderRadius: 999,
                padding: "14px 30px",
                fontSize: 30,
                fontWeight: 500,
                opacity: interpolate(frame, [30 + i * 7, 44 + i * 7], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: ease,
                }),
              }}
            >
              {c}
            </div>
          ))}
        </div>
        <div
          style={{
            fontSize: 28,
            color: "rgba(255,255,255,.62)",
            marginTop: 64,
            opacity: interpolate(frame, [56, 72], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          imyigit.com
        </div>
      </div>
    </Stage>
  );
};
