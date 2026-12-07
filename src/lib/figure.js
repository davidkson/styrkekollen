// Geometry for the animated exercise guide figure (src/components/ExerciseFigure.jsx).
//
// A pose is a set of numbers: the hip position, the torso angle and one spec per
// limb. Angles are absolute degrees in screen space: 0 points up, 90 right,
// 180 down. In side view the figure faces right (+x); in front view it faces the
// viewer and "arm"/"leg" are the limbs on the screen-right side, mirrored to the
// left unless armL/legL are given.
//
// A limb spec is either
//   [upperAngle, lowerAngle, scale?]        forward kinematics, or
//   { to: [x, y], bend: ±1 | 0, s, s2 }     two-bone IK to a target point.
// IK keeps hands on a bar and feet on the floor while the body moves. `bend`
// picks the side the elbow/knee goes to (0 = straight). `s` shortens the limb to
// fake foreshortening when it points into or out of the screen (`s2` sets the
// lower segment separately).

export const VIEW_W = 380;
export const VIEW_H = 300;
export const FLOOR = 282;

export const SEG = {
  torso: 60, // hip to shoulder
  neck: 20, // shoulder to head centre
  head: 11,
  upper: 37,
  fore: 35,
  thigh: 50,
  shin: 48,
  foot: 18, // ankle to toe
  heel: 6,
  shoulder: 22, // half shoulder width, front view
  hip: 10, // half hip width, front view
};

const RAD = Math.PI / 180;

export function dir(deg) {
  return [Math.sin(deg * RAD), -Math.cos(deg * RAD)];
}

function along(p, deg, len) {
  const [dx, dy] = dir(deg);
  return [p[0] + dx * len, p[1] + dy * len];
}

function angleOf(from, to) {
  return Math.atan2(to[0] - from[0], from[1] - to[1]) / RAD;
}

function plus(p, v, k = 1) {
  return [p[0] + v[0] * k, p[1] + v[1] * k];
}

