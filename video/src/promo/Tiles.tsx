import { AbsoluteFill, Img, staticFile } from "remotion";
import { C, FONT } from "../unsubly/theme";
import { Panel } from "../unsubly/Panel";

const KEPT = ["GitHub", "Notion"];
const SELECTED = [
  "Airbnb", "Amazon Deals", "Booking.com", "Canva", "Duolingo",
  "Figma", "Grammarly", "LinkedIn Jobs", "Medium Daily",
];

const Sky: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      fontFamily: FONT,
      background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 55%, ${C.blueInk} 100%)`,
      overflow: "hidden",
    }}
  >
    {children}
  </AbsoluteFill>
);

/** Web Store küçük tanıtım karesi — 440×280. Küçük basılıyor: tek mesaj. */
export const PromoSmall: React.FC = () => (
  <Sky>
    <AbsoluteFill
      style={{
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        padding: 26,
      }}
    >
      <Img
        src={staticFile("icon.png")}
        style={{
          width: 78,
          height: 78,
          borderRadius: 18,
          boxShadow: "0 10px 26px rgba(3,20,54,.4)",
        }}
      />
      <div
        style={{
          color: C.white,
          fontSize: 44,
          fontWeight: 700,
          letterSpacing: -1.4,
          marginTop: 16,
        }}
      >
        Unsubly
      </div>
      <div style={{ color: "rgba(255,255,255,.88)", fontSize: 19, marginTop: 6 }}>
        Bulk unsubscribe for Gmail
      </div>
      <div
        style={{
          marginTop: 14,
          color: "rgba(255,255,255,.78)",
          fontSize: 14,
          border: "1px solid rgba(255,255,255,.34)",
          borderRadius: 999,
          padding: "5px 14px",
        }}
      >
        Whole list, one pass
      </div>
    </AbsoluteFill>
  </Sky>
);

/** Web Store afişi — 1400×560. Solda söz, sağda ürünün kendisi. */
export const PromoMarquee: React.FC = () => (
  <Sky>
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center" }}>
      <div style={{ width: 780, paddingLeft: 78 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <Img
            src={staticFile("icon.png")}
            style={{ width: 54, height: 54, borderRadius: 13 }}
          />
          <div style={{ color: C.white, fontSize: 30, fontWeight: 700, letterSpacing: -0.8 }}>
            Unsubly
          </div>
        </div>

        <div
          style={{
            color: C.white,
            fontSize: 58,
            fontWeight: 700,
            letterSpacing: -1.9,
            lineHeight: 1.08,
            marginTop: 26,
          }}
        >
          Clear 40 newsletters
          <br />
          in one pass
        </div>
        <div
          style={{
            color: "rgba(255,255,255,.86)",
            fontSize: 23,
            lineHeight: 1.42,
            marginTop: 18,
            maxWidth: 610,
          }}
        >
          Gmail unsubscribes one sender at a time. Tick the ones you want gone —
          the lists you keep are never touched.
        </div>

        <div style={{ display: "flex", gap: 12, marginTop: 28 }}>
          {["12 languages", "No data collected", "Free & open source"].map((b) => (
            <div
              key={b}
              style={{
                color: C.white,
                fontSize: 16,
                fontWeight: 500,
                background: "rgba(255,255,255,.16)",
                border: "1px solid rgba(255,255,255,.26)",
                borderRadius: 999,
                padding: "9px 18px",
              }}
            >
              {b}
            </div>
          ))}
        </div>
      </div>

      <div
        style={{
          flex: 1,
          height: "100%",
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ transform: "scale(1.16)", filter: "drop-shadow(0 30px 60px rgba(3,20,54,.5))" }}>
          <Panel
            selected={SELECTED}
            kept={KEPT}
            scrollTop={0}
            countLabel="14 subscriptions"
          />
        </div>
      </div>
    </AbsoluteFill>
  </Sky>
);

/** Afişin 1280×800 sürümü — ekran görüntüsü yuvasına da uyar.
 *  Daha uzun bir çerçeve: metin üstte, panel altta ortalanmış. */
export const PromoWide: React.FC = () => (
  <Sky>
    <AbsoluteFill style={{ alignItems: "center", padding: "44px 72px 0" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 13 }}>
        <Img src={staticFile("icon.png")} style={{ width: 42, height: 42, borderRadius: 10 }} />
        <div style={{ color: C.white, fontSize: 24, fontWeight: 700, letterSpacing: -0.7 }}>
          Unsubly
        </div>
      </div>

      <div
        style={{
          color: C.white,
          fontSize: 46,
          fontWeight: 700,
          letterSpacing: -1.5,
          lineHeight: 1.08,
          marginTop: 20,
          textAlign: "center",
        }}
      >
        Clear 40 newsletters in one pass
      </div>
      <div
        style={{
          color: "rgba(255,255,255,.87)",
          fontSize: 18,
          lineHeight: 1.45,
          marginTop: 12,
          maxWidth: 780,
          textAlign: "center",
        }}
      >
        Gmail unsubscribes one sender at a time. Tick the ones you want gone — the lists you
        keep are never touched.
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
        {["12 languages", "No data collected", "Free & open source"].map((b) => (
          <div
            key={b}
            style={{
              color: C.white,
              fontSize: 14,
              fontWeight: 500,
              background: "rgba(255,255,255,.16)",
              border: "1px solid rgba(255,255,255,.26)",
              borderRadius: 999,
              padding: "8px 16px",
            }}
          >
            {b}
          </div>
        ))}
      </div>

      {/* Ölçek küçültülüyor: panel 1280×800'e tam sığsın, alt kenardan kesilmesin. */}
      <div
        style={{
          marginTop: 26,
          transform: "scale(.86)",
          transformOrigin: "top center",
          filter: "drop-shadow(0 26px 52px rgba(3,20,54,.5))",
        }}
      >
        <Panel selected={SELECTED} kept={KEPT} scrollTop={0} countLabel="14 subscriptions" />
      </div>
    </AbsoluteFill>
  </Sky>
);
