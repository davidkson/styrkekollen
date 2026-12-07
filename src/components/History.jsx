import { useState } from "react";
import { IconPencil } from "./icons";
import { logExerciseName, exerciseKey } from "../lib/exerciseName";
import { maxWeight } from "../lib/pr";
import { isWarmup, workingSets } from "../lib/warmup";
import { rirSuffix } from "../lib/rir";
import { logsToOpenGymCsv } from "../lib/openGymExport";
import { deliverFile } from "../lib/deliverFile";
import { logVolume, logSetCount, previousLogOf, formatKg } from "../lib/stats";
import { MetricRow, Trend } from "./Metrics";

function formatTime(iso) {
  return new Date(iso).toLocaleTimeString("sv-SE", { hour: "2-digit", minute: "2-digit" });
}

function formatDuration(startedAt, finishedAt) {
  const ms = new Date(finishedAt) - new Date(startedAt);
  if (ms <= 0) return null;
  const totalMin = Math.round(ms / 60000);
  if (totalMin < 60) return `${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}min` : `${h}h`;
}

function toInputValue(iso) {
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function exportToOpenGym(logs, customNames, templateExercises) {
  const csv = logsToOpenGymCsv(logs, customNames, templateExercises);
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const filename = `styrkekollen-opengym-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.csv`;
  return deliverFile(csv, filename, "text/csv");
}

function est1RM(sets) {
  let best = 0;
  for (const s of sets) {
    const w = parseFloat(s.weight);
    const r = parseInt(s.reps);
    if (w > 0 && r > 1) {
      const orm = w * (1 + r / 30);
      if (orm > best) best = orm;
    }
  }
  return best > 0 ? Math.round(best * 10) / 10 : null;
}

// keyFor(ex, log) returns the normalized name key so the same exercise is
// matched across templates even though its exerciseId differs per template.
// Counts all logged sets, not only done ones: logs keep unchecked sets with
// prefilled weights, and switching to done-only would change past PRs.
function getPRs(log, allLogs, keyFor) {
  const olderLogs = allLogs.filter((l) => new Date(l.date) < new Date(log.date));
  const prs = {};
  for (const ex of log.exercises) {
    const currentMax = maxWeight(ex.sets);
    if (currentMax === 0) continue;
    const key = keyFor(ex, log);
    let prevMax = 0;
    for (const older of olderLogs) {
      for (const olderEx of older.exercises) {
        if (keyFor(olderEx, older) !== key) continue;
        const w = maxWeight(olderEx.sets);
        if (w > prevMax) prevMax = w;
      }
    }
    if (currentMax > prevMax && prevMax > 0) prs[ex.exerciseId] = currentMax;
  }
  return prs;
}

export default function History({ logs, customNames, templateExercises, onDelete, onUpdateTimestamps, onProgress }) {
  const [confirmingId, setConfirmingId] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [expandedIds, setExpandedIds] = useState(new Set());

  const sorted = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));

  function toggleExpand(id) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function startEditing(log) {
    setEditingId(log.id);
    setEditStart(log.startedAt ? toInputValue(log.startedAt) : "");
    setEditEnd(log.finishedAt ? toInputValue(log.finishedAt) : "");
  }

  function saveEditing() {
    onUpdateTimestamps(editingId, new Date(editStart).toISOString(), new Date(editEnd).toISOString());
    setEditingId(null);
  }

  function exerciseName(log, ex) {
    return logExerciseName(log, ex, customNames, templateExercises);
  }

  function keyFor(ex, log) {
    return exerciseKey(exerciseName(log, ex), ex.exerciseId);
  }

  return (
    <div className="history">
      <div className="session-header">
        <span />
        <h2>Historik</h2>
        <span />
      </div>

      {logs.length > 0 && (
        <button className="progress-nav-btn" onClick={onProgress}>
          Övningsutveckling
          <span className="chevron" aria-hidden="true">›</span>
        </button>
      )}

      <button
        className="progress-nav-btn"
        disabled={logs.length === 0}
        onClick={() => exportToOpenGym(logs, customNames, templateExercises)}
      >
        Exportera till openGym
      </button>

      {sorted.length === 0 && <p className="empty">Inga pass loggade ännu.</p>}

      {sorted.map((log) => {
        const expanded = expandedIds.has(log.id);
        const prs = getPRs(log, logs, keyFor);
        const hasPR = Object.keys(prs).length > 0;
        // Warm-up sets are shown but not counted
        const doneSets = logSetCount(log);
        const exCount = log.exercises.filter((ex) => workingSets(ex.sets).some((s) => s.done || s.weight || s.reps)).length;
        const volume = logVolume(log);
        const prev = expanded ? previousLogOf(log, logs) : null;

        return (
          <div key={log.id} className={`history-entry${expanded ? " history-entry--expanded" : ""}`}>
            {/* Header row — always visible */}
            <div className="history-entry-header" onClick={() => toggleExpand(log.id)} style={{ cursor: "pointer" }}>
              <div className="history-entry-meta">
                <div className="history-entry-top">
                  <span className="history-entry-name">{log.templateName}<span className="chevron" aria-hidden="true">›</span></span>
                  {hasPR && <span className="pr-flag">PR</span>}
                </div>
                <div className="history-entry-date">
                  {new Date(log.date).toLocaleDateString("sv-SE", {
                    weekday: "long", year: "numeric", month: "long", day: "numeric",
                  })}
                </div>
                <div className="history-entry-summary">
                  {log.startedAt && log.finishedAt && (
                    <>
                      <span>{formatTime(log.startedAt)} – {formatTime(log.finishedAt)}</span>
                      {formatDuration(log.startedAt, log.finishedAt) && (
                        <span className="duration-badge">{formatDuration(log.startedAt, log.finishedAt)}</span>
                      )}
                      <span className="summary-sep">·</span>
                    </>
                  )}
                  <span>{exCount} övn · {doneSets} set</span>
                  {volume > 0 && (
                    <>
                      <span className="summary-sep">·</span>
                      <span>{Math.round(volume).toLocaleString("sv-SE")} kg</span>
                    </>
                  )}
                </div>
              </div>
              <div className="history-entry-actions" onClick={(e) => e.stopPropagation()}>
                {confirmingId === log.id ? (
                  <div className="delete-confirm">
                    <span>Ta bort?</span>
                    <button className="delete-confirm-yes" onClick={() => { onDelete(log.id); setConfirmingId(null); }}>Ja</button>
                    <button className="delete-confirm-no" onClick={() => setConfirmingId(null)}>Nej</button>
                  </div>
                ) : (
                  <button className="delete-btn" onClick={() => setConfirmingId(log.id)}>✕</button>
                )}
              </div>
            </div>

            {/* Expandable body */}
            {expanded && (
              <div className="history-entry-body">
                {/* Timestamp editor */}
                {editingId === log.id ? (
                  <div className="timestamp-edit">
                    <label><span>Start</span>
                      <input type="datetime-local" value={editStart} onChange={(e) => setEditStart(e.target.value)} />
                    </label>
                    <label><span>Slut</span>
                      <input type="datetime-local" value={editEnd} onChange={(e) => setEditEnd(e.target.value)} />
                    </label>
                    <div className="timestamp-edit-actions">
                      <button className="delete-confirm-no" onClick={() => setEditingId(null)}>Avbryt</button>
                      <button className="delete-confirm-yes" style={{ background: "var(--green)" }} onClick={saveEditing}>Spara</button>
                    </div>
                  </div>
                ) : log.startedAt && log.finishedAt ? (
                  <div className="history-entry-duration">
                    {formatTime(log.startedAt)} – {formatTime(log.finishedAt)}
                    {formatDuration(log.startedAt, log.finishedAt) && (
                      <span className="duration-badge">{formatDuration(log.startedAt, log.finishedAt)}</span>
                    )}
                    <button className="timestamp-edit-btn" onClick={() => startEditing(log)} title="Ändra tider"><IconPencil /></button>
                  </div>
                ) : null}

                {/* Key metrics vs the previous session of the same template */}
                <div className="history-metrics">
                  <MetricRow
                    label="Volym"
                    value={formatKg(volume)}
                    unit="kg"
                    trend={prev ? <Trend current={volume} previous={logVolume(prev)} format={(v) => `${formatKg(v)} kg`} /> : null}
                  />
                  <MetricRow
                    label="Arbetsset"
                    value={doneSets}
                    trend={prev ? <Trend current={doneSets} previous={logSetCount(prev)} format={(v) => `${v} set`} /> : null}
                  />
                </div>

                {/* Session note */}
                {log.note && (
                  <div className="history-session-note">
                    <span className="history-session-note-label">Anteckning</span>
                    {log.note}
                  </div>
                )}

                {/* Exercise details */}
                <div className="history-exercises">
                  {log.exercises.map((ex) => {
                    const doneSets = ex.sets.filter((s) => s.done || s.weight || s.reps);
                    if (!doneSets.length) return null;
                    const isPR = !!prs[ex.exerciseId];
                    return (
                      <div key={ex.exerciseId} className={`history-exercise${isPR ? " history-exercise--pr" : ""}`}>
                        <span className="history-ex-name">
                          {exerciseName(log, ex)}
                          {isPR && <span className="pr-badge">PR {prs[ex.exerciseId]}kg</span>}
                        </span>
                        <span className="history-ex-sets">
                          {doneSets.map((s, i) => (
                            <span key={i} className={`history-set-chip${isWarmup(s) ? " history-set-chip--warmup" : ""}`}>
                              {isWarmup(s) && <span className="history-set-chip-tag" title="Uppvärmning">U</span>}
                              {s.weight ? `${s.weight}kg × ` : ""}{s.reps || "—"}{!s.weight ? " reps" : ""}{rirSuffix(s.rir)}
                            </span>
                          ))}
                          {(() => { const orm = est1RM(workingSets(doneSets)); return orm ? <span className="orm-badge">1RM ~{orm}kg</span> : null; })()}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Expand toggle */}
            <button className="history-expand-btn" onClick={() => toggleExpand(log.id)}>
              {expanded ? "▲ Dölj" : "▼ Visa detaljer"}
            </button>
          </div>
        );
      })}
    </div>
  );
}
