import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { C, FONT } from "./theme";

/** Tüm sahnelerin ortak zemini: marka gradyanı + üstte başlık bloğu. */
export const Stage: React.FC<{
  title?: string;
  sub?: string;
  at?: number;
  children?: React.ReactNode;
}> = ({ title, sub, at = 0, children }) => {
  const frame = useCurrentFrame();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 55%, ${C.blueInk} 100%)`,
        fontFamily: FONT,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          position: "absolute",
          width: 1400,
          height: 1400,
          borderRadius: "50%",
          filter: "blur(160px)",
          background: "rgba(138,180,248,.32)",
          top: -620,
          right: -420,
        }}
      />
      {title ? (
        <div style={{ position: "absolute", left: 120, top: 96, right: 120 }}>
          <div
            style={{
              fontSize: 104,
              fontWeight: 600,
              color: C.white,
              letterSpacing: -3,
              lineHeight: 1.05,
              opacity: interpolate(frame, [at, at + 18], [0, 1], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: ease,
              }),
              translate: interpolate(frame, [at, at + 18], ["0px 26px", "0px 0px"], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
                easing: ease,
              }),
            }}
          >
            {title}
          </div>
          {sub ? (
            <div
              style={{
                fontSize: 46,
                color: "rgba(255,255,255,.82)",
                marginTop: 18,
                lineHeight: 1.35,
                maxWidth: 1250,
                opacity: interpolate(frame, [at + 8, at + 26], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                  easing: ease,
                }),
              }}
            >
              {sub}
            </div>
          ) : null}
        </div>
      ) : null}
      {children}
    </AbsoluteFill>
  );
};

/** Paneli ekranda konumlandırır; imleç koordinatları bu sabitlere dayanır. */
export const PANEL = { left: 1180, top: 370, scale: 1.5 };
export const px = (x: number, y: number) => ({
  x: PANEL.left + x * PANEL.scale,
  y: PANEL.top + y * PANEL.scale,
});

/** Liste içindeki bir satırın ekran koordinatı (kaydırma hesaba katılır). */
export const rowPx = (x: number, contentY: number, scroll: number, listTop: number) =>
  px(x, listTop + (contentY - scroll));

export const PanelHolder: React.FC<{ children: React.ReactNode; slide?: number }> = ({
  children,
  slide = 0,
}) => (
  <div
    style={{
      position: "absolute",
      left: PANEL.left,
      top: PANEL.top,
      scale: PANEL.scale,
      transformOrigin: "0 0",
      translate: `${slide}px 0px`,
      zIndex: 30,
    }}
  >
    {children}
  </div>
);
