import { C, FONT, SENDERS, Sender } from "./theme";
import en from "../../../locales/en.json";
import tr from "../../../locales/tr.json";

/* Panel metinleri eklentinin kendi çeviri dosyalarından geliyor: tanıtım
 * görselleri ürünün gerçekte yazdığından şaşmasın. */
const STRINGS: Record<string, Record<string, string>> = { en, tr };
export type Lang = "en" | "tr";

const letterOf = (n: string) => n[0].toUpperCase();

type T = (key: string, ...subs: (string | number)[]) => string;

const translator =
  (lang: Lang): T =>
  (key, ...subs) =>
    (STRINGS[lang][key] ?? key).replace(/\$(\d+)/g, (_, i) => String(subs[Number(i) - 1] ?? ""));

/** Sabit yükseklikler: imleç hedefleri bu sayılardan hesaplanıyor. */
export const HEADER_H = 52;
export const TOOLBAR_H = 116; // üç satır: seç/gecikme, yedek mod, dil
export const LIST_H = 250;
export const LIST_TOP = HEADER_H + TOOLBAR_H;

/** Liste içeriğindeki bir öğenin panel içi y koordinatı. */
export const HEAD_H = 29;
export const ROW_H = 47;
export const contentY = (name: string) => {
  let y = 8;
  let letter = "";
  for (const s of SENDERS) {
    const l = letterOf(s.name);
    if (l !== letter) {
      letter = l;
      y += HEAD_H;
    }
    if (s.name === name) return y;
    y += ROW_H;
  }
  return y;
};

/** Eklentinin gerçek panelinin birebir karşılığı (380px doğal genişlik). */
export const Panel: React.FC<{
  selected?: string[];
  kept?: string[];
  scrollTop?: number;
  log?: string[];
  countLabel?: string;
  lang?: Lang;
  langDisplay?: string;
}> = ({
  selected = [],
  kept = [],
  scrollTop = 0,
  log = [],
  countLabel,
  lang = "en",
  langDisplay,
}) => {
  const n = selected.filter((s) => !kept.includes(s)).length;
  const t = translator(lang);

  const items: React.ReactNode[] = [];
  let letter = "";
  for (const s of SENDERS) {
    const l = letterOf(s.name);
    if (l !== letter) {
      letter = l;
      items.push(
        <div
          key={"h" + l}
          style={{
            padding: "12px 16px 4px",
            fontSize: 11,
            fontWeight: 500,
            color: C.blue,
            letterSpacing: 0.8,
          }}
        >
          {l}
        </div>
      );
    }
    items.push(
      <Row key={s.name} s={s} on={selected.includes(s.name)} keep={kept.includes(s.name)} t={t} />
    );
  }

  return (
    <div
      style={{
        width: 380,
        display: "flex",
        flexDirection: "column",
        background: C.white,
        color: C.ink,
        border: `1px solid #dadce0`,
        borderRadius: 16,
        boxShadow: "0 12px 32px rgba(60,64,67,.28)",
        overflow: "hidden",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 8,
          padding: "0 16px",
          height: HEADER_H,
          boxSizing: "border-box",
          borderBottom: `1px solid ${C.line}`,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 500, flex: 1, letterSpacing: -0.1 }}>
          {t("panelTitle")}
        </div>
        <div style={{ fontSize: 12, color: C.grey }}>{countLabel ?? t("countLabel", 14)}</div>
        <div style={{ fontSize: 18, color: C.grey, width: 26, textAlign: "center" }}>⟳</div>
        <div style={{ fontSize: 16, color: C.grey, width: 26, textAlign: "center" }}>✕</div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 8,
          padding: "0 16px",
          height: TOOLBAR_H,
          boxSizing: "border-box",
          borderBottom: `1px solid ${C.line}`,
        }}
      >
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <Pill>{t("selectAll")}</Pill>
          <Pill>{t("clearSel")}</Pill>
          <div style={{ flex: 1 }} />
          <div style={{ fontSize: 11, color: C.grey }}>{t("delayLabel")}</div>
          <div
            style={{
              width: 56,
              padding: "4px 6px",
              border: `1px solid #dadce0`,
              borderRadius: 8,
              fontSize: 11,
              textAlign: "right",
            }}
          >
            1500
          </div>
          <div style={{ fontSize: 11, color: C.grey }}>ms</div>
        </div>

        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.grey }}>{t("fallbackLabel")}</span>
          <Select>{t("fallbackSkip")}</Select>
        </div>

        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ fontSize: 11, color: C.grey }}>{t("langLabel")}</span>
          <Select>{langDisplay ?? (lang === "en" ? t("langAuto") : "Türkçe")}</Select>
        </div>
      </div>

      {/* Açık yükseklik şart: içerik mutlak konumlu olduğu için flex:1 sıfıra çöküyor. */}
      <div style={{ height: LIST_H, overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: -scrollTop, padding: "8px 0" }}>
          {items}
        </div>
      </div>

      <div
        style={{
          borderTop: `1px solid ${C.line}`,
          padding: 16,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}
      >
        <div
          style={{
            background: n ? C.blue : C.line,
            color: n ? C.white : "#9aa0a6",
            borderRadius: 999,
            padding: "10px 16px",
            fontSize: 13,
            fontWeight: 500,
            textAlign: "center",
          }}
        >
          {n ? t("startN", n) : t("startEmpty")}
        </div>
        {log.length ? (
          <div style={{ fontSize: 11, lineHeight: "16px" }}>
            {log.map((l) => (
              <div key={l} style={{ color: C.green }}>
                {t("logUnsubscribed", l)}
              </div>
            ))}
          </div>
        ) : null}
        <div style={{ textAlign: "center", fontSize: 10, color: C.greyLight, paddingTop: 4 }}>
          {t("credit")}
        </div>
      </div>
    </div>
  );
};

