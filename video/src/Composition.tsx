import { Composition, Folder } from "remotion";
import { TransitionSeries, linearTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { FPS } from "./unsubly/theme";
import { S1Pain } from "./scenes/S1Pain";
import { S2Meet } from "./scenes/S2Meet";
import { S3Protect } from "./scenes/S3Protect";
import { S4Select } from "./scenes/S4Select";
import { S5Run } from "./scenes/S5Run";
import { S6Cancel } from "./scenes/S6Cancel";
import { S7Done } from "./scenes/S7Done";
import { S8Outro } from "./scenes/S8Outro";
import { PromoSmall, PromoMarquee, PromoWide } from "./promo/Tiles";
import { SHOTS } from "./store/Shots";

const SCENES = [
  { id: "S1Pain", c: S1Pain, d: 150 },
  { id: "S2Meet", c: S2Meet, d: 96 },
  { id: "S3Protect", c: S3Protect, d: 126 },
  { id: "S4Select", c: S4Select, d: 108 },
  { id: "S5Run", c: S5Run, d: 180 },
  { id: "S6Cancel", c: S6Cancel, d: 78 },
  { id: "S7Done", c: S7Done, d: 114 },
  { id: "S8Outro", c: S8Outro, d: 126 },
];

const XFADE = 12;
export const TOTAL = SCENES.reduce((a, s) => a + s.d, 0) - XFADE * (SCENES.length - 1);

export const UnsublyPromo: React.FC = () => (
  <TransitionSeries>
    {SCENES.flatMap((s, i) => {
      const Comp = s.c;
      const seq = (
        <TransitionSeries.Sequence key={s.id} durationInFrames={s.d} name={s.id}>
          <Comp />
        </TransitionSeries.Sequence>
      );
      return i === SCENES.length - 1
        ? [seq]
        : [
            seq,
            <TransitionSeries.Transition
              key={s.id + "-t"}
              presentation={fade()}
              timing={linearTiming({ durationInFrames: XFADE })}
            />,
          ];
    })}
  </TransitionSeries>
);

export const MyComposition: React.FC = () => (
  <>
    <Composition
      id="UnsublyPromo"
      component={UnsublyPromo}
      durationInFrames={TOTAL}
      fps={FPS}
      width={1920}
      height={1080}
    />
    <Folder name="Store">
      <Composition id="PromoSmall" component={PromoSmall} durationInFrames={1} fps={FPS} width={440} height={280} />
      <Composition id="PromoMarquee" component={PromoMarquee} durationInFrames={1} fps={FPS} width={1400} height={560} />
      <Composition id="PromoWide" component={PromoWide} durationInFrames={1} fps={FPS} width={1280} height={800} />
      {SHOTS.map(([id, comp]) => (
        <Composition key={id} id={id} component={comp} durationInFrames={1} fps={FPS} width={1280} height={800} />
      ))}
    </Folder>
    <Folder name="Scenes">
      {SCENES.map((s) => (
        <Composition
          key={s.id}
          id={s.id}
          component={s.c}
          durationInFrames={s.d}
          fps={FPS}
          width={1920}
          height={1080}
        />
      ))}
    </Folder>
  </>
);
