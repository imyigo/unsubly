import { interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage } from "../unsubly/Stage";
import { GmailWindow } from "../unsubly/Gmail";
import { Panel, contentY } from "../unsubly/Panel";
import { Overlay } from "../unsubly/Overlay";
import { SENDERS } from "../unsubly/theme";

const kept = ["GitHub", "Notion"];
const pool = SENDERS.map((s) => s.name).filter((n) => !kept.includes(n));

/** Sahne 6 — istediğin an durdurabilirsin. */
export const S6Cancel: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = (frame % 34) / 34;

  return (
    <Stage title="Stop it whenever" at={6}>
      <GmailWindow />
      <PanelHolder>
        <Panel selected={pool} kept={kept} scrollTop={contentY("GitHub") - 29} />
      </PanelHolder>
      <div style={{ position: "absolute", left: 120, right: 120, top: 356, bottom: 0, zIndex: 40 }}>
        <Overlay
          done={24}
          total={38}
          current="Netflix"
          opacity={interpolate(frame, [0, 6], [1, 1])}
          spin={(frame * 7) % 360}
          cancelGlow={glow}
        />
      </div>
    </Stage>
  );
};
