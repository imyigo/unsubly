import { AbsoluteFill } from "remotion";
import { C, FONT, SENDERS } from "../unsubly/theme";
import { Panel, contentY, type Lang } from "../unsubly/Panel";
import { Overlay } from "../unsubly/Overlay";

/* Web Store ekran görüntüleri — 1280×800, alfa kanalsız.
 * Panel gerçek eklentinin birebir ölçüsünde (380px) ve metinleri
 * locales/ dosyalarından geldiği için görsel üründen şaşmıyor. */

const FRAME = { left: 72, top: 210, width: 1136 };
const PANEL = { left: 805, top: 240 };
const OVERLAY_SCALE = 0.62;

const Backdrop: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      fontFamily: FONT,
      background: `linear-gradient(135deg, ${C.blue} 0%, ${C.blueDeep} 55%, ${C.blueInk} 100%)`,
      overflow: "hidden",
    }}
  >
    <div
      style={{
        position: "absolute",
        width: 900,
        height: 900,
        borderRadius: "50%",
        filter: "blur(140px)",
        background: "rgba(138,180,248,.28)",
        top: -420,
        right: -280,
      }}
    />
    {children}
  </AbsoluteFill>
);

const Caption: React.FC<{ title: string; sub: string }> = ({ title, sub }) => (
  <div style={{ position: "absolute", left: 72, top: 48, right: 72 }}>
    <div
      style={{
        fontSize: 40,
        fontWeight: 700,
        color: C.white,
        letterSpacing: -1.3,
        lineHeight: 1.1,
      }}
    >
      {title}
    </div>
    <div
      style={{
        fontSize: 15.5,
        lineHeight: 1.55,
        color: "rgba(255,255,255,.87)",
        marginTop: 12,
        maxWidth: 780,
      }}
    >
      {sub}
    </div>
  </div>
);

/** Gmail'in abonelik sayfası — tarayıcı çerçevesiyle, ekranın altına taşarak. */
const Window: React.FC<{ lang?: Lang; dim?: boolean; children?: React.ReactNode }> = ({
  lang = "en",
  dim = false,
  children,
}) => {
  const heading = lang === "tr" ? "Abonelikler" : "Subscriptions";
  const subheading =
    lang === "tr" ? "Düzenli e-posta aldığınız gönderenler" : "Senders you receive regular email from";
  const unsub = lang === "tr" ? "Abonelikten çık" : "Unsubscribe";

  return (
    <div
      style={{
        position: "absolute",
        left: FRAME.left,
        top: FRAME.top,
        width: FRAME.width,
        height: 800 - FRAME.top,
        background: C.white,
        borderRadius: "12px 12px 0 0",
        boxShadow: "0 30px 70px rgba(3,20,54,.45)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          height: 42,
          background: C.lineSoft,
          display: "flex",
          alignItems: "center",
          gap: 7,
          padding: "0 16px",
          borderBottom: "1px solid #e0e0e0",
        }}
      >
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <span key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />
        ))}
        <div
          style={{
            flex: 1,
            height: 24,
            background: C.white,
            borderRadius: 999,
            marginLeft: 12,
            display: "flex",
            alignItems: "center",
            padding: "0 12px",
            fontSize: 11.5,
            color: C.grey,
          }}
        >
          mail.google.com/mail/u/0/#subscriptions
        </div>
      </div>

      <div style={{ padding: "22px 32px", opacity: dim ? 0.45 : 1 }}>
        <div style={{ fontSize: 21, color: C.ink }}>{heading}</div>
        <div style={{ fontSize: 12.5, color: C.grey, marginTop: 3, marginBottom: 12 }}>
          {subheading}
        </div>
        {SENDERS.slice(0, 9).map((s) => (
          <div
            key={s.name}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "9px 6px",
              borderBottom: `1px solid ${C.lineSoft}`,
            }}
          >
            <div
              style={{
                width: 30,
                height: 30,
                borderRadius: "50%",
                background: s.color,
                color: "#fff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 13,
                fontWeight: 500,
                flexShrink: 0,
              }}
            >
              {s.name[0]}
            </div>
            <div style={{ width: 210, fontSize: 13, color: C.ink }}>{s.name}</div>
            <div style={{ flex: 1, fontSize: 12, color: C.grey }}>{s.mail}</div>
            <div style={{ width: 100, fontSize: 12, color: C.grey }}>{s.count}</div>
            <div
              style={{
                border: `1px solid ${C.line}`,
                borderRadius: 999,
                padding: "6px 14px",
                fontSize: 12,
                color: C.blue,
              }}
            >
              {unsub}
            </div>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
};

