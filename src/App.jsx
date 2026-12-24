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
import { isOutdatedBuiltin } from "./data/builtinHistory";
import { mergeRegistry, ownEntry } from "./data/exerciseRegistry";
import * as db from "./lib/db";
import { latestExerciseByKey, buildTemplateExercises } from "./lib/exerciseName";
import { maxWeightByKey } from "./lib/pr";
import { previousLogOf, logVolume } from "./lib/stats";
import { exportTemplateToOpenGym } from "./lib/openGymPlan";
import { useTheme } from "./hooks/useTheme";
import { useRestTimer } from "./hooks/useRestTimer";
import { useSwipeBack } from "./hooks/useSwipeBack";
import "./App.css";

const SESSION_NOT_SAVED =
  "Det pågående passet kunde inte sparas. Stäng inte appen. Kontrollera uppkopplingen och ändra något i passet, så sparas allt igen.";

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
  const [activeSession, setActiveSession] = useState(null);
  const [view, setView] = useState("home");
  const [activeTemplate, setActiveTemplate] = useState(null);
  // True while a finished workout is being saved; the app is inert meanwhile
  const [finishing, setFinishing] = useState(false);
  // The latest failed save: { kind, text }
  const [notice, setNotice] = useState(null);
  const debounceRef = useRef(null);
  const saveQueues = useRef({});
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

  // Awaits a save and returns whether it worked; a failure shows the message, if
  // any. A kind is something that is always saved whole: its saves run one at a
  // time, so an old one never lands after a newer one, and waiting saves that
  // have been replaced by a newer one are skipped. A success clears its kind's notice.
  async function trySave(kind, message, save) {
    const queue = (saveQueues.current[kind] ??= { tail: Promise.resolve() });
    queue.latest = save;
    const run = queue.tail.then(() => (queue.latest === save ? save() : undefined));
    queue.tail = run.catch(() => {});
    try {
      await run;
      if (queue.latest === save) clearNotice(kind);
      return true;
    } catch (error) {
      console.error(error);
      if (message && queue.latest === save) setNotice({ kind, text: message });
      return false;
    }
  }

  function clearNotice(kind) {
    setNotice((prev) => (prev?.kind === kind ? null : prev));
  }

  function saveExercises(templateId, exercises) {
    return trySave(
      `exercises:${templateId}`,
      "Övningarna i passet kunde inte sparas. Kontrollera uppkopplingen och ändra något i passet, så sparas hela listan igen.",
      () => db.upsertCustomExercises(templateId, exercises)
    );
  }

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

      // Seed built-in templates to DB, and update those still at an earlier version
      const builtins = workoutTemplates.filter((t) => !t.demo);
      const seedOps = builtins.flatMap((t) => {
        const ops = [];
        const existing = customTpls.find((c) => c.id === t.id);
        if (!existing) ops.push(db.upsertCustomTemplate({ id: t.id, name: t.name }));
        if (!customEx[t.id] || isOutdatedBuiltin(t, customEx[t.id])) ops.push(db.upsertCustomExercises(t.id, t.exercises));
        return ops;
      });
      if (seedOps.length) {
        try {
          await Promise.all(seedOps);
          [customTpls, customEx] = await Promise.all([db.getCustomTemplates(), db.getCustomExercises()]);
        } catch (error) {
          console.error(error);
          setNotice({ kind: "seed", text: "De inbyggda passen kunde inte uppdateras. Kontrollera uppkopplingen och ladda om appen." });
        }
      }

      setLogs(logsData);
      setCustomExercises(customEx);
      setCustomNames(names);
      setActiveSession(session);
      setCustomTemplates(customTpls);
      setRegistryCustom(registryEx);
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
    await saveExercises(templateId, updated);
  }

  async function removeExercise(templateId, exerciseId) {
    const updated = (customExercises[templateId] ?? []).filter((e) => e.id !== exerciseId);
    setCustomExercises((prev) => ({ ...prev, [templateId]: updated }));
    await saveExercises(templateId, updated);
  }

  async function updateExercise(templateId, exerciseId, changes) {
    const updated = (customExercises[templateId] ?? []).map((e) =>
      e.id === exerciseId ? { ...e, ...changes } : e
    );
    setCustomExercises((prev) => ({ ...prev, [templateId]: updated }));
    await saveExercises(templateId, updated);
  }

  async function startWorkout(template) {
    const merged = mergedTemplate(template);
    const session = {
      templateId: merged.id,
      templateName: merged.name,
      startedAt: new Date().toISOString(),
      sets: null,
      demo: merged.demo ?? false,
      // Id of the log this session becomes, so saving it twice gives one log
      logId: crypto.randomUUID(),
    };
    setActiveSession(session);
    setActiveTemplate(merged);
    setView("session");
    if (!merged.demo) await saveSession(session);
  }

  function saveSession(session, message = SESSION_NOT_SAVED) {
    return trySave("session", message, () => db.saveActiveSession(session));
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
    await trySave(
      `template:${t.id}`,
      `”${name}” kunde inte sparas. Kontrollera uppkopplingen, ladda om appen och skapa passet igen.`,
      () => db.upsertCustomTemplate(t)
    );
    return t;
  }

  async function duplicateTemplate(template) {
    const newId = crypto.randomUUID();
    const newTemplate = { id: newId, name: `${template.name} (kopia)`, exercises: [] };
    const exercises = [...template.exercises, ...(customExercises[template.id] ?? [])];
    setCustomTemplates((prev) => [...prev, newTemplate]);
    if (exercises.length > 0) {
      setCustomExercises((prev) => ({ ...prev, [newId]: exercises }));
    }
    await trySave(
      `template:${newId}`,
      `”${newTemplate.name}” kunde inte sparas. Kontrollera uppkopplingen, ladda om appen och duplicera passet igen.`,
      async () => {
        if (exercises.length > 0) await db.upsertCustomExercises(newId, exercises);
        await db.upsertCustomTemplate(newTemplate);
      }
    );
  }

  async function removeCustomTemplate(id) {
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
    setCustomExercises((prev) => { const next = { ...prev }; delete next[id]; return next; });
    await trySave(
      `template:${id}`,
      "Passet kunde inte tas bort. Kontrollera uppkopplingen, ladda om appen och ta bort det igen.",
      () => Promise.all([db.deleteCustomTemplate(id), db.deleteCustomExercisesForTemplate(id)])
    );
  }

  function saveSessionState(sets) {
    const updated = { ...activeSession, sets };
    setActiveSession(updated);
    if (activeSession?.demo) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => saveSession(updated), 2000);
  }

  // The session is only let go of once its log is saved. A failed save leaves
  // the session view as it was, and a retry reuses the log id.
  async function finishWorkout(finished) {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!activeSession?.demo) {
      // Sessions started before logId existed get it here
      const log = { ...finished, id: activeSession.logId ?? finished.id };
      const session = { ...activeSession, logId: log.id };
      setActiveSession(session);
      setFinishing(true);
      clearNotice("finish");
      const saved = await trySave(
        "finish",
        "Passet kunde inte sparas. Allt du fyllt i finns kvar. Kontrollera uppkopplingen och tryck på Spara pass igen.",
        () => db.saveLog(log)
      );
      setFinishing(false);
      if (!saved) {
        saveSession(session, null);
        return;
      }
      // Again, in case something was still changed while the log was being saved
      if (debounceRef.current) clearTimeout(debounceRef.current);
      setLogs((prev) => [log, ...prev.filter((l) => l.id !== log.id)]);
    }
    setActiveSession(null);
    setView("home");
    setActiveTemplate(null);
    if (!activeSession?.demo) {
      await trySave(
        "session",
        "Passet är sparat i historiken, men kan visas som pågående nästa gång du öppnar appen. Avbryt det i så fall.",
        db.clearActiveSession
      );
    }
  }

  function cancelWorkout() {
    pauseSession();
    setView("home");
    setActiveTemplate(null);
  }

  async function abandonWorkout() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    setActiveSession(null);
    setView("home");
    setActiveTemplate(null);
    clearNotice("finish");
    if (!activeSession?.demo) {
      await trySave(
        "session",
        "Passet kunde inte tas bort och kan visas som pågående nästa gång du öppnar appen. Avbryt det igen då.",
        db.clearActiveSession
      );
    }
  }

  // Leaving an ongoing session through the tab bar keeps it active, same as "Pausa"
  function pauseSession() {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!activeSession?.demo) saveSession(activeSession);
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
    await trySave(
      `log:${id}`,
      "Passet kunde inte tas bort ur historiken. Kontrollera uppkopplingen, ladda om appen och ta bort det igen.",
      () => db.deleteLog(id)
    );
  }

  async function updateLogTimestamps(id, startedAt, finishedAt) {
    setLogs((prev) => prev.map((l) => l.id === id ? { ...l, startedAt, finishedAt } : l));
    await trySave(
      `log:${id}`,
      "De nya tiderna kunde inte sparas. Kontrollera uppkopplingen och ändra tiderna igen.",
      () => db.updateLogTimestamps(id, startedAt, finishedAt)
    );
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
    <div className="app" inert={finishing}>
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
          onReorder={(ordered) => { setCustomExercises((prev) => ({ ...prev, [activeTemplate.id]: ordered })); saveExercises(activeTemplate.id, ordered); }}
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
          finishing={finishing}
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
          onLogout={() => { localStorage.removeItem("auth"); setAuthenticated(false); }}
        />
      )}
      {notice && (
        <div className="save-notice" role="alert">
          <p>{notice.text}</p>
          <button type="button" className="save-notice-close" onClick={() => setNotice(null)} aria-label="Stäng">✕</button>
        </div>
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
