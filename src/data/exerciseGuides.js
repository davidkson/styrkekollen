import { exerciseKey } from "../lib/exerciseName";

// Animated technique guides, shown from the ⓘ button on an exercise card.
//
// Each guide is drawn by ExerciseFigure from joint angles (see src/lib/figure.js
// for the pose format). Coordinates are in a 380×300 viewBox with the floor at
// y = 282; a standing figure has its ankle at (190, 277).
//
//   match     patterns tested against the normalized (lowercase) exercise name;
//             guides are tried in order, so specific variants come first
//   view      "side" (figure faces right) or "front"
//   equipment "barbell" (plate at the hand, side view), "dumbbell", "band",
//             "plate" (one weight held in both hands), "none"
//   props     bench pads, frames, bars and boxes drawn behind the figure
//   base      pose values shared by every pose of the guide
//   poses     named key poses
//   steps     [pose, seconds, phase label, effort 0–1, ease?] — one loop
//   still     pose shown when the user prefers reduced motion
//   muscles   where the working-muscle highlight pulses

const pad = (from, to) => ({ kind: "pad", from, to });
const frame = (from, to) => ({ kind: "frame", from, to });
const bar = (from, to) => ({ kind: "bar", from, to });
const knob = (at) => ({ kind: "knob", at });
const box = (x, y, w, h) => ({ kind: "box", x, y, w, h });

const flatBench = [pad([96, 231], [245, 231]), frame([118, 236], [118, 282]), frame([225, 236], [225, 282])];

// Incline bench for presses: seat under the hip, back pad along the torso at 35°
const inclineBench = [
  pad([212, 232], [252, 232]),
  pad([222, 233], [146, 179]),
  frame([238, 237], [238, 282]),
  frame([178, 204], [200, 282]),
];

// Feet flat with the ankle at (190, 277): knees bend forward as the hips move,
// or stay locked when the exercise is done standing straight
const STAND = { foot: 90, leg: { to: [190, 277], bend: -1 } };
const STAND_STRAIGHT = { foot: 90, leg: { to: [190, 277], bend: 0 } };