const Holder: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div style={{ position: "absolute", left: PANEL.left, top: PANEL.top }}>{children}</div>
);

const KEPT = ["Figma", "GitHub"];
const ALL = SENDERS.map((s) => s.name);

export const Shot1Bulk: React.FC = () => (
  <Backdrop>
    <Caption
      title="Clear 40 newsletters in one pass"
      sub="Gmail unsubscribes one sender at a time. Unsubly does the whole list — you just tick the boxes."
    />
    <Window />
    <Holder>
      <Panel selected={ALL.slice(0, 11)} scrollTop={0} />
    </Holder>
  </Backdrop>
);

export const Shot2Sorted: React.FC = () => (
  <Backdrop>
    <Caption
      title="Sorted A–Z, so you can actually find things"
      sub="Every sender grouped under a letter heading, with the address and message count in plain sight."
    />
    <Window />
    <Holder>
      <Panel selected={ALL} scrollTop={contentY("Canva") - 29} />
    </Holder>
  </Backdrop>
);

export const Shot3Protect: React.FC = () => (
  <Backdrop>
    <Caption
      title="Keep the lists you actually read"
      sub="Mark a sender as protected and it is locked out of every future run — permanently, by address."
    />
    <Window />
    <Holder>
      <Panel selected={ALL} kept={KEPT} scrollTop={contentY("Figma") - 29} />
    </Holder>
  </Backdrop>
);

export const Shot4Progress: React.FC = () => (
  <Backdrop>
    <Caption
      title="Watch it work — and stop it any time"
      sub="One calm progress screen instead of forty dialogs. Cancel halts within a second, leaving nothing half-done."
    />
    <Window dim />
    <Holder>
      <Panel selected={ALL} kept={KEPT} scrollTop={contentY("Figma") - 29} />
    </Holder>
    {/* Perde 1920×1080 için ölçülendirildi; pencere alanına ölçekleyerek sığdır. */}
    <div
      style={{
        position: "absolute",
        left: FRAME.left,
        top: FRAME.top + 42,
        width: FRAME.width,
        height: 800 - FRAME.top - 42,
        overflow: "hidden",
      }}
    >
      <div
        style={{
          width: FRAME.width / OVERLAY_SCALE,
          height: (800 - FRAME.top - 42) / OVERLAY_SCALE,
          transform: `scale(${OVERLAY_SCALE})`,
          transformOrigin: "top left",
        }}
      >
        <Overlay done={25} total={38} current="LinkedIn Jobs" opacity={1} spin={140} />
      </div>
    </div>
  </Backdrop>
);

export const Shot5Private: React.FC = () => (
  <Backdrop>
    <Caption
      title="Your inbox stays yours"
      sub="No account, no sign-in, no server. Everything happens in your own browser — in 12 languages, whichever you pick."
    />
    <Window lang="tr" />
    <Holder>
      <Panel
        lang="tr"
        langDisplay="Türkçe"
        selected={ALL.filter((n) => !KEPT.includes(n))}
        kept={KEPT}
        scrollTop={0}
        log={["Uber", "Spotify"]}
      />
    </Holder>
  </Backdrop>
);

export const SHOTS = [
  ["01-bulk-unsubscribe", Shot1Bulk],
  ["02-sorted-a-z", Shot2Sorted],
  ["03-protected-senders", Shot3Protect],
  ["04-progress-and-cancel", Shot4Progress],
  ["05-multilingual-private", Shot5Private],
] as const;
