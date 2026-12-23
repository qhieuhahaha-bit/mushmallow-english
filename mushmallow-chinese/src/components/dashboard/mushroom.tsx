/** Half the width of the cap, its height, half the width of the stem and its height, for each stage. */
const SIZES = [
  { cap: 0, dome: 0, stem: 0, height: 0 },
  { cap: 17, dome: 17, stem: 10, height: 22 },
  { cap: 27, dome: 26, stem: 14, height: 30 },
  { cap: 36, dome: 34, stem: 17, height: 36 },
  { cap: 45, dome: 42, stem: 20, height: 43 },
  { cap: 54, dome: 50, stem: 23, height: 50 },
] as const;

const GROUND = 146;
/** Places on the cap, as a share of its half width and height. The first ones show on small caps. */
const SPOTS = [
  [-0.35, 0.5, 0.15],
  [0.3, 0.68, 0.13],
  [0.62, 0.28, 0.1],
  [0, 0.24, 0.09],
  [-0.72, 0.2, 0.08],
] as const;

function Fungus({ size, x, awake }: { size: number; x: number; awake: boolean }) {
  const { cap, dome, stem, height } = SIZES[size] ?? SIZES[1];
  const rim = GROUND - height;
  const eyes = rim + height * 0.42;
  const gap = stem * 0.45;
  const eye = 1.2 + stem * 0.07;
  return (
    <g transform={`translate(${x} 0)`}>
      <path
        d={`M${-stem * 0.8} ${rim - 4} C${-stem * 0.8} ${rim + height * 0.4} ${-stem * 1.2} ${GROUND - 8} ${-stem} ${GROUND} H${stem} C${stem * 1.2} ${GROUND - 8} ${stem * 0.8} ${rim + height * 0.4} ${stem * 0.8} ${rim - 4} Z`}
        className="fill-mushroom-stem stroke-mushroom-face/25"
      />
      <path
        d={`M${-cap} ${rim} C${-cap} ${rim - dome * 1.33} ${cap} ${rim - dome * 1.33} ${cap} ${rim} Q0 ${rim + cap * 0.22} ${-cap} ${rim} Z`}
        className="fill-primary stroke-card"
        strokeWidth={2}
      />
      {SPOTS.slice(0, size).map(([dx, dy, r]) => (
        <ellipse
          key={dx}
          cx={dx * cap}
          cy={rim - dy * dome}
          rx={r * cap}
          ry={r * cap * 0.8}
          className="fill-mushroom-stem"
        />
      ))}
      <g className="fill-none stroke-mushroom-face" strokeWidth={1 + stem * 0.05} strokeLinecap="round">
        {[-gap, gap].map((dx) =>
          awake ? (
            <circle key={dx} cx={dx} cy={eyes} r={eye} className="fill-mushroom-face stroke-none" />
          ) : (
            <path key={dx} d={`M${dx - eye * 1.4} ${eyes} q${eye * 1.4} ${eye * 1.6} ${eye * 2.8} 0`} />
          ),
        )}
        {awake && <path d={`M${-eye * 1.3} ${eyes + eye * 2} q${eye * 1.3} ${eye * 1.8} ${eye * 2.6} 0`} />}
      </g>
      {[-1, 1].map((side) => (
        <circle
          key={side}
          cx={side * stem * 0.68}
          cy={eyes + eye * 2.2}
          r={eye * 0.9}
          className="fill-mushroom-cheek"
        />
      ))}
    </g>
  );
}

/** A drawing only: the text beside it says which stage this is. */
export function Mushroom({ stage, awake, className }: { stage: number; awake: boolean; className?: string }) {
  return (
    <svg viewBox="0 40 180 118" aria-hidden className={className}>
      <ellipse cx={90} cy={GROUND + 1} rx={stage >= 6 ? 84 : 62} ry={9} className="fill-border" />
      {stage === 0 && (
        <g className="fill-primary">
          <circle cx={90} cy={140} r={6} />
          <circle cx={74} cy={144} r={3} />
          <circle cx={105} cy={145} r={3.5} />
        </g>
      )}
      {stage >= 7 && <Fungus size={2} x={150} awake={awake} />}
      {stage >= 1 && <Fungus size={Math.min(stage, 5)} x={90} awake={awake} />}
      {stage >= 6 && <Fungus size={stage === 6 ? 1 : 2} x={30} awake={awake} />}
      {stage >= 7 && <Fungus size={1} x={124} awake={awake} />}
    </svg>
  );
}