const GUIDES = [
  // ─── Press ────────────────────────────────────────────────────────────────
  {
    id: "close-grip-bench",
    match: [/smal bänkpress/, /close.?grip/],
    view: "side",
    equipment: "barbell",
    plate: 20,
    props: flatBench,
    base: { hip: [225, 220], torso: -90, neck: 15, leg: { to: [268, 277], bend: -1 } },
    poses: {
      top: { arm: { to: [166, 149], bend: 0.3 } },
      bottom: { arm: { to: [192, 208], bend: 1, s: 0.8 } },
    },
    steps: [
      ["bottom", 2, "Sänk kontrollerat", 0.5],
      ["bottom", 0.3, "Nudda bröstet", 0.8],
      ["top", 1, "Pressa", 1],
      ["top", 0.6, "Lås ut", 0.15],
    ],
    still: "bottom",
    muscles: ["upperArm"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Greppa axelbrett, inte smalare — handlederna rakt över armbågarna.",
      "Håll armbågarna nära kroppen hela vägen.",
      "Sänk stången mot nedre delen av bröstet.",
      "Pressa upp och lås ut ordentligt med tricepsen.",
    ],
  },
  {
    id: "incline-db-press",
    match: [/lutande hantel/, /incline (db|dumbbell|hantel)/],
    view: "side",
    equipment: "dumbbell",
    props: inclineBench,
    base: { hip: [225, 220], torso: -55, neck: 0, leg: { to: [270, 277], bend: -1 } },
    poses: {
      top: { arm: { to: [178, 116], bend: 0.3 } },
      bottom: { arm: { to: [188, 188], bend: 1, s: 0.6 } },
    },
    steps: [
      ["bottom", 2, "Sänk kontrollerat", 0.5],
      ["bottom", 0.3, "Stretch", 0.8],
      ["top", 1, "Pressa", 1],
      ["top", 0.6, "Andas", 0.15],
    ],
    still: "bottom",
    muscles: ["chest"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Ställ bänken på 30–45° — brantare tar mest axlar.",
      "Sänk hantlarna till bröstets yttre kant med armbågarna snett ut.",
      "Pressa upp och lätt inåt så att hantlarna möts över axlarna.",
      "Håll skulderbladen bakåt och nedåt mot bänken.",
    ],
  },
  {
    id: "incline-bench",
    match: [/lutande bänkpress/, /lutande press/, /incline (bench|press)/],
    view: "side",
    equipment: "barbell",
    plate: 17,
    props: inclineBench,
    base: { hip: [225, 220], torso: -55, neck: 0, leg: { to: [270, 277], bend: -1 } },
    poses: {
      top: { arm: { to: [176, 115], bend: 0.3 } },
      bottom: { arm: { to: [190, 181], bend: 1, s: 0.62 } },
    },
    steps: [
      ["bottom", 2, "Sänk kontrollerat", 0.5],
      ["bottom", 0.3, "Nudda bröstet", 0.8],
      ["top", 1, "Pressa", 1],
      ["top", 0.6, "Lås ut", 0.15],
    ],
    still: "bottom",
    muscles: ["chest"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Ställ bänken på 30–45° och sitt med rumpan längst in.",
      "Sänk stången mot övre delen av bröstet, under nyckelbenen.",
      "Armbågarna snett under stången, cirka 45° från kroppen.",
      "Pressa rakt upp tills stången är över axlarna.",
    ],
  },
  {
    id: "bench",
    match: [/bänkpress/, /bench press/],
    view: "side",
    equipment: "barbell",
    plate: 20,
    props: flatBench,
    base: { hip: [225, 220], torso: -90, neck: 15, leg: { to: [268, 277], bend: -1 } },
    poses: {
      top: { arm: { to: [166, 149], bend: 0.3 } },
      bottom: { arm: { to: [184, 208], bend: 1, s: 0.62 } },
    },
    steps: [
      ["bottom", 2, "Sänk kontrollerat", 0.5],
      ["bottom", 0.3, "Nudda bröstet", 0.8],
      ["top", 1, "Pressa", 1],
      ["top", 0.6, "Lås ut", 0.15],
    ],
    still: "bottom",
    muscles: ["chest"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Skulderbladen bakåt och nedåt, fötterna stadigt i golvet.",
      "Sänk stången mot nedre delen av bröstet.",
      "Armbågarna cirka 45° från kroppen — inte rakt ut.",
      "Pressa upp och lätt bakåt så att stången slutar över axlarna.",
    ],
  },
  {
    id: "overhead-press",
    match: [/militärpress/, /axelpress/, /overhead press/, /shoulder press/, /^ohp/],
    view: "side",
    equipment: "barbell",
    plate: 14,
    base: { ...STAND_STRAIGHT, hip: [190, 181] },
    poses: {
      rack: { torso: -4, neck: -14, arm: { to: [203, 119], bend: 1 } },
      face: { torso: -6, neck: -26, arm: { to: [205, 90], bend: 1 } },
      top: { torso: -1, neck: 4, arm: { to: [191, 50], bend: 1 } },
    },
    steps: [
      ["face", 0.45, "Pressa", 1, "in"],
      ["top", 0.55, "Pressa", 1, "out"],
      ["top", 0.5, "Lås ut", 0.6],
      ["face", 0.9, "Sänk", 0.5, "in"],
      ["rack", 0.9, "Sänk", 0.5, "out"],
      ["rack", 0.6, "Andas", 0.1],
    ],
    still: "top",
    muscles: ["shoulder"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Spänn säte och mage så att ryggen inte svankar.",
      "Flytta huvudet bakåt när stången passerar ansiktet.",
      "Pressa rakt upp — stången slutar över mittfoten.",
      "Skjut fram huvudet ”genom fönstret” när stången är uppe.",
    ],
  },
  {
    id: "push-up",
    match: [/armhävning/, /push-?ups?/],
    view: "side",
    equipment: "none",
    base: { neck: 0, leg: { to: [90, 263], bend: 0 } },
    poses: {
      top: { hip: [180.4, 228.5], torso: 68, arm: { to: [236, 277], bend: 1 } },
      bottom: { hip: [187.5, 254.5], torso: 83.8, arm: { to: [236, 277], bend: 1, s: 0.6, s2: 1 } },
    },
    steps: [
      ["bottom", 1.6, "Sänk", 0.6],
      ["bottom", 0.3, "Vänd", 0.9],
      ["top", 1, "Pressa upp", 1],
      ["top", 0.6, "Spänn", 0.2],
    ],
    still: "bottom",
    muscles: ["chest"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Händerna under axlarna, kroppen rak från huvud till häl.",
      "Spänn mage och säte — låt inte höften sjunka.",
      "Armbågarna snett bakåt, cirka 45° från kroppen.",
      "Sänk tills bröstet nästan nuddar golvet.",
    ],
  },

  // ─── Drag ─────────────────────────────────────────────────────────────────
  {
    id: "chest-supported-row",
    match: [/bröststödd/, /chest.?supported/, /seal row/],
    view: "side",
    equipment: "barbell",
    plate: 22,
    props: [pad([151, 225], [212, 183]), frame([160, 230], [150, 282]), frame([198, 197], [214, 282])],
    base: { hip: [170, 200], torso: 55, neck: -25, foot: 90, leg: { to: [120, 277], bend: -1 } },
    poses: {
      down: { arm: { to: [222, 237], bend: 1 } },
      up: { arm: { to: [213, 196], bend: 1 } },
    },
    steps: [
      ["up", 1, "Dra", 1],
      ["up", 0.4, "Kläm ihop", 1],
      ["down", 2, "Sänk", 0.4],
      ["down", 0.5, "Sträck", 0.1],
    ],
    still: "up",
    muscles: ["upperBack"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Ligg med bröstet mot dynan och låt den bära kroppen.",
      "Dra med armbågarna bakåt-uppåt, inte med händerna.",
      "Kläm ihop skulderbladen en kort stund i toppen.",
      "Sänk hela vägen tills armarna är raka.",
    ],
  },
  {
    id: "inverted-row",
    match: [/hängande rodd/, /omvänd rodd/, /inverted row/, /australian/],
    view: "side",
    equipment: "none",
    props: [frame([205, 282], [205, 150]), knob([205, 165])],
    base: { foot: 20, neck: 5, leg: { to: [321, 274], bend: 0 } },
    poses: {
      hang: { hip: [228.9, 243.3], torso: -71.6, arm: { to: [205, 165], bend: 0 } },
      top: { hip: [244, 214.7], torso: -52.7, arm: { to: [205, 165], bend: 1 } },
    },
    steps: [
      ["top", 1, "Dra bröstet mot stången", 1],
      ["top", 0.4, "Kläm ihop", 1],
      ["hang", 2, "Sänk", 0.4],
      ["hang", 0.5, "Raka armar", 0.1],
    ],
    still: "top",
    muscles: ["upperBack"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Kroppen rak som en planka från häl till huvud.",
      "Dra bröstet mot stången med armbågarna snett bakåt.",
      "Kläm ihop skulderbladen i toppen.",
      "Lättare: böj knäna. Tyngre: sänk stången.",
    ],
  },
  {
    id: "barbell-row",
    match: [/skivstångsrodd/, /skivstång.*rodd/, /rodd.*skivstång/, /bent.?over row/, /barbell row/],
    view: "side",
    equipment: "barbell",
    plate: 22,
    base: { ...STAND, hip: [148, 200], torso: 65, neck: -30 },
    poses: {
      down: { arm: { to: [202, 246], bend: 1 } },
      up: { arm: { to: [182, 197], bend: 1 } },
    },
    steps: [
      ["up", 0.8, "Dra", 1],
      ["up", 0.4, "Kläm ihop", 1],
      ["down", 1.6, "Sänk", 0.4],
      ["down", 0.5, "Sträck", 0.1],
    ],
    still: "up",
    muscles: ["upperBack"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Fäll fram i höften till 30–45° från golvet, rak rygg.",
      "Dra stången mot naveln med armbågarna nära kroppen.",
      "Håll överkroppen still — ingen gungning.",
      "Sänk kontrollerat tills armarna är raka.",
    ],
  },
  {
    id: "dead-hang",
    match: [/dead ?hang/, /hänga still/],
    view: "front",
    equipment: "none",
    props: [frame([90, 40], [90, 282]), frame([290, 40], [290, 282]), bar([84, 40], [296, 40])],
    base: { torso: 0, ts: 1, leg: [183, 183] },
    poses: {
      passive: { hip: [190, 172], hs: 0.75, arm: { to: [228, 42], bend: 0 } },
      active: { hip: [190, 165], hs: 1, arm: { to: [228, 42], bend: 0 } },
    },
    steps: [
      ["active", 1, "Dra ned skulderbladen", 1],
      ["active", 2, "Häng aktivt", 1],
      ["passive", 1, "Släpp efter", 0.3],
      ["passive", 1.5, "Häng", 0.3],
    ],
    still: "active",
    muscles: ["lats"],
    tempo: "Håll 20–60 s",
    tips: [
      "Greppa stången axelbrett med hela handen.",
      "Låt kroppen hänga still med raka armar.",
      "Dra ned axlarna en aning från öronen — aktiv hängning.",
      "Andas lugnt och håll så länge greppet orkar.",
    ],
  },
  {
    id: "pull-up",
    match: [/pull-?ups?/, /chin-?ups?/, /räckhäv/],
    view: "front",
    equipment: "none",
    props: [frame([90, 40], [90, 282]), frame([290, 40], [290, 282]), bar([84, 40], [296, 40])],
    base: { torso: 0, ts: 1, leg: [183, 183] },
    poses: {
      hang: { hip: [190, 171], arm: { to: [228, 42], bend: 0 } },
      top: { hip: [190, 112], arm: { to: [228, 42], bend: 1 } },
    },
    steps: [
      ["top", 1.2, "Dra", 1],
      ["top", 0.4, "Hakan över", 1],
      ["hang", 2, "Sänk kontrollerat", 0.4],
      ["hang", 0.6, "Häng", 0.1],
    ],
    still: "top",
    muscles: ["lats"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Starta från raka armar med aktiva axlar.",
      "Dra armbågarna ned mot sidorna tills hakan är över stången.",
      "Undvik att svinga — håll benen stilla.",
      "För tungt? Använd band eller gör negativa: hoppa upp, sänk på 3–5 s.",
    ],
  },

  // ─── Axlar och armar ──────────────────────────────────────────────────────
  {
    id: "band-pull-apart",
    match: [/face ?pull/, /pull-?apart/],
    view: "front",
    equipment: "band",
    base: { hip: [190, 181], torso: 0, leg: [182, 180, 0.98] },
    poses: {
      together: { arm: { to: [203, 126], bend: 0 } },
      apart: { arm: { to: [282, 124], bend: 0 } },
    },
    steps: [
      ["apart", 1, "Dra isär", 1],
      ["apart", 0.5, "Kläm ihop", 1],
      ["together", 2, "Tillbaka", 0.4],
      ["together", 0.5, "Vila", 0.1],
    ],
    still: "apart",
    muscles: ["shoulder"],
    tempo: "1 s ut, 2 s tillbaka",
    tips: [
      "Håll bandet i axelhöjd med nästan raka armar.",
      "Dra isär tills bandet nuddar bröstet.",
      "Kläm ihop skulderbladen och sänk axlarna.",
      "Face pull: dra repet mot pannan med armbågarna högt.",
    ],
  },
  {
    id: "reverse-fly",
    match: [/reverse fl/, /omvända? fl/, /rear delt/, /bakre axel/],
    view: "front",
    equipment: "dumbbell",
    base: { hip: [190, 190], torso: 0, ts: 0.4, hs: 0.15, leg: [166, 190, 0.9] },
    poses: {
      down: { arm: [173, 185.6] },
      up: { arm: [97, 109.6] },
    },
    steps: [
      ["up", 1, "Lyft", 1],
      ["up", 0.5, "Håll", 1],
      ["down", 2, "Sänk långsamt", 0.4],
      ["down", 0.6, "Vila", 0.1],
    ],
    still: "up",
    muscles: ["shoulder"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Fäll fram i höften med rak rygg och mjuka knän.",
      "Lyft hantlarna ut åt sidorna med lätt böjda armbågar.",
      "Led med armbågarna och kläm ihop skulderbladen i toppen.",
      "Välj lätt vikt — det är bakre axeln som ska jobba.",
    ],
  },
  {
    id: "lateral-raise",
    match: [/sidolyft/, /lateral raise/, /sidhäv/],
    view: "front",
    equipment: "dumbbell",
    base: { hip: [190, 181], torso: 0, leg: [182, 180, 0.98] },
    poses: {
      down: { arm: [168, 182] },
      up: { arm: [92, 100] },
    },
    steps: [
      ["up", 1, "Lyft", 1],
      ["up", 0.5, "Håll", 1],
      ["down", 2, "Sänk långsamt", 0.4],
      ["down", 0.6, "Vila", 0.1],
    ],
    still: "up",
    muscles: ["shoulder"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Stå stadigt med lätt böjda armbågar.",
      "Lyft ut åt sidorna till axelhöjd, inte högre.",
      "Led med armbågarna — händerna ska inte passera dem.",
      "Sänk långsamt och undvik att gunga med kroppen.",
    ],
  },
  {
    id: "biceps-curl",
    match: [/biceps/, /hammarcurl/, /hammer curl/, /^curl/],
    view: "side",
    equipment: "dumbbell",
    base: { ...STAND_STRAIGHT, hip: [190, 181], torso: 0, neck: 0 },
    poses: {
      down: { arm: [176, 174] },
      up: { arm: [172, 25] },
    },
    steps: [
      ["up", 1, "Curla", 1],
      ["up", 0.4, "Kläm", 1],
      ["down", 2, "Sänk långsamt", 0.4],
      ["down", 0.5, "Raka armar", 0.1],
    ],
    still: "up",
    muscles: ["upperArm"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Håll armbågarna stilla mot sidorna.",
      "Curla upp utan att svinga med ryggen.",
      "Kläm ihop i toppen en kort stund.",
      "Sänk hela vägen till nästan raka armar.",
    ],
  },

  // ─── Ben och baksida ──────────────────────────────────────────────────────
  {
    id: "bulgarian-split-squat",
    match: [/bulgarisk/, /split ?squat/, /utfallsböj/],
    view: "side",
    equipment: "dumbbell",
    props: [pad([70, 241], [150, 241]), frame([85, 246], [85, 282]), frame([138, 246], [138, 282])],
    base: {
      foot: 90,
      footFar: -110,
      leg: { to: [232, 277], bend: -1 },
      legFar: { to: [140, 229], bend: -1 },
      neck: -5,
      arm: [180, 180],
    },
    poses: {
      top: { hip: [192, 190], torso: 8 },
      bottom: { hip: [180, 232], torso: 15 },
    },
    steps: [
      ["bottom", 1.8, "Sänk", 0.6],
      ["bottom", 0.3, "Vänd", 1],
      ["top", 1, "Pressa upp", 1],
      ["top", 0.6, "Andas", 0.1],
    ],
    still: "bottom",
    muscles: ["thigh"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Bakre foten på bänken, främre foten ett långt steg fram.",
      "Sänk rakt ned tills bakre knät nästan nuddar golvet.",
      "Tyngden på främre foten — pressa upp genom hela foten.",
      "Lätt framåtlutad överkropp tar mer säte.",
    ],
  },
  {
    id: "romanian-deadlift",
    match: [/rumänsk/, /romanian/, /^rdl/, /stiff/],
    view: "side",
    equipment: "barbell",
    plate: 26,
    base: STAND,
    poses: {
      top: { hip: [194, 180], torso: -3, neck: 0, arm: [177, 177] },
      mid: { hip: [163, 186], torso: 35, neck: -8, arm: [188, 188] },
      bottom: { hip: [143, 197], torso: 76, neck: -15, arm: [186, 186] },
    },
    steps: [
      ["mid", 1, "Höften bakåt", 0.6, "in"],
      ["bottom", 1, "Sänk längs benen", 0.8, "out"],
      ["bottom", 0.3, "Stretch", 1],
      ["mid", 0.6, "Höften fram", 1, "in"],
      ["top", 0.6, "Höften fram", 1, "out"],
      ["top", 0.6, "Stå rak", 0.1],
    ],
    still: "bottom",
    muscles: ["hamstring"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Mjuka knän som hålls still — rörelsen sker i höften.",
      "Skjut höften bakåt och låt stången glida längs benen.",
      "Sänk tills du känner stretch i baksidan, ofta strax under knät.",
      "Rak rygg hela vägen, lyft genom att föra höften framåt.",
    ],
  },
  {
    id: "deadlift",
    match: [/marklyft/, /deadlift/],
    view: "side",
    equipment: "barbell",
    plate: 26,
    base: STAND,
    poses: {
      floor: { hip: [150, 212], torso: 60, neck: -25, arm: [181, 181] },
      knee: { hip: [152, 198], torso: 48, neck: -18, arm: [180, 180] },
      lockout: { hip: [194, 180], torso: -3, neck: 0, arm: [177, 177] },
    },
    steps: [
      ["knee", 0.7, "Pressa ifrån golvet", 1, "in"],
      ["lockout", 0.8, "Höften fram", 1, "out"],
      ["lockout", 0.6, "Lås ut", 0.6],
      ["knee", 0.8, "Höften bakåt", 0.5, "in"],
      ["floor", 0.8, "Sänk", 0.5, "out"],
      ["floor", 0.8, "Spänn upp", 0.2],
    ],
    still: "floor",
    muscles: ["glute"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Stången över mittfoten och nära smalbenen.",
      "Rak rygg, bröstet upp — spänn magen innan lyftet.",
      "Pressa ifrån golvet med benen, för sedan höften fram.",
      "Stången nära kroppen hela vägen, upp och ned.",
    ],
  },
  {
    id: "squat",
    match: [/knäböj/, /squat/],
    view: "side",
    equipment: "barbell",
    plate: 16,
    base: STAND,
    poses: {
      // Bar on the upper back, behind and below the head, over midfoot
      top: { hip: [196, 181], torso: 6, neck: -6, arm: { to: [193.5, 128.5], bend: -1, s2: 0.75 } },
      bottom: { hip: [164, 231], torso: 42, neck: -10, arm: { to: [192.9, 187], bend: -1, s2: 0.75 } },
    },
    steps: [
      ["bottom", 2, "Sänk kontrollerat", 0.6],
      ["bottom", 0.3, "Vänd", 1],
      ["top", 1.2, "Res dig", 1],
      ["top", 0.7, "Andas", 0.15],
    ],
    still: "bottom",
    muscles: ["thigh"],
    tempo: "2 s ner, 1 s upp",
    tips: [
      "Fötterna axelbrett, tårna lätt utåt.",
      "Sätt dig bakåt och ned — knäna följer tårnas riktning.",
      "Stången över mittfoten och bröstet uppe hela vägen.",
      "Gå ned till minst parallellt och pressa upp genom hela foten.",
    ],
  },
  {
    id: "calf-raise",
    match: [/vadpress/, /vadlyft/, /tåhävning/, /calf/],
    view: "side",
    equipment: "none",
    // Ball of the foot on the step edge at (190, 252); the heel hangs off it
    props: [box(186, 252, 80, 30)],
    base: { torso: 0, neck: 0, arm: [180, 180] },
    poses: {
      down: { hip: [173.7, 162.1], foot: 65, leg: { to: [173.7, 259.6], bend: 0 } },
      up: { hip: [178.4, 140.7], foot: 140, leg: { to: [178.4, 238.2], bend: 0 } },
    },
    steps: [
      ["up", 1, "Upp på tå", 1],
      ["up", 0.5, "Håll", 1],
      ["down", 2, "Sänk hälarna", 0.4],
      ["down", 0.5, "Stretch", 0.2],
    ],
    still: "up",
    muscles: ["calf"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Stå på framfoten med hälarna utanför kanten.",
      "Pressa upp så högt du kan på tå.",
      "Håll toppen en kort stund.",
      "Sänk långsamt tills du känner stretch i vaden.",
    ],
  },

  // ─── Mage ─────────────────────────────────────────────────────────────────
  {
    id: "hanging-leg-raise",
    match: [/hanging leg/, /hängande ben/, /benlyft/, /leg raise/],
    view: "side",
    equipment: "none",
    props: [frame([135, 282], [135, 28]), frame([135, 34], [190, 34]), knob([190, 34])],
    base: { neck: 0, arm: { to: [190, 34], bend: 1 } },
    poses: {
      hang: { hip: [190, 164], torso: 0, leg: [180, 180] },
      up: { hip: [194, 160], torso: -8, leg: [90, 90] },
    },
    steps: [
      ["up", 1.2, "Lyft benen", 1],
      ["up", 0.4, "Håll", 1],
      ["hang", 2, "Sänk kontrollerat", 0.4],
      ["hang", 0.6, "Häng still", 0.1],
    ],
    still: "up",
    muscles: ["core"],
    tempo: "1 s upp, 2 s ner",
    tips: [
      "Häng med raka armar och aktiva axlar.",
      "Lyft benen till minst 90° — böj knäna om det blir för tungt.",
      "Rulla bäckenet uppåt i toppen i stället för att svinga.",
      "Sänk långsamt så att kroppen inte börjar pendla.",
    ],
  },
  {
    id: "pallof-press",
    match: [/pallof/],
    view: "side",
    equipment: "band",
    anchor: [100, 134],
    props: [frame([100, 282], [100, 96])],
    base: { hip: [190, 184], torso: 0, neck: 0, foot: 90, leg: { to: [192, 277], bend: -1 } },
    poses: {
      chest: { arm: { to: [206, 136], bend: 1 } },
      press: { arm: { to: [259, 131], bend: 0.3 } },
    },
    steps: [
      ["press", 1, "Pressa ut", 1],
      ["press", 2, "Håll emot", 1],
      ["chest", 1, "Tillbaka", 0.4],
      ["chest", 0.6, "Andas", 0.2],
    ],
    still: "press",
    muscles: ["core"],
    tempo: "1 s ut, håll 2 s, 1 s in",
    tips: [
      "Stå med sidan mot fästet, fötterna höftbrett.",
      "Pressa händerna rakt ut från bröstbenet.",
      "Låt inte bandet vrida kroppen — spänn magen och håll emot.",
      "Gör lika många reps åt båda hållen.",
    ],
  },
  {
    id: "russian-twist",
    match: [/twist/],
    view: "front",
    equipment: "plate",
    base: { hip: [190, 272], ts: 0.85, leg: [35, 160, 0.75] },
    poses: {
      right: { torso: 8, twist: 40, arm: { to: [232, 242], bend: 0 }, armL: { to: [232, 242], bend: 0 } },
      center: { torso: 0, twist: 0, arm: { to: [190, 238], bend: 0 }, armL: { to: [190, 238], bend: 0 } },
      left: { torso: -8, twist: -40, arm: { to: [148, 242], bend: 0 }, armL: { to: [148, 242], bend: 0 } },
    },
    steps: [
      ["center", 0.5, "Vrid", 0.5, "in"],
      ["left", 0.5, "Vrid", 1, "out"],
      ["left", 0.3, "Håll", 1],
      ["center", 0.5, "Vrid", 0.5, "in"],
      ["right", 0.5, "Vrid", 1, "out"],
      ["right", 0.3, "Håll", 1],
    ],
    still: "right",
    muscles: ["core"],
    tempo: "Kontrollerat, 1 s per sida",
    tips: [
      "Sitt med böjda knän och luta överkroppen bakåt med rak rygg.",
      "Håll vikten framför bröstet och vrid från bålen, inte bara armarna.",
      "Lyft fötterna för en tyngre variant.",
      "Andas ut i varje vridning.",
    ],
  },
  {
    id: "plank",
    match: [/plank/],
    view: "side",
    equipment: "none",
    base: { neck: 0, arm: { to: [283, 276], bend: 1 }, leg: { to: [94, 264], bend: 0 } },
    poses: {
      hold: { hip: [190.8, 248.5], torso: 80.9 },
      breathe: { hip: [190.8, 247.2], torso: 80.5 },
    },
    steps: [
      ["breathe", 1.6, "Håll", 0.8],
      ["hold", 1.6, "Andas lugnt", 1],
    ],
    still: "hold",
    muscles: ["core"],
    tempo: "Håll 20–60 s",
    tips: [
      "Armbågarna under axlarna, underarmarna mot golvet.",
      "Kroppen rak från huvud till häl.",
      "Spänn mage och säte — höften varken upp eller ned.",
      "Andas lugnt hela tiden.",
    ],
  },
];

// Guide for an exercise name, or null when there is none
export function findGuide(name) {
  const key = exerciseKey(name, "");
  if (!key) return null;
  return GUIDES.find((guide) => guide.match.some((re) => re.test(key))) ?? null;
}

export { GUIDES };
