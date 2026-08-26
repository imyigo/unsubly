import { interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage, px } from "../unsubly/Stage";
import { contentY } from "../unsubly/Panel";
import { GmailWindow } from "../unsubly/Gmail";
import { Panel } from "../unsubly/Panel";
import { Cursor } from "../unsubly/Cursor";
import { SENDERS } from "../unsubly/theme";

/** Sahne 4 — "Tümünü seç" ile kalanların işaretlenmesi. */
export const S4Select: React.FC = () => {
  const frame = useCurrentFrame();
  const kept = ["GitHub", "Notion"];
  const pool = SENDERS.map((s) => s.name).filter((n) => !kept.includes(n));
  const shown = Math.round(
    interpolate(frame, [40, 74], [0, pool.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const target = px(53, 26);

  return (
    <Stage title="Tick the rest in one click" sub="Select all skips every protected sender.">
      <GmailWindow />
      <PanelHolder>
        <Panel selected={pool.slice(0, shown)} kept={kept} scrollTop={contentY("GitHub") - 29} />
      </PanelHolder>
      <Cursor
        stops={[
          { at: 0, x: 1500, y: 1000 },
          { at: 32, x: target.x, y: target.y },
          { at: 105, x: target.x, y: target.y },
        ]}
        clicks={[38]}
      />
    </Stage>
  );
};
