import { Easing, interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage } from "../unsubly/Stage";
import { GmailWindow } from "../unsubly/Gmail";
import { Panel } from "../unsubly/Panel";

/** Sahne 2 — panel sağdan kayarak gelir. */
export const S2Meet: React.FC = () => {
  const frame = useCurrentFrame();
  const slide = interpolate(frame, [4, 30], [760, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });

  return (
    <Stage title="Meet Unsubly" sub="It clears the whole list in one pass.">
      <GmailWindow />
      <PanelHolder slide={slide}>
        <Panel />
      </PanelHolder>
    </Stage>
  );
};
