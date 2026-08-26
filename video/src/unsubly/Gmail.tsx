import { C, FONT, SENDERS } from "./theme";

/** Gmail'in abonelik sayfasının taklidi — tarayıcı çerçevesiyle birlikte. */
export const GmailWindow: React.FC<{
  removed?: string[];
  highlight?: string;
  children?: React.ReactNode;
}> = ({ removed = [], highlight, children }) => {
  const rows = SENDERS.filter((s) => !removed.includes(s.name));

  return (
    <div
      style={{
        position: "absolute",
        left: 120,
        right: 120,
        top: 300,
        height: 900,
        background: C.white,
        borderRadius: "20px 20px 0 0",
        boxShadow: "0 40px 100px rgba(0,0,0,.45)",
        overflow: "hidden",
        fontFamily: FONT,
      }}
    >
      <div
        style={{
          height: 56,
          background: C.lineSoft,
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "0 22px",
          borderBottom: "1px solid #e0e0e0",
        }}
      >
        {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
          <span key={c} style={{ width: 14, height: 14, borderRadius: "50%", background: c }} />
        ))}
        <div
          style={{
            flex: 1,
            height: 30,
            background: C.white,
            borderRadius: 999,
            marginLeft: 16,
            display: "flex",
            alignItems: "center",
            padding: "0 16px",
            fontSize: 15,
            color: C.grey,
          }}
        >
          mail.google.com/mail/u/0/#subscriptions
        </div>
      </div>

      <div style={{ padding: "28px 40px", position: "relative" }}>
        <div style={{ fontSize: 27, color: C.ink, marginBottom: 6 }}>Subscriptions</div>
        <div style={{ fontSize: 16, color: C.grey, marginBottom: 18 }}>
          Senders you receive regular email from
        </div>

        {rows.map((s) => {
          const on = highlight === s.name;
          return (
            <div
              key={s.name}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "13px 12px",
                borderBottom: `1px solid ${C.lineSoft}`,
                background: on ? "#f6faff" : "transparent",
                borderRadius: on ? 10 : 0,
              }}
            >
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: "50%",
                  background: s.color,
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: 17,
                  fontWeight: 500,
                  flexShrink: 0,
                }}
              >
                {s.name[0]}
              </div>
              <div style={{ width: 300, fontSize: 17, color: C.ink }}>{s.name}</div>
              <div style={{ flex: 1, fontSize: 15, color: C.grey }}>{s.mail}</div>
              <div style={{ width: 150, fontSize: 15, color: C.grey }}>{s.count}</div>
              <div
                style={{
                  border: `1px solid ${C.line}`,
                  borderRadius: 999,
                  padding: "8px 18px",
                  fontSize: 16,
                  color: C.blue,
                  background: C.white,
                }}
              >
                Unsubscribe
              </div>
            </div>
          );
        })}
        {children}
      </div>
    </div>
  );
};

/** Gmail'in "listeden çık" onay penceresi. */
export const ConfirmDialog: React.FC<{ sender: string; opacity: number; scale: number }> = ({
  sender,
  opacity,
  scale,
}) => (
  <div
    style={{
      position: "absolute",
      inset: 0,
      background: "rgba(0,0,0,.32)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      opacity,
      fontFamily: FONT,
      zIndex: 20,
    }}
  >
    <div
      style={{
        background: C.white,
        borderRadius: 20,
        padding: 36,
        width: 620,
        boxShadow: "0 24px 60px rgba(0,0,0,.35)",
        scale,
      }}
    >
      <div style={{ fontSize: 26, color: C.ink, marginBottom: 12 }}>
        Unsubscribe from {sender}?
      </div>
      <div style={{ fontSize: 17, color: C.grey, lineHeight: 1.5 }}>
        You will stop receiving email from this sender.
      </div>
      <div style={{ display: "flex", gap: 12, justifyContent: "flex-end", marginTop: 28 }}>
        <div style={{ padding: "10px 20px", borderRadius: 999, fontSize: 17, color: C.blue }}>
          Cancel
        </div>
        <div
          style={{
            padding: "10px 20px",
            borderRadius: 999,
            fontSize: 17,
            color: C.white,
            background: C.blue,
          }}
        >
          Unsubscribe from list
        </div>
      </div>
    </div>
  </div>
);
