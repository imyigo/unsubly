import { interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage, rowPx } from "../unsubly/Stage";
import { GmailWindow } from "../unsubly/Gmail";
import { LIST_TOP, ROW_H, contentY } from "../unsubly/Panel";
import { Panel } from "../unsubly/Panel";
import { Cursor } from "../unsubly/Cursor";

/** Sahne 3 — alfabetik gruplama ve "koru" işareti. */
export const S3Protect: React.FC = () => {
  const frame = useCurrentFrame();
  const SCROLL = contentY("GitHub") - 29; // G başlığı listenin tepesinde dursun
  const scroll = interpolate(frame, [10, 46], [0, SCROLL], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const kept = frame > 74 ? ["GitHub"] : [];
  const target = rowPx(344, contentY("GitHub") + ROW_H / 2, SCROLL, LIST_TOP);

  return (
    <Stage
      title="Keep what you read"
      sub="Sorted A–Z. Protected senders are never touched."
    >
      <GmailWindow />
      <PanelHolder>
        <Panel scrollTop={scroll} kept={kept} />
      </PanelHolder>
      <Cursor
        stops={[
          { at: 0, x: 1500, y: 1000 },
          { at: 62, x: target.x, y: target.y },
          { at: 120, x: target.x, y: target.y },
        ]}
        clicks={[70]}
      />
    </Stage>
  );
};
