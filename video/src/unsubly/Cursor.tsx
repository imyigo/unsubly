import { interpolate, Easing, useCurrentFrame } from "remotion";

type Stop = { at: number; x: number; y: number };

/** Yumuşak geçişlerle duraklar arasında ilerleyen imleç; tıklamada halka çıkar. */
export const Cursor: React.FC<{
  stops: Stop[];
  clicks?: number[];
  hidden?: boolean;
}> = ({ stops, clicks = [], hidden }) => {
  const frame = useCurrentFrame();
  if (hidden) return null;

  const times = stops.map((s) => s.at);
  const x = interpolate(frame, times, stops.map((s) => s.x), {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });
  const y = interpolate(frame, times, stops.map((s) => s.y), {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.bezier(0.22, 1, 0.36, 1),
  });

  const ring = clicks.reduce((acc, c) => {
    const p = interpolate(frame, [c, c + 14], [0, 1], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
    return frame >= c && frame <= c + 14 ? p : acc;
  }, -1);

  const press = clicks.some((c) => frame >= c && frame < c + 5) ? 0.88 : 1;

  return (
    <div style={{ position: "absolute", left: x, top: y, zIndex: 60, pointerEvents: "none" }}>
      {ring >= 0 ? (
        <div
          style={{
            position: "absolute",
            left: -34 + 34 * ring,
            top: -34 + 34 * ring,
            width: 68 - 68 * ring,
            height: 68 - 68 * ring,
            borderRadius: "50%",
            border: "3px solid rgba(26,115,232,.9)",
            opacity: 1 - ring,
          }}
        />
      ) : null}
      <svg width="34" height="42" viewBox="0 0 24 30" style={{ scale: press, filter: "drop-shadow(0 3px 6px rgba(0,0,0,.45))" }}>
        <path d="M2 1.5 L2 22 L7.2 17.2 L10.8 25.5 L14.4 23.9 L10.8 15.8 L18 15.4 Z" fill="#fff" stroke="#202124" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    </div>
  );
};
