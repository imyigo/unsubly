import { C, FONT } from "./theme";

/** İşlem perdesi: sayfayı karartır, ilerlemeyi ve iptal düğmesini gösterir. */
export const Overlay: React.FC<{
  done: number;
  total: number;
  current: string;
  opacity: number;
  spin: number;
  cancelGlow?: number;
}> = ({ done, total, current, opacity, spin, cancelGlow = 0 }) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: "rgba(32,33,36,.62)",
      backdropFilter: "blur(4px)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity,
      fontFamily: FONT,
      zIndex: 40,
    }}
  >
    <div
      style={{
        width: 620,
        background: C.white,
        borderRadius: 40,
        padding: 54,
        textAlign: "center",
        boxShadow: "0 24px 64px rgba(0,0,0,.4)",
      }}
    >
      <div
        style={{
          width: 82,
          height: 82,
          margin: "0 auto 26px",
          borderRadius: "50%",
          border: `7px solid ${C.line}`,
          borderTopColor: C.blue,
          rotate: `${spin}deg`,
        }}
      />
      <div style={{ fontSize: 56, fontWeight: 500, letterSpacing: -1.6, lineHeight: 1.1 }}>
        {done} / {total}
      </div>
      <div style={{ fontSize: 22, color: C.grey, marginTop: 6 }}>Unsubscribing…</div>
      <div style={{ fontSize: 21, color: C.ink, marginTop: 26, height: 26 }}>{current}</div>
      <div
        style={{
          height: 10,
          background: C.line,
          borderRadius: 999,
          overflow: "hidden",
          marginTop: 14,
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${total ? (done / total) * 100 : 0}%`,
            background: C.blue,
            borderRadius: 999,
          }}
        />
      </div>
      <div style={{ fontSize: 18, color: C.greyLight, marginTop: 20 }}>
        Keep this tab in the foreground.
      </div>
      <div
        style={{
          marginTop: 34,
          padding: "17px 26px",
          borderRadius: 999,
          border: `2px solid ${cancelGlow > 0 ? C.red : "#f3c0bc"}`,
          color: C.red,
          fontSize: 22,
          fontWeight: 500,
          boxShadow: cancelGlow > 0 ? `0 0 0 ${cancelGlow * 14}px rgba(217,48,37,${0.22 * (1 - cancelGlow)})` : "none",
        }}
      >
        Cancel
      </div>
    </div>
  </div>
);
