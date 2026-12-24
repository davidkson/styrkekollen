import { useState, useEffect, useRef, useMemo } from "react";
import Home from "./components/Home";
import WorkoutSession from "./components/WorkoutSession";
import History from "./components/History";
import EditPass from "./components/EditPass";
import ExerciseProgress from "./components/ExerciseProgress";
import Login from "./components/Login";
import MigratePrompt from "./components/MigratePrompt";
import Tools from "./components/Tools";
import TabBar from "./components/TabBar";
import { workoutTemplates } from "./data/workouts";
import { mergeRegistry, ownEntry } from "./data/exerciseRegistry";
import * as db from "./lib/db";
import { latestExerciseByKey, buildTemplateExercises } from "./lib/exerciseName";
import { maxWeightByKey } from "./lib/pr";
import { previousLogOf, logVolume } from "./lib/stats";
import { exportTemplateToOpenGym } from "./lib/openGymPlan";
import { buildBackup, backupFilename, planImport } from "./lib/backup";
import { deliverFile } from "./lib/deliverFile";
import { useTheme } from "./hooks/useTheme";
import { useRestTimer } from "./hooks/useRestTimer";
import { useSwipeBack } from "./hooks/useSwipeBack";
import "./App.css";

export default function App() {
  const { theme, toggle: toggleTheme, select: selectTheme } = useTheme();
  const timer = useRestTimer();
  const [authenticated, setAuthenticated] = useState(() => localStorage.getItem("auth") === "1");
  const [showMigrate, setShowMigrate] = useState(false);
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [customNames, setCustomNames] = useState({});
  const [customExercises, setCustomExercises] = useState({});
  const [customTemplates, setCustomTemplates] = useState([]);
  const [registryCustom, setRegistryCustom] = useState([]);
  const [dataLoaded, setDataLoaded] = useState(false);
  const [activeSession, setActiveSession] = useState(null);
  const [view, setView] = useState("home");
  const [activeTemplate, setActiveTemplate] = useState(null);
  const debounceRef = useRef(null);
  const templateExercises = useMemo(
    () => buildTemplateExercises(workoutTemplates, customExercises),
    [customExercises]
  );
  const registry = useMemo(() => mergeRegistry(registryCustom), [registryCustom]);

  // Swipe back only inside a tab — never between tabs. "edit" is the only
  // sub-view of a tab (it hangs off the home tab), so that is the only place
  // the gesture applies. The tab bar handles everything else.
  useSwipeBack(() => {
    setView("home");
    setActiveTemplate(null);
  }, view === "edit");

  useEffect(() => {
    if (!authenticated) { setLoading(false); return; }
    loadAll();
  }, [authenticated]);

  async function loadAll() {
    setLoading(true);
    try {
      let [logsData, customEx, names, session, customTpls, registryEx] = await Promise.all([
        db.getLogs(),
        db.getCustomExercises(),
        db.getExerciseNames(),
        db.getActiveSession(),
        db.getCustomTemplates(),
        db.getRegistryExercises(),
      ]);

      // Seed/sync built-in templates to DB
      const builtins = workoutTemplates.filter((t) => !t.demo);
      const BUILTIN_VERSION = 7;
      const storedVersion = parseInt(localStorage.getItem("builtin-tpl-version") ?? "0", 10);
      const needsSync = storedVersion < BUILTIN_VERSION;
      const seedOps = builtins.flatMap((t) => {
        const ops = [];
        const existing = customTpls.find((c) => c.id === t.id);
        if (!existing) ops.push(db.upsertCustomTemplate({ id: t.id, name: t.name }));
        if (!customEx[t.id] || needsSync) ops.push(db.upsertCustomExercises(t.id, t.exercises));
        return ops;
      });
      if (seedOps.length) {
        await Promise.all(seedOps);
        [customTpls, customEx] = await Promise.all([db.getCustomTemplates(), db.getCustomExercises()]);
      }
      if (needsSync) localStorage.setItem("builtin-tpl-version", String(BUILTIN_VERSION));

      setLogs(logsData);
      setCustomExercises(customEx);
      setCustomNames(names);
      setActiveSession(session);
      setCustomTemplates(customTpls);
      setRegistryCustom(registryEx);
      setDataLoaded(true);
    } finally {
      setLoading(false);
    }
  }

  function mergedTemplate(template) {
    return {
      ...template,
      exercises: [...(template.exercises ?? []), ...(customExercises[template.id] ?? [])],
    };
  }

  // A new entry of the user's own in the exercise registry, returned for picking
  async function createRegistryExercise({ name, group, equipment, bodyweight }) {
    const entry = { id: `custom-${crypto.randomUUID()}`, name, group, equipment, bodyweight };
    const updated = [...registryCustom, entry];
    await db.upsertRegistryExercises(updated);
    setRegistryCustom(updated);
    return ownEntry(entry);
  }

  async function addExercise(templateId, exercise) {
    const updated = [...(customExercises[templateId] ?? []), exercise];
    setCustomExercises((prev) => ({ ...prev, [templateId]: updated }));
    await db.upsertCustomExercises(templateId, updated);
  }

  async function removeExercise(templateId, exerciseId) {
    const updated = (customExercises[templateId] ?? []).filter((e) => e.id !== exerciseId);
    setCustomExercises((prev) => ({ ...prev, [templateId]: updated }));
    await db.upsertCustomExercises(templateId, updated);
  }

  async function updateExercise(templateId, exerciseId, changes) {
    const updated = (customExercises[templateId] ?? []).map((e) =>
      e.id === exerciseId ? { ...e, ...changes } : e
    );
    setCustomExercises((prev) => ({ ...prev, [templateId]: updated }));
    await db.upsertCustomExercises(templateId, updated);
  }

  async function startWorkout(template) {
    const merged = mergedTemplate(template);
    const session = {
      templateId: merged.id,
      templateName: merged.name,
      startedAt: new Date().toISOString(),
      sets: null,
      demo: merged.demo ?? false,
    };
    setActiveSession(session);
    setActiveTemplate(merged);
    setView("session");
    if (!merged.demo) await db.saveActiveSession(session);
  }

  function resumeWorkout() {
    const template =
      workoutTemplates.find((t) => t.demo && t.id === activeSession.templateId) ??
      customTemplates.find((t) => t.id === activeSession.templateId);
    setActiveTemplate(mergedTemplate(template));
    setView("session");
  }

  async function createTemplate(name) {
    const t = { id: crypto.randomUUID(), name, exercises: [] };
    setCustomTemplates((prev) => [...prev, t]);
    await db.upsertCustomTemplate(t);
    return t;
  }

  async function duplicateTemplate(template) {
    const newId = crypto.randomUUID();
    const newTemplate = { id: newId, name: `${template.name} (kopia)`, exercises: [] };
    const exercises = [...template.exercises, ...(customExercises[template.id] ?? [])];
    setCustomTemplates((prev) => [...prev, newTemplate]);
    if (exercises.length > 0) {
      setCustomExercises((prev) => ({ ...prev, [newId]: exercises }));
      await db.upsertCustomExercises(newId, exercises);
    }
    await db.upsertCustomTemplate(newTemplate);
  }

  async function removeCustomTemplate(id) {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    setCustomExercises((prev) => { const next = { ...prev }; delete next[id]; return next; });
    await Promise.all([db.deleteCustomTemplate(id), db.deleteCustomExercisesForTemplate(id)]);
  }

  function saveSessionState(sets) {
    const updated = { ...activeSession, sets };
    setActiveSession(updated);
    if (activeSession?.demo) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => db.saveActiveSession(updated), 2000);
  }

  async function finishWorkout(log) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    const isDemo = activeSession?.demo;
    setActiveSession(null);
    setView("home");
    setActiveTemplate(null);
    if (!isDemo) {
      setLogs((prev) => [log, ...prev]);
      await Promise.all([db.insertLog(log), db.clearActiveSession()]);
    }
  }

  async function cancelWorkout() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!activeSession?.demo) await db.saveActiveSession(activeSession);
    setView("home");
    setActiveTemplate(null);
  }

  async function abandonWorkout() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setActiveSession(null);
    setView("home");
    setActiveTemplate(null);
    if (!activeSession?.demo) await db.clearActiveSession();
  }

  // Leaving an ongoing session through the tab bar keeps it active, same as "Pausa"
  function pauseSession() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!activeSession?.demo) db.saveActiveSession(activeSession);
  }

  function navigate(next) {
    if (next === view) return;
    if (view === "session") pauseSession();
    setActiveTemplate(null);
    setView(next);
  }

  function handleStartTab() {
    if (activeSession) {
      if (view !== "session") resumeWorkout();
      return;
    }
    // No session to resume — the home view is where a pass is picked
    navigate("home");
  }

  async function deleteLog(id) {
    setLogs((prev) => prev.filter((l) => l.id !== id));
    await db.deleteLog(id);
  }

  async function updateLogTimestamps(id, startedAt, finishedAt) {
    setLogs((prev) => prev.map((l) => l.id === id ? { ...l, startedAt, finishedAt } : l));
    await db.updateLogTimestamps(id, startedAt, finishedAt);
  }

  async function exportBackup() {
    // After a failed load the state is empty, and so would the backup be
    if (!dataLoaded) throw new Error("Data not loaded");
    const backup = buildBackup({ logs, customTemplates, customExercises, customNames, registryCustom });
    return deliverFile(JSON.stringify(backup, null, 2), backupFilename(), "application/json");
  }

  // Merges a parsed backup into the data: only adds what is missing. Returns
  // the counts of the plan and what was actually written, and the error if it
  // stopped halfway. State is updated with what was written either way, so a
  // second run picks up where this one stopped.
  //
  // Compares with what is in the database right now, not with App state: whole
  // exercise lists are written, so stale state (another device, a failed load)
  // would overwrite entries. Throws before anything is written if that fails.
  async function importBackup(backup) {
    const [logs, customTemplates, customExercises, customNames, registryCustom] = await Promise.all([
      db.getLogs(),
      db.getCustomTemplates(),
      db.getCustomExercises(),
      db.getExerciseNames(),
      db.getRegistryExercises(),
    ]);
    const plan = planImport(backup, { logs, customTemplates, customExercises, customNames, registryCustom });
    const done = { ...plan.counts, logs: 0, templates: 0, restored: 0, exercises: 0, registry: 0, names: 0 };
    const addedLogs = [];
    const addedTemplates = [];
    const addedExercises = {};
    const addedNames = {};
    let registry = registryCustom;
    let error = null;

    try {
      for (const t of plan.templates) {
        await db.upsertCustomTemplate(t);
        addedTemplates.push(t);
        done.templates++;
      }
      for (const [templateId, list] of Object.entries(plan.exercises)) {
        await db.upsertCustomExercises(templateId, list);
        addedExercises[templateId] = list;
        if (plan.restored.includes(templateId)) done.restored++;
        else done.exercises += list.length - (customExercises[templateId]?.length ?? 0);
      }
      if (plan.registry) {
        await db.upsertRegistryExercises(plan.registry);
        registry = plan.registry;
        done.registry = plan.counts.registry;
      }
      for (const [exerciseId, name] of Object.entries(plan.names)) {
        await db.upsertExerciseName(exerciseId, name);
        addedNames[exerciseId] = name;
        done.names++;
      }
      // Logs in small parallel batches; record each insert that went through
      for (let i = 0; i < plan.logs.length; i += 10) {
        const batch = plan.logs.slice(i, i + 10);
        const results = await Promise.allSettled(batch.map((l) => db.insertLog(l)));
        results.forEach((r, j) => { if (r.status === "fulfilled") addedLogs.push(batch[j]); });
        done.logs = addedLogs.length;
        const failed = results.find((r) => r.status === "rejected");
        if (failed) throw failed.reason;
      }
    } catch (err) {
      error = err;
    }

    setCustomTemplates([...customTemplates, ...addedTemplates]);
    setCustomExercises({ ...customExercises, ...addedExercises });
    setRegistryCustom(registry);
    setCustomNames({ ...customNames, ...addedNames });
    setLogs([...logs, ...addedLogs].sort((a, b) => new Date(b.date) - new Date(a.date)));
    setDataLoaded(true);
    return { counts: done, error };
  }

  // Last logged entry per exercise name, from any template, for prefilling a session
  function previousExercises() {
    return latestExerciseByKey(logs, customNames, templateExercises);
  }

  // Heaviest done set per exercise name, the baseline for live PRs in a session
  function previousMaxWeights() {
    return maxWeightByKey(logs, customNames, templateExercises);
  }

  // Volume of the last logged session of this template, for the session's
  // "last time" comparison
  function previousTemplateVolume(templateId) {
    const prev = previousLogOf({ id: null, templateId, date: new Date().toISOString() }, logs);
    return prev ? logVolume(prev) : null;
  }

  function hasLocalData() {
    return (
      localStorage.getItem("workout-logs") ||
      localStorage.getItem("custom-exercises") ||
      localStorage.getItem("exercise-names") ||
      localStorage.getItem("active-session")
    );
  }

  if (!authenticated) {
    return (
      <Login onLogin={() => {
        setAuthenticated(true);
        if (hasLocalData()) setShowMigrate(true);
      }} />
    );
  }

  if (showMigrate) {
    return <MigratePrompt onDone={() => { setShowMigrate(false); loadAll(); }} />;
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-spinner" />
        <p>Laddar...</p>
      </div>
    );
  }

  return (
    <div className="app">
      {view === "home" && (
        <Home
          logs={logs}
          customExercises={customExercises}
          customTemplates={customTemplates}
          activeSession={activeSession}
          onStart={startWorkout}
          onResume={resumeWorkout}
          onEdit={(t) => { setActiveTemplate(t); setView("edit"); }}
          onCreateTemplate={async (name) => { const t = await createTemplate(name); setActiveTemplate(t); setView("edit"); }}
          onDuplicateTemplate={duplicateTemplate}
          onExportTemplate={(t) => exportTemplateToOpenGym(mergedTemplate(t), previousExercises(), customNames)}
          onDeleteTemplate={removeCustomTemplate}
          onOpenHistory={() => navigate("history")}
        />
      )}
      {view === "edit" && activeTemplate && (
        <EditPass
          template={activeTemplate}
          customExercises={customExercises[activeTemplate.id]}
          registry={registry}
          onCreateRegistryExercise={createRegistryExercise}
          onAdd={(ex) => addExercise(activeTemplate.id, ex)}
          onRemove={(id) => removeExercise(activeTemplate.id, id)}
          onReorder={(ordered) => { setCustomExercises((prev) => ({ ...prev, [activeTemplate.id]: ordered })); db.upsertCustomExercises(activeTemplate.id, ordered); }}
          onUpdate={(id, changes) => updateExercise(activeTemplate.id, id, changes)}
          onBack={() => { setView("home"); setActiveTemplate(null); }}
        />
      )}
      {view === "session" && activeTemplate && (
        <WorkoutSession
          template={activeTemplate}
          savedSets={activeSession?.templateId === activeTemplate.id ? activeSession.sets : null}
          previousExercises={previousExercises()}
          previousMaxWeights={previousMaxWeights()}
          previousVolume={previousTemplateVolume(activeTemplate.id)}
          customNames={customNames}
          registry={registry}
          onCreateRegistryExercise={createRegistryExercise}
          startedAt={activeSession?.startedAt}
          timer={timer}
          onSave={saveSessionState}
          onAddExercise={(ex) => addExercise(activeTemplate.id, ex)}
          onFinish={finishWorkout}
          onCancel={cancelWorkout}
          onAbandon={abandonWorkout}
          onToggleTheme={toggleTheme}
        />
      )}
      {view === "history" && (
        <History
          logs={logs}
          customNames={customNames}
          templateExercises={templateExercises}
          onDelete={deleteLog}
          onUpdateTimestamps={updateLogTimestamps}
          onProgress={() => setView("progress")}
        />
      )}
      {view === "progress" && (
        <ExerciseProgress
          logs={logs}
          customNames={customNames}
          templateExercises={templateExercises}
        />
      )}
      {view === "tools" && (
        <Tools
          theme={theme}
          onSelectTheme={selectTheme}
          onExportBackup={exportBackup}
          onImportBackup={importBackup}
          onLogout={() => { localStorage.removeItem("auth"); setAuthenticated(false); }}
        />
      )}
      <TabBar
        view={view}
        hasActiveSession={!!activeSession}
        onNavigate={navigate}
        onStart={handleStartTab}
      />
    </div>
  );
}
