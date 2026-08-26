import { Easing, interpolate, useCurrentFrame } from "remotion";
import { PanelHolder, Stage } from "../unsubly/Stage";
import { GmailWindow } from "../unsubly/Gmail";
import { Panel, contentY } from "../unsubly/Panel";

const LOG = ["Uber", "Spotify", "Netflix", "Medium Daily", "LinkedIn Jobs"];

/** Sahne 7 — sonuç: kalanlar korunmuş, gerisi gitmiş. */
export const S7Done: React.FC = () => {
  const frame = useCurrentFrame();
  const lines = Math.round(
    interpolate(frame, [6, 46], [0, LOG.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.bezier(0.16, 1, 0.3, 1),
    })
  );

  return (
    <Stage title="38 gone. 2 kept." sub="Forty clicks you did not have to make.">
      <GmailWindow removed={["Airbnb", "Amazon Deals", "Booking.com", "Canva", "Duolingo"]} />
      <PanelHolder>
        <Panel kept={["GitHub", "Notion"]} scrollTop={contentY("GitHub") - 29} log={LOG.slice(0, lines)} countLabel="9 subscriptions" />
      </PanelHolder>
    </Stage>
  );
};