/** Native <select> görünümü: kenarlık + sağda ok. */
const Select: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 8,
      border: `1px solid #dadce0`,
      borderRadius: 8,
      padding: "4px 8px",
      fontSize: 11,
      color: C.ink,
      background: C.white,
    }}
  >
    <span>{children}</span>
    <span style={{ color: C.grey, fontSize: 9 }}>▾</span>
  </div>
);

const Pill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div
    style={{
      border: `1px solid #dadce0`,
      borderRadius: 999,
      padding: "6px 12px",
      fontSize: 12,
      fontWeight: 500,
      color: C.blue,
    }}
  >
    {children}
  </div>
);

const Row: React.FC<{ s: Sender; on: boolean; keep: boolean; t: T }> = ({ s, on, keep, t }) => (
  <div
    style={{
      display: "flex",
      alignItems: "flex-start",
      gap: 12,
      padding: "8px 16px",
      opacity: keep ? 0.55 : 1,
    }}
  >
    <div
      style={{
        width: 16,
        height: 16,
        marginTop: 2,
        borderRadius: 3,
        border: on && !keep ? `1px solid ${C.blue}` : "2px solid #5f6368",
        background: on && !keep ? C.blue : "transparent",
        color: C.white,
        fontSize: 12,
        lineHeight: "14px",
        textAlign: "center",
        flexShrink: 0,
      }}
    >
      {on && !keep ? "✓" : ""}
    </div>
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: 13, lineHeight: "18px" }}>{s.name}</div>
      <div style={{ fontSize: 11, color: C.grey }}>
        {keep ? t("kept") + " · " : ""}
        {s.mail} · {s.count}
      </div>
    </div>
    <div
      style={{
        fontSize: 12,
        lineHeight: "18px",
        color: keep ? C.green : C.grey,
        fontWeight: keep ? 500 : 400,
      }}
    >
      {keep ? "✓ " + t("kept") : t("keep")}
    </div>
  </div>
);
