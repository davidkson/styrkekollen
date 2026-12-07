// Built-in exercise registry — the canonical names offered by ExercisePicker.
//
// History, PRs, progress and the session prefill group exercises by their
// normalized name (see exerciseKey), so names here match the ones already used
// in the templates and logs exactly. Changing a name splits its history.
//
//   id         stable slug
//   name       canonical name, shown and stored on the exercise
//   group      chest | back | shoulders | arms | legs | core
//   equipment  short Swedish label shown in the picker
//   bodyweight logged without weight
//   sets, repsRange, rest  defaults filled in when the exercise is picked
//   aliases    extra search words (old names, English names)
//
// The user's own entries are stored in Supabase (db.getRegistryExercises) and
// merged in by mergeRegistry.

export const MUSCLE_GROUPS = [
  { id: "chest", label: "Bröst" },
  { id: "back", label: "Rygg" },
  { id: "shoulders", label: "Axlar" },
  { id: "arms", label: "Armar" },
  { id: "legs", label: "Ben" },
  { id: "core", label: "Mage" },
];

const ex = (id, name, group, equipment, sets, repsRange, rest, extra = {}) => ({
  id, name, group, equipment, bodyweight: false, sets, repsRange, rest, aliases: [], ...extra,
});
const bw = (id, name, group, equipment, sets, repsRange, rest, extra = {}) =>
  ex(id, name, group, equipment, sets, repsRange, rest, { bodyweight: true, ...extra });

