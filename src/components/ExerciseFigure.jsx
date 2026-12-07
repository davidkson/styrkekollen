import { useEffect, useState } from "react";
import { VIEW_W, VIEW_H, FLOOR, SEG, skeleton, musclePoints, frameAt, stillFrame, guideDuration } from "../lib/figure";

// Animated stick figure for an exercise guide (src/data/exerciseGuides.js).
// Poses come from src/lib/figure.js; this file only draws them and runs the clock.

const n = (v) => Math.round(v * 10) / 10;
const pt = (p) => `${n(p[0])} ${n(p[1])}`;
const path = (...pts) => `M${pts.map(pt).join("L")}`;

function Props({ props }) {
  return props.map((p, i) => {
    if (p.kind === "box") {
      return <rect key={i} className="fig-box" x={p.x} y={p.y} width={p.w} height={p.h} rx="3" />;
    }
    if (p.kind === "knob") {
      return <circle key={i} className="fig-knob" cx={p.at[0]} cy={p.at[1]} r="5" />;
    }
    return <path key={i} className={`fig-${p.kind}`} d={path(p.from, p.to)} />;
  });
}

function Limb({ limb, far, foot }) {
  const d = foot
    ? `${path(limb.root, limb.mid, limb.end)}${path(limb.heel, limb.toe)}`
    : path(limb.root, limb.mid, limb.end);
  return <path className={far ? "fig-limb fig-limb--far" : "fig-limb"} d={d} />;
}

// Dumbbell across the forearm's end: handle plus two plates, turning with the forearm
function Dumbbell({ limb, side }) {
  const [x, y] = limb.end;
  if (side) {
    return (
      <g className="fig-gear">
        <circle cx={n(x)} cy={n(y)} r="9" />
        <circle className="fig-gear-hub" cx={n(x)} cy={n(y)} r="3.5" />
      </g>
    );
  }
  const angle = (Math.atan2(limb.end[1] - limb.mid[1], limb.end[0] - limb.mid[0]) * 180) / Math.PI + 90;
  return (
    <g className="fig-gear" transform={`translate(${n(x)} ${n(y)}) rotate(${n(angle)})`}>
      <rect x="-12" y="-1.75" width="24" height="3.5" rx="1.5" />
      <rect x="-16" y="-6" width="6" height="12" rx="2" />
      <rect x="10" y="-6" width="6" height="12" rx="2" />
    </g>
  );
}

function Plate({ at, r, held }) {
  return <circle className={held ? "fig-plate fig-plate--held" : "fig-plate"} cx={n(at[0])} cy={n(at[1])} r={r} />;
}

function Band({ from, to }) {
  return <path className="fig-band" d={path(from, to)} />;
}

function Body({ sk }) {
  if (sk.view === "side") {
    return (
      <>
        <path className="fig-torso" d={path(sk.hip, sk.shoulder)} />
        <circle className="fig-head" cx={n(sk.head[0])} cy={n(sk.head[1])} r={SEG.head} />
      </>
    );
  }
  return (
    <>
      <path className="fig-torso fig-torso--front" d={`${path(sk.shoulderL, sk.shoulderR)}${path(sk.shoulder, sk.hip)}${path(sk.hipL, sk.hipR)}`} />
      <circle className="fig-head" cx={n(sk.head[0])} cy={n(sk.head[1])} r={SEG.head} />
    </>
  );
}

function Highlight({ points, effort }) {
  const r = n(10 + 5 * effort);
  const opacity = Math.round((0.18 + 0.52 * effort) * 100) / 100;
  return points.map((p, i) => (
    <circle key={i} className="fig-muscle" cx={n(p[0])} cy={n(p[1])} r={r} style={{ opacity }} />
  ));
}

export function FigureSvg({ guide, frame }) {
  const sk = skeleton(guide.view, frame.pose);
  const side = sk.view === "side";
  const hands = sk.arms.map((a) => a.end);
  const barbell = guide.equipment === "barbell";
  const dumbbell = guide.equipment === "dumbbell";
  const band = guide.equipment === "band";
  const plate = guide.equipment === "plate";

  return (
    <svg className="fig-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-label="Animerad rörelse">
      <path className="fig-floor" d={`M16 ${FLOOR}H${VIEW_W - 16}`} />
      <Props props={guide.props ?? []} />
      {band && guide.anchor && <Band from={guide.anchor} to={hands[0]} />}
      {barbell && <Plate at={hands[0]} r={guide.plate ?? 24} />}
      <Highlight points={musclePoints(sk, guide.muscles)} effort={frame.effort} />
      {sk.farLegs.map((l, i) => <Limb key={i} limb={l} far foot />)}
      {sk.farArms.map((a, i) => <Limb key={i} limb={a} far />)}
      {side && <Limb limb={sk.legs[0]} foot />}
      {!side && sk.legs.map((l, i) => <Limb key={i} limb={l} foot />)}
      <Body sk={sk} />
      {sk.arms.map((a, i) => <Limb key={i} limb={a} />)}
      {dumbbell && sk.arms.map((a, i) => <Dumbbell key={i} limb={a} side={side} />)}
      {band && !guide.anchor && <Band from={hands[0]} to={hands[1]} />}
      {plate && <Plate at={[(hands[0][0] + hands[1][0]) / 2, (hands[0][1] + hands[1][1]) / 2]} r={11} held />}
      {barbell && <circle className="fig-gear-hub" cx={n(hands[0][0])} cy={n(hands[0][1])} r="3.5" />}
    </svg>
  );
}

// Loops the guide's steps with requestAnimationFrame while `playing`. With
// `still` (reduced motion, not yet started) the guide's key pose is shown.
export default function ExerciseFigure({ guide, playing, still }) {
  const [time, setTime] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const total = guideDuration(guide);
    let raf;
    let last = null;
    function tick(now) {
      if (last !== null) {
        const dt = Math.min(0.1, (now - last) / 1000);
        setTime((t) => (t + dt) % total);
      }
      last = now;
      raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, guide]);

  const frame = still ? stillFrame(guide) : frameAt(guide, time);

  return (
    <div className="fig">
      <div className="fig-phase" aria-hidden="true">{frame.label}</div>
      <FigureSvg guide={guide} frame={frame} />
    </div>
  );
}
