import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Stage } from "../unsubly/Stage";
import { ConfirmDialog, GmailWindow } from "../unsubly/Gmail";
import { Cursor } from "../unsubly/Cursor";

/** Sahne 1 — Gmail'de tek tek abonelikten çıkma zahmeti. */
export const S1Pain: React.FC = () => {
  const frame = useCurrentFrame();

  const dialogIn = interpolate(frame, [46, 58], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
  const dialogOut = interpolate(frame, [86, 94], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const removed = frame > 96 ? ["Airbnb"] : [];

  return (
    <Stage
      title="Gmail makes you click 40 times"
      sub="One sender, one dialog, one confirmation. Then again."
    >
      <GmailWindow removed={removed} highlight={frame < 96 ? "Airbnb" : undefined}>
        <ConfirmDialog sender="Airbnb" opacity={dialogIn * dialogOut} scale={0.94 + 0.06 * dialogIn} />
      </GmailWindow>

      <Cursor
        stops={[
          { at: 0, x: 1600, y: 980 },
          { at: 34, x: 1684, y: 506 },
          { at: 60, x: 1684, y: 506 },
          { at: 80, x: 1150, y: 852 },
          { at: 130, x: 1150, y: 852 },
        ]}
        clicks={[38, 84]}
      />

      <div
        style={{
          position: "absolute",
          right: 130,
          top: 300,
          fontSize: 40,
          fontWeight: 500,
          color: "#fff",
          background: "rgba(217,48,37,.92)",
          padding: "12px 26px",
          borderRadius: 999,
          opacity: interpolate(frame, [104, 116], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
          zIndex: 50,
        }}
      >
        39 to go…
      </div>
    </Stage>
  );
};