export const EXERCISE_REGISTRY = [
  // Bröst
  ex("bench-press", "Bänkpress (skivstång)", "chest", "Skivstång", 3, "5–8", "2–3 min", { aliases: ["bänkpress", "bench press"] }),
  ex("incline-bench-press", "Lutande bänkpress (skivstång)", "chest", "Skivstång", 3, "6–10", "90–120 sek", { aliases: ["lutande bänkpress", "incline bench press"] }),
  ex("db-bench-press", "Hantelpress (plan bänk)", "chest", "Hantlar", 3, "8–12", "90 sek", { aliases: ["dumbbell press", "hantelbänkpress"] }),
  ex("incline-db-press", "Lutande hantelpress", "chest", "Hantlar", 2, "8–12", "60 sek", { aliases: ["incline dumbbell press"] }),
  ex("close-grip-bench", "Smal bänkpress (tricepsfokus)", "chest", "Skivstång", 2, "6–10", "60 sek", { aliases: ["close grip bench", "smal bänk"] }),
  ex("db-flyes", "Flyes (hantlar)", "chest", "Hantlar", 3, "10–15", "60 sek", { aliases: ["flyes", "flugor", "dumbbell fly"] }),
  bw("push-ups", "Armhävningar", "chest", "Kroppsvikt", 2, "max", "60 sek", { aliases: ["push-ups", "pushups"] }),
  bw("dips", "Dips", "chest", "Kroppsvikt", 3, "6–12", "90 sek", { aliases: ["parallel dips"] }),

  // Rygg
  ex("barbell-row", "Skivstångsrodd", "back", "Skivstång", 3, "6–10", "90–120 sek", { aliases: ["barbell row", "bent over row", "rodd"] }),
  ex("chest-supported-row", "Bröststödd rodd (lutande bänk, skivstång)", "back", "Skivstång", 3, "8–12", "90 sek", { aliases: ["chest supported row", "seal row"] }),
  ex("db-row", "Hantelrodd (enarms)", "back", "Hantlar", 3, "8–12", "60–90 sek", { aliases: ["dumbbell row", "enarmsrodd", "rodd"] }),
  bw("inverted-row", "Hängande rodd (stång i rack)", "back", "Rack", 2, "12–15", "60 sek", { aliases: ["omvänd rodd", "inverted row", "australian pull-ups"] }),
  bw("pull-ups", "Pull-ups / Chin-ups", "back", "Räckhävningsstång", 3, "max", "90 sek", { aliases: ["räckhävningar", "chins", "pullups"] }),
  bw("pull-ups-assisted", "Pull-ups (med band / negativa)", "back", "Stång + band", 3, "5–8", "90 sek", { aliases: ["assisterade pull-ups", "negativa pull-ups", "räckhävningar"] }),
  bw("dead-hang", "Dead hang", "back", "Räckhävningsstång", 3, "30–60 sek", "60 sek", { aliases: ["häng", "hänga still"] }),
  ex("deadlift", "Marklyft (skivstång)", "back", "Skivstång", 3, "3–6", "2–3 min", { aliases: ["marklyft", "deadlift"] }),
  ex("shrugs", "Shrugs (skivstång eller hantlar)", "back", "Skivstång / hantlar", 3, "10–15", "60 sek", { aliases: ["axelryckningar"] }),
  ex("db-pullover", "Pullover (hantel)", "back", "Hantel", 3, "10–12", "60 sek", { aliases: ["pullover"] }),

  // Axlar
  ex("overhead-press", "Militärpress (stående)", "shoulders", "Skivstång", 3, "5–8", "2–3 min", { aliases: ["militärpress", "axelpress", "overhead press", "ohp"] }),
  ex("db-shoulder-press", "Axelpress (hantlar, sittande)", "shoulders", "Hantlar", 3, "8–12", "90 sek", { aliases: ["hantelpress axlar", "dumbbell shoulder press"] }),
  ex("arnold-press", "Arnold press", "shoulders", "Hantlar", 3, "8–12", "60–90 sek"),
  ex("lateral-raise", "Sidolyft (hantlar)", "shoulders", "Hantlar", 3, "12–15", "45–60 sek", { aliases: ["lateral raise", "sidhäv"] }),
  ex("front-raise", "Framlyft (hantlar)", "shoulders", "Hantlar", 2, "10–15", "45 sek", { aliases: ["front raise"] }),
  ex("reverse-flyes", "Reverse flyes (hantlar)", "shoulders", "Hantlar", 3, "15–20", "45 sek", { aliases: ["omvända flyes", "bakre axel", "rear delt"] }),
  ex("face-pull", "Face pull / band pull-apart", "shoulders", "Band", 3, "15–20", "45 sek", { aliases: ["face pull", "pull-apart"] }),
  ex("upright-row", "Upright row (skivstång)", "shoulders", "Skivstång", 3, "10–12", "60 sek", { aliases: ["stående rodd"] }),

  // Armar
  ex("biceps-curl", "Bicepscurl (skivstång eller hantlar)", "arms", "Skivstång / hantlar", 2, "8–12", "45–60 sek", { aliases: ["curl", "bicepscurl", "biceps"] }),
  ex("hammer-curl", "Hammarcurl (hantlar)", "arms", "Hantlar", 3, "10–12", "60 sek", { aliases: ["hammercurl", "hammer curl"] }),
  ex("skull-crushers", "Skull crushers (skivstång)", "arms", "Skivstång", 3, "8–12", "60 sek", { aliases: ["liggande tricepspress", "triceps"] }),
  ex("french-press", "French press (hantel)", "arms", "Hantel", 3, "10–12", "60 sek", { aliases: ["fransk press", "tricepspress över huvudet", "triceps"] }),
  ex("triceps-kickback", "Triceps kickbacks (hantlar)", "arms", "Hantlar", 2, "12–15", "45 sek", { aliases: ["kickback", "triceps"] }),

  // Ben
  ex("squat", "Knäböj (skivstång)", "legs", "Skivstång + rack", 3, "5–8", "2–3 min", { aliases: ["knäböj", "squat", "back squat"] }),
  ex("front-squat", "Frontböj (skivstång)", "legs", "Skivstång + rack", 3, "5–8", "2–3 min", { aliases: ["front squat"] }),
  ex("goblet-squat", "Goblet squat (hantel)", "legs", "Hantel", 3, "10–12", "90 sek", { aliases: ["knäböj hantel"] }),
  ex("romanian-deadlift", "Rumänsk marklyft", "legs", "Skivstång", 3, "8–10", "2 min", { aliases: ["rdl", "romanian deadlift", "stiff legged"] }),
  ex("good-morning", "Good morning (skivstång)", "legs", "Skivstång", 3, "8–10", "90 sek"),
  ex("bulgarian-split-squat", "Bulgarisk utfallsböj", "legs", "Hantlar", 3, "8–10 per ben", "90 sek", { aliases: ["bulgarian split squat", "split squat"] }),
  ex("lunges", "Utfall (hantlar)", "legs", "Hantlar", 3, "10–12 per ben", "60–90 sek", { aliases: ["lunges", "utfallssteg"] }),
  ex("step-ups", "Step-ups (hantlar)", "legs", "Hantlar + bänk", 3, "10 per ben", "60 sek", { aliases: ["uppkliv"] }),
  ex("hip-thrust", "Hip thrust (skivstång)", "legs", "Skivstång + bänk", 3, "8–12", "90 sek", { aliases: ["höftlyft", "glute bridge"] }),
  ex("calf-raise", "Vadpress", "legs", "Skivstång / hantlar", 3, "12–20", "45–60 sek", { aliases: ["vadlyft", "tåhävningar", "calf raise"] }),

  // Mage
  bw("hanging-leg-raise", "Mage: Hanging leg raises", "core", "Räckhävningsstång", 2, "8–15", "30–45 sek", { aliases: ["hängande benlyft", "leg raises"] }),
  ex("pallof-press", "Mage: Pallof press", "core", "Band", 2, "10–12 per sida", "30–45 sek", { aliases: ["pallof"] }),
  ex("russian-twist", "Mage: Twist", "core", "Viktskiva", 2, "12–20", "30–45 sek", { aliases: ["russian twist", "twist"] }),
  bw("plank", "Plankan", "core", "Kroppsvikt", 3, "30–60 sek", "30 sek", { aliases: ["planka", "plank"] }),
  bw("ab-wheel", "Mage: Ab wheel", "core", "Magrulle", 3, "8–12", "60 sek", { aliases: ["magrulle", "ab roller", "ab wheel"] }),
  bw("dead-bug", "Mage: Dead bug", "core", "Kroppsvikt", 2, "8–12 per sida", "30–45 sek", { aliases: ["dead bug"] }),
];

