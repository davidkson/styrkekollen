// Full backup of the app's data as JSON, and a merge import that only adds
// what is missing. The format is a plain serialization of App state, which in
// turn has the shapes db.js returns. active_session is not included.
//
// registryExercises was added after the first files could be written, so it is
// optional: a file without it is still a valid version 1 backup.

import { workoutTemplates } from "../data/workouts";
import { mergeRegistry, findRegistryEntry } from "../data/exerciseRegistry";

// Same reserved id as REGISTRY_TEMPLATE_ID in db.js (not imported, to keep this
// module free of Supabase). A backup made before the registry was split out
// from customExercises can hold the entries under it.
const REGISTRY_KEY = "__registry__";

export const BACKUP_VERSION = 1;

export function buildBackup({ logs, customTemplates, customExercises, customNames, registryCustom }) {
  return {
    styrkekollen_backup: BACKUP_VERSION,
    exported: new Date().toISOString(),
    logs,
    customTemplates,
    customExercises,
    exerciseNames: customNames,
    registryExercises: registryCustom,
  };
}

export function backupFilename(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `styrkekollen-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const isId = (v) => typeof v === "string" && v.length > 0;

// Validates the file as a whole. Throws an Error with a Swedish message that
// can be shown as is. Individual entries are checked later by planImport.
export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("Filen är inte giltig JSON.");
  }
  if (!isObject(data) || data.styrkekollen_backup === undefined) {
    throw new Error("Filen är ingen Styrkekollen-backup.");
  }
  if (data.styrkekollen_backup !== BACKUP_VERSION) {
    throw new Error(`Okänd backupversion (${data.styrkekollen_backup}).`);
  }
  if (
    !Array.isArray(data.logs) ||
    !Array.isArray(data.customTemplates) ||
    !isObject(data.customExercises) ||
    !isObject(data.exerciseNames) ||
    (data.registryExercises !== undefined && !Array.isArray(data.registryExercises))
  ) {
    throw new Error("Backupfilen saknar data eller har fel format.");
  }
  return data;
}

const validLog = (l) =>
  isObject(l) && isId(l.id) && typeof l.date === "string" && Array.isArray(l.exercises);
const validTemplate = (t) => isObject(t) && isId(t.id) && typeof t.name === "string";
const validExercise = (e) => isObject(e) && isId(e.id);
const validRegistryEntry = (e) => validExercise(e) && typeof e.name === "string" && e.name.trim() !== "";

// Deep equality that ignores key order, which Postgres jsonb doesn't keep
function sameData(a, b) {
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => sameData(v, b[i]));
  }
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return keys.length === Object.keys(b).length && keys.every((k) => k in b && sameData(a[k], b[k]));
  }
  return a === b;
}

// Works out what to add, given a parsed backup and the current App state.
// Nothing existing is changed: logs and templates are matched on id, exercises
// on id within their template, names on exercise id, registry entries on id or
// name (the picker never holds two entries with the same name).
//
// One exception: the app seeds the built-in templates on first start, so when
// restoring into an app without any logs, a built-in template that still is
// exactly as seeded gets the backup's list. Otherwise the user's edits to those
// templates would be lost.
export function planImport(backup, { logs, customTemplates, customExercises, customNames, registryCustom }) {
  const counts = { logs: 0, templates: 0, restored: 0, exercises: 0, registry: 0, names: 0, existing: 0, invalid: 0 };

  const logIds = new Set(logs.map((l) => l.id));
  const newLogs = [];
  for (const log of backup.logs) {
    if (!validLog(log)) { counts.invalid++; continue; }
    if (logIds.has(log.id)) { counts.existing++; continue; }
    logIds.add(log.id);
    newLogs.push({
      id: log.id,
      templateId: log.templateId ?? null,
      templateName: log.templateName ?? null,
      date: log.date,
      startedAt: log.startedAt ?? null,
      finishedAt: log.finishedAt ?? null,
      exercises: log.exercises,
      note: log.note ?? null,
    });
  }
  counts.logs = newLogs.length;

  const templateIds = new Set(customTemplates.map((t) => t.id));
  const newTemplates = [];
  for (const t of backup.customTemplates) {
    if (!validTemplate(t)) { counts.invalid++; continue; }
    if (templateIds.has(t.id)) { counts.existing++; continue; }
    templateIds.add(t.id);
    newTemplates.push({ id: t.id, name: t.name, exercises: [] });
  }
  counts.templates = newTemplates.length;

  // Full lists per template, ready for upsertCustomExercises. New exercises go
  // last, after the ones already in the template.
  const exercises = {};
  const restored = []; // ids of seeded templates that get the backup's list
  for (const [templateId, list] of Object.entries(backup.customExercises)) {
    if (templateId === REGISTRY_KEY) continue; // handled with the registry below
    if (!Array.isArray(list)) { counts.invalid++; continue; }
    const current = customExercises[templateId] ?? [];
    const seeded = logs.length === 0 && workoutTemplates.find((t) => t.id === templateId)?.exercises;
    if (seeded && sameData(current, seeded) && list.every(validExercise)) {
      if (sameData(list, current)) {
        counts.existing += list.length;
      } else {
        exercises[templateId] = list;
        restored.push(templateId);
        counts.restored++;
      }
      continue;
    }
    const ids = new Set(current.map((e) => e.id));
    const added = [];
    for (const ex of list) {
      if (!validExercise(ex)) { counts.invalid++; continue; }
      if (ids.has(ex.id)) { counts.existing++; continue; }
      ids.add(ex.id);
      added.push(ex);
    }
    if (added.length) {
      exercises[templateId] = [...current, ...added];
      counts.exercises += added.length;
    }
  }

  // Full list of the user's own registry entries, or null when nothing is new
  const oldRegistry = backup.customExercises[REGISTRY_KEY];
  const registry = [...registryCustom];
  for (const entry of [
    ...(backup.registryExercises ?? []),
    ...(Array.isArray(oldRegistry) ? oldRegistry : []),
  ]) {
    if (!validRegistryEntry(entry)) { counts.invalid++; continue; }
    if (registry.some((e) => e.id === entry.id) || findRegistryEntry(mergeRegistry(registry), entry.name)) {
      counts.existing++;
      continue;
    }
    registry.push(entry);
    counts.registry++;
  }

  const names = {};
  for (const [exerciseId, name] of Object.entries(backup.exerciseNames)) {
    if (typeof name !== "string" || !name.trim()) { counts.invalid++; continue; }
    if (customNames[exerciseId] !== undefined) { counts.existing++; continue; }
    names[exerciseId] = name;
    counts.names++;
  }

  return {
    logs: newLogs,
    templates: newTemplates,
    exercises,
    restored,
    registry: counts.registry ? registry : null,
    names,
    counts,
  };
}

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// "12 pass, 1 mall och 3 övningar importerade. 40 fanns redan."
export function importSummary(counts) {
  const parts = [];
  if (counts.logs) parts.push(plural(counts.logs, "pass", "pass"));
  if (counts.templates) parts.push(plural(counts.templates, "mall", "mallar"));
  if (counts.exercises) parts.push(plural(counts.exercises, "övning", "övningar"));
  if (counts.registry) parts.push(plural(counts.registry, "egen övning i registret", "egna övningar i registret"));
  if (counts.names) parts.push(plural(counts.names, "namn", "namn"));

  let text = parts.length
    ? `${parts.length > 1 ? `${parts.slice(0, -1).join(", ")} och ${parts.at(-1)}` : parts[0]} importerade.`
    : counts.restored ? "" : "Inget nytt att importera.";
  if (counts.restored) text += ` ${plural(counts.restored, "inbyggd mall återställd", "inbyggda mallar återställda")} från backupen.`;
  if (counts.existing) text += ` ${counts.existing} fanns redan.`;
  if (counts.invalid) text += ` ${plural(counts.invalid, "ogiltig post", "ogiltiga poster")} hoppades över.`;
  return text.trim();
}
