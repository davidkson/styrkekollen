// Earlier shipped exercise lists of the built-in templates, oldest first.
// Each exercise is [id, name, sets, repsRange, rest], plus true if bodyweight.
const builtinHistory = {
  pass1: [
    [
      ["e1", "Bänkpress (skivstång)", 4, "5–8", "60–90 sek"],
      ["e2", "Militärpress (stående)", 4, "5–8", "60–90 sek"],
      ["e3", "Lutande hantelpress", 3, "8–12", "60 sek"],
      ["e4", "Sidolyft (hantlar)", 3, "12–15", "45–60 sek"],
      ["e5", "Smal bänkpress (tricepsfokus)", 3, "6–10", "60 sek"],
      ["e6", "Mage: Hanging leg raises", 3, "8–15", "30–45 sek"],
      ["e7", "Mage: Plankan", 3, "30–60 sek", "30 sek"],
    ],
  ],
  pass2b: [
    [
      ["e2b1", "Hantelrodd (enarms)", 4, "8–12", "60–90 sek"],
      ["e2b2", "Pull-ups / Chin-ups", 4, "max", "90 sek"],
      ["e2b3", "Skivstångsrodd", 3, "6–10", "60–90 sek"],
      ["e2b4", "Omvänd rodd (rear delt row, hantlar)", 3, "10–15", "45–60 sek"],
      ["e2b5", "Reverse flyes (hantlar)", 3, "15–20", "45 sek"],
      ["e2b6", "Bicepscurl (skivstång eller hantlar)", 3, "8–12", "45–60 sek"],
      ["e2b7", "Mage: Sit-ups / crunches", 3, "15–20", "30–45 sek"],
      ["e2b8", "Mage: Russian twists (med vikt)", 3, "20 reps", "30 sek"],
    ],
    [
      ["e2b1", "Hantelrodd (enarms)", 3, "8–12", "60–90 sek"],
      ["e2b2", "Pull-ups / Chin-ups", 3, "max", "90 sek"],
      ["e2b3", "Skivstångsrodd", 3, "6–10", "90–120 sek"],
      ["e2b4", "Omvänd rodd (rear delt row, hantlar)", 2, "10–15", "45–60 sek"],
      ["e2b5", "Reverse flyes (hantlar)", 3, "15–20", "45 sek"],
      ["e2b6", "Bicepscurl (skivstång eller hantlar)", 2, "8–12", "45–60 sek"],
      ["e2b8", "Mage: Pallof press", 2, "10–12 per sida", "30–45 sek"],
    ],
  ],
  pass2: [
    [
      ["e8", "Marklyft (skivstång)", 4, "3–6", "2–3 min"],
      ["e9", "Pull-ups / Chin-ups", 4, "max", "90 sek"],
      ["e10", "Skivstångsrodd", 3, "6–10", "60–90 sek"],
      ["e11", "Omvänd rodd (rear delt row, hantlar)", 3, "10–15", "45–60 sek"],
      ["e12", "Bicepscurl (skivstång eller hantlar)", 3, "8–12", "45–60 sek"],
      ["e13", "Mage: Sit-ups / crunches", 3, "15–20", "30–45 sek"],
      ["e14", "Mage: Russian twists (med vikt)", 3, "20 reps", "30 sek"],
    ],
    [
      ["e8", "Marklyft (skivstång)", 3, "3–6", "2–3 min"],
      ["e9", "Pull-ups / Chin-ups", 3, "max", "90 sek"],
      ["e10", "Skivstångsrodd", 3, "6–10", "90–120 sek"],
      ["e11", "Omvänd rodd (rear delt row, hantlar)", 2, "10–15", "45–60 sek"],
      ["e12", "Bicepscurl (skivstång eller hantlar)", 2, "8–12", "45–60 sek"],
      ["e14", "Mage: Pallof press", 2, "10–12 per sida", "30–45 sek"],
    ],
    [
      ["e8", "Marklyft (skivstång)", 3, "3–6", "2–3 min"],
      ["e9", "Pull-ups / Chin-ups", 3, "max", "90 sek"],
      ["e10", "Bröststödd rodd (lutande bänk, skivstång)", 3, "6–10", "90–120 sek"],
      ["e11", "Omvänd rodd (rear delt row, hantlar)", 2, "10–15", "45–60 sek"],
      ["e12", "Bicepscurl (skivstång eller hantlar)", 2, "8–12", "45–60 sek"],
      ["e14", "Mage: Pallof press", 2, "10–12 per sida", "30–45 sek"],
    ],
  ],
};

// Same shape as the rows above. Key order in the stored jsonb doesn't matter,
// nor does a missing versus false bodyweight flag.
function toRows(exercises) {
  return JSON.stringify(
    exercises.map((e) => [e.id, e.name, e.sets, e.repsRange, e.rest, ...(e.bodyweight ? [true] : [])])
  );
}

// True when the stored exercises are an untouched earlier version of the
// built-in template, so they can be replaced without losing the user's edits.
export function isOutdatedBuiltin(template, storedExercises) {
  const stored = toRows(storedExercises);
  if (stored === toRows(template.exercises)) return false;
  return (builtinHistory[template.id] ?? []).some((rows) => JSON.stringify(rows) === stored);
}