function lerpPoint(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

function ik(root, target, l1, l2, bend) {
  const dx = target[0] - root[0];
  const dy = target[1] - root[1];
  const dist = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / dist;
  const uy = dy / dist;
  if (bend === 0) {
    const d = Math.min(dist, l1 + l2);
    const end = [root[0] + ux * d, root[1] + uy * d];
    return { mid: lerpPoint(root, end, l1 / (l1 + l2)), end, miss: dist - d };
  }
  const d = Math.min(Math.max(dist, Math.abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3);
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * bend;
  const mid = [root[0] + ux * a - uy * h, root[1] + uy * a + ux * h];
  const end = [root[0] + ux * d, root[1] + uy * d];
  return { mid, end, miss: Math.hypot(target[0] - end[0], target[1] - end[1]) };
}

function limb(root, spec, l1, l2) {
  if (Array.isArray(spec)) {
    const [a1, a2, s = 1] = spec;
    const mid = along(root, a1, l1 * s);
    return { root, mid, end: along(mid, a2, l2 * s), miss: 0 };
  }
  const { to, bend = 1, s = 1, s2 = s } = spec;
  return { root, ...ik(root, to, l1 * s, l2 * s2, bend) };
}

function mirrorSpec(spec, cx) {
  if (Array.isArray(spec)) {
    const [a1, a2, s] = spec;
    return s === undefined ? [-a1, -a2] : [-a1, -a2, s];
  }
  return { ...spec, to: [2 * cx - spec.to[0], spec.to[1]], bend: -(spec.bend ?? 1) };
}

// ─── Skeletons ───────────────────────────────────────────────────────────────

function sideLeg(hip, spec, foot) {
  const l = limb(hip, spec, SEG.thigh, SEG.shin);
  // Without an absolute foot angle the foot stays at a right angle to the shin
  const footAngle = foot ?? angleOf(l.mid, l.end) - 90;
  return { ...l, toe: along(l.end, footAngle, SEG.foot), heel: along(l.end, footAngle + 180, SEG.heel) };
}

function sideSkeleton(p) {
  const torso = p.torso ?? 0;
  const hip = p.hip;
  const shoulder = along(hip, torso, SEG.torso);
  const head = along(shoulder, torso + (p.neck ?? 0), SEG.neck);
  const arm = limb(shoulder, p.arm, SEG.upper, SEG.fore);
  const leg = sideLeg(hip, p.leg, p.foot);
  return {
    view: "side",
    torso,
    hip,
    shoulder,
    head,
    front: dir(torso + 90),
    arms: [arm],
    legs: [leg],
    farArms: p.armFar ? [limb(shoulder, p.armFar, SEG.upper, SEG.fore)] : [],
    farLegs: p.legFar ? [sideLeg(hip, p.legFar, p.footFar ?? p.foot)] : [],
  };
}

function frontLeg(hip, spec, side) {
  const l = limb(hip, spec, SEG.thigh, SEG.shin);
  return { ...l, toe: plus(l.end, [side * 7, 1]), heel: l.end };
}

function frontSkeleton(p) {
  const torso = p.torso ?? 0;
  const hip = p.hip;
  const cx = hip[0];
  const right = dir(torso + 90);
  const twist = (p.twist ?? 0) * RAD;
  const neckBase = along(hip, torso, SEG.torso * (p.ts ?? 1));
  // A twisted torso shows narrower shoulders, shifted toward the turn
  const shoulder = plus(neckBase, right, Math.sin(twist) * 6);
  const half = SEG.shoulder * Math.cos(twist);
  const shoulderR = plus(shoulder, right, half);
  const shoulderL = plus(shoulder, right, -half);
  const head = plus(along(shoulder, torso + (p.neck ?? 0), SEG.neck * (p.hs ?? 1)), right, Math.sin(twist) * 4);
  const hipR = plus(hip, right, SEG.hip);
  const hipL = plus(hip, right, -SEG.hip);
  return {
    view: "front",
    torso,
    hip,
    hipR,
    hipL,
    shoulder,
    shoulderR,
    shoulderL,
    head,
    right,
    arms: [
      limb(shoulderR, p.arm, SEG.upper, SEG.fore),
      limb(shoulderL, p.armL ?? mirrorSpec(p.arm, cx), SEG.upper, SEG.fore),
    ],
    legs: [
      frontLeg(hipR, p.leg, 1),
      frontLeg(hipL, p.legL ?? mirrorSpec(p.leg, cx), -1),
    ],
    farArms: [],
    farLegs: [],
  };
}

export function skeleton(view, pose) {
  return view === "front" ? frontSkeleton(pose) : sideSkeleton(pose);
}

// Centres of the highlight circles for the working muscles
export function musclePoints(sk, muscles) {
  const pts = [];
  const onTorso = (t, side, k) => plus(lerpPoint(sk.hip, sk.shoulder, t), side, k);
  for (const m of muscles) {
    if (sk.view === "side") {
      const back = [-sk.front[0], -sk.front[1]];
      const [arm] = sk.arms;
      const [leg] = sk.legs;
      const shin = lerpPoint(leg.mid, leg.end, 0.4);
      const calfSide = dir(angleOf(leg.mid, leg.end) + 90);
      const point = {
        shoulder: sk.shoulder,
        upperArm: lerpPoint(arm.root, arm.mid, 0.55),
        chest: onTorso(0.78, sk.front, 6),
        upperBack: onTorso(0.78, back, 5),
        lats: onTorso(0.6, back, 4),
        core: onTorso(0.35, sk.front, 5),
        glute: plus(sk.hip, back, 5),
        thigh: lerpPoint(leg.root, leg.mid, 0.5),
        hamstring: plus(lerpPoint(leg.root, leg.mid, 0.5), dir(angleOf(leg.root, leg.mid) + 90), 4),
        calf: plus(shin, calfSide, 4),
      }[m];
      if (point) pts.push(point);
    } else {
      const [armR, armL] = sk.arms;
      const [legR, legL] = sk.legs;
      const pair = {
        shoulder: [sk.shoulderR, sk.shoulderL],
        upperArm: [lerpPoint(armR.root, armR.mid, 0.5), lerpPoint(armL.root, armL.mid, 0.5)],
        lats: [onTorso(0.62, sk.right, 24), onTorso(0.62, sk.right, -24)],
        thigh: [lerpPoint(legR.root, legR.mid, 0.5), lerpPoint(legL.root, legL.mid, 0.5)],
        core: [onTorso(0.4, sk.right, 0)],
      }[m];
      if (pair) pts.push(...pair);
    }
  }
  return pts;
}

// ─── Timeline ────────────────────────────────────────────────────────────────
// guide.steps: [poseName, seconds, label, effort, ease?]. Each step moves from
// the previous step's pose (the last step's for the first one) to its own.

const EASE = {
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 2,
  linear: (t) => t,
};

function lerp(a, b, t) {
  if (typeof a === "number" && typeof b === "number") return a + (b - a) * t;
  if (Array.isArray(a) && Array.isArray(b)) return b.map((v, i) => lerp(a[i] ?? v, v, t));
  if (a && b && typeof a === "object" && typeof b === "object") {
    const out = {};
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
      out[k] = k in a && k in b ? lerp(a[k], b[k], t) : (b[k] ?? a[k]);
    }
    return out;
  }
  return t < 0.5 ? a : b;
}

// Defaults filled in so that every pose of a guide has the same keys, which
// keeps interpolation between a pose that sets a value and one that doesn't sane
const POSE_DEFAULTS = { torso: 0, neck: 0, ts: 1, hs: 1, twist: 0 };
const LIMB_KEYS = ["arm", "armL", "armFar", "leg", "legL", "legFar"];

export function resolvePose(guide, name) {
  const pose = { ...POSE_DEFAULTS, ...guide.base, ...guide.poses[name] };
  for (const key of LIMB_KEYS) {
    const spec = pose[key];
    if (spec && !Array.isArray(spec)) pose[key] = { bend: 1, s: 1, ...spec, s2: spec.s2 ?? spec.s ?? 1 };
  }
  return pose;
}

export function guideDuration(guide) {
  return guide.steps.reduce((sum, step) => sum + step[1], 0);
}

export function frameAt(guide, time) {
  const { steps } = guide;
  let start = 0;
  for (let i = 0; i < steps.length; i++) {
    const [to, d, label, effort, ease = "inOut"] = steps[i];
    if (time < start + d || i === steps.length - 1) {
      const prev = steps[(i - 1 + steps.length) % steps.length];
      const t = EASE[ease](Math.min(1, Math.max(0, (time - start) / d)));
      return {
        pose: lerp(resolvePose(guide, prev[0]), resolvePose(guide, to), t),
        effort: prev[3] + (effort - prev[3]) * t,
        label,
      };
    }
    start += d;
  }
  return null;
}

// Static frame for reduced motion: the guide's key position at full effort
export function stillFrame(guide) {
  const name = guide.still ?? guide.steps[0][0];
  const step = guide.steps.find((s) => s[0] === name);
  return { pose: resolvePose(guide, name), effort: 1, label: step?.[2] ?? "" };
}
