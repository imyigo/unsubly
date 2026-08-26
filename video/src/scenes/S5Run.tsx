import { interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage, px } from "../unsubly/Stage";
import { GmailWindow } from "../unsubly/Gmail";
import { Panel, contentY, LIST_TOP, LIST_H } from "../unsubly/Panel";
import { Overlay } from "../unsubly/Overlay";
import { Cursor } from "../unsubly/Cursor";
import { SENDERS } from "../unsubly/theme";

const TOTAL = 38;
const kept = ["GitHub", "Notion"];
const pool = SENDERS.map((s) => s.name).filter((n) => !kept.includes(n));

/** Sahne 5 — işlem perdesi: sayaç ilerler, sayfa kararır. */
export const S5Run: React.FC = () => {
  const frame = useCurrentFrame();
  const target = px(190, LIST_TOP + LIST_H + 34);

  const opacity = interpolate(frame, [26, 40], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const done = Math.round(
    interpolate(frame, [40, 160], [0, TOTAL], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const current = pool[Math.min(pool.length - 1, Math.floor(done / 3.3))];

  return (
    <Stage title="Watch it work" sub="A calm progress screen, not forty flashing dialogs.">
      <GmailWindow />
      <PanelHolder>
        <Panel selected={pool} kept={kept} scrollTop={contentY("GitHub") - 29} />
      </PanelHolder>

      <div style={{ position: "absolute", left: 120, right: 120, top: 356, bottom: 0, zIndex: 40 }}>
        <Overlay
          done={done}
          total={TOTAL}
          current={current}
          opacity={opacity}
          spin={(frame * 7) % 360}
        />
      </div>

      <Cursor stops={[{ at: 0, x: target.x, y: target.y }]} clicks={[8]} hidden={frame > 30} />
    </Stage>
  );
};