// Defaults for the user's own entries — same as the old free-text form
export const CUSTOM_DEFAULTS = { sets: 3, repsRange: "8–12", rest: "60 sek" };

// A stored own entry as a full registry entry
export function ownEntry(stored) {
  return { ...CUSTOM_DEFAULTS, aliases: [], ...stored, custom: true };
}

// Built-in entries followed by the user's own
export function mergeRegistry(customEntries) {
  return [...EXERCISE_REGISTRY, ...(customEntries ?? []).map(ownEntry)];
}

// Lowercase, without diacritics or punctuation, single spaces — so "bankpress"
// finds "Bänkpress (skivstång)" and "pullups" finds "Pull-ups"
export function normalizeSearch(text) {
  return (text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Entries matching a search query: every word of the query must occur in the
// name, an alias or the equipment. Words are also tried without spaces, so
// "pullups" matches "pull ups".
export function searchRegistry(entries, query, group) {
  const words = normalizeSearch(query).split(" ").filter(Boolean);
  return entries.filter((e) => {
    if (group && e.group !== group) return false;
    if (!words.length) return true;
    const hay = normalizeSearch([e.name, ...(e.aliases ?? []), e.equipment].join(" "));
    const compact = hay.replace(/ /g, "");
    return words.every((w) => hay.includes(w) || compact.includes(w));
  });
}

// Entry with the same name (case, spacing and diacritics ignored), or null
export function findRegistryEntry(entries, name) {
  const key = normalizeSearch(name);
  if (!key) return null;
  return entries.find((e) => normalizeSearch(e.name) === key) ?? null;
}
