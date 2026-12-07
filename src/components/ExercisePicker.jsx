import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { MUSCLE_GROUPS, searchRegistry, findRegistryEntry, normalizeSearch } from "../data/exerciseRegistry";
import { findGuide } from "../data/exerciseGuides";

const GROUP_LABEL = Object.fromEntries(MUSCLE_GROUPS.map((g) => [g.id, g.label]));

// Touch devices get no autofocus, so the keyboard doesn't hide the list
function canAutofocus() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(pointer: fine)").matches;
}

// Shared exercise chooser: search, muscle-group chips and the registry list.
// "Ny övning" creates the user's own registry entry and picks it right away.
//
//   registry     built-in + own entries (mergeRegistry)
//   currentName  name to mark as chosen
//   onPick(entry)
//   onCreate({ name, group, equipment, bodyweight }) -> Promise<entry>
//   onClose()
export default function ExercisePicker({ title = "Välj övning", registry, currentName, onPick, onCreate, onClose }) {
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState(null);
  const [creating, setCreating] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [autofocus] = useState(canAutofocus);

  const hits = useMemo(
    () => searchRegistry(registry, query, group).sort((a, b) => a.name.localeCompare(b.name, "sv")),
    [registry, query, group]
  );
  // Hits in the other groups, offered when the chosen group has none
  const otherHits = useMemo(
    () => (group && query.trim() && hits.length === 0 ? searchRegistry(registry, query, null).length : 0),
    [registry, query, group, hits.length]
  );
  const currentKey = normalizeSearch(currentName);

  // Escape closes; the page behind doesn't scroll while the picker is open
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  function startCreate() {
    setError("");
    setCreating({ name: query.trim(), group: group ?? "", equipment: "", bodyweight: false });
  }

  async function submitCreate(e) {
    e.preventDefault();
    const name = creating.name.trim().replace(/\s+/g, " ");
    if (!name) { setError("Namn krävs"); return; }
    if (!creating.group) { setError("Välj muskelgrupp"); return; }
    // The same name already in the registry is picked instead of duplicated
    const existing = findRegistryEntry(registry, name);
    if (existing) { onPick(existing); return; }
    setSaving(true);
    try {
      const entry = await onCreate({
        name,
        group: creating.group,
        equipment: creating.equipment.trim(),
        bodyweight: creating.bodyweight,
      });
      onPick(entry);
    } catch {
      setError("Kunde inte spara övningen — försök igen");
      setSaving(false);
    }
  }

  const content = (
    <div className="picker-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="picker" role="dialog" aria-modal="true" aria-label={creating ? "Ny övning" : title}>
        <div className="picker-head">
          {creating && (
            <button type="button" className="picker-back" onClick={() => setCreating(null)} aria-label="Tillbaka till listan">←</button>
          )}
          <span className="picker-title">{creating ? "Ny övning" : title}</span>
          <button type="button" className="guide-close" onClick={onClose} aria-label="Stäng">✕</button>
        </div>

        {creating ? (
          <form className="picker-create" onSubmit={submitCreate}>
            {error && <p className="edit-error">{error}</p>}
            <label className="picker-field-label">
              <span>Namn</span>
              <input className="edit-input" placeholder="Namn på övningen" autoFocus={autofocus}
                value={creating.name} onChange={(e) => setCreating({ ...creating, name: e.target.value })} />
            </label>
            <div className="picker-field-label">
              <span>Muskelgrupp</span>
              <div className="picker-chips picker-chips--wrap" role="radiogroup" aria-label="Muskelgrupp">
                {MUSCLE_GROUPS.map((g) => (
                  <button key={g.id} type="button" role="radio" aria-checked={creating.group === g.id}
                    className={`picker-chip${creating.group === g.id ? " picker-chip--active" : ""}`}
                    onClick={() => setCreating({ ...creating, group: g.id })}>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
            <label className="picker-field-label">
              <span>Utrustning</span>
              <input className="edit-input" placeholder="t.ex. Hantlar"
                value={creating.equipment} onChange={(e) => setCreating({ ...creating, equipment: e.target.value })} />
            </label>
            <label className="bw-toggle">
              <input type="checkbox" checked={creating.bodyweight}
                onChange={(e) => setCreating({ ...creating, bodyweight: e.target.checked })} />
              Kroppsviktsövning (ingen vikt)
            </label>
            <div className="inline-add-actions">
              <button type="button" className="inline-cancel-btn" onClick={() => setCreating(null)}>Avbryt</button>
              <button type="submit" className="edit-add-btn picker-create-submit" disabled={saving}>
                {saving ? "Sparar…" : "Skapa och välj"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="picker-controls">
              <input
                className="edit-input picker-search"
                type="search"
                placeholder="Sök övning"
                aria-label="Sök övning"
                autoFocus={autofocus}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <div className="picker-chips" role="tablist" aria-label="Muskelgrupp">
                {[{ id: null, label: "Alla" }, ...MUSCLE_GROUPS].map((g) => (
                  <button key={g.label} type="button" role="tab" aria-selected={group === g.id}
                    className={`picker-chip${group === g.id ? " picker-chip--active" : ""}`}
                    onClick={() => setGroup(g.id)}>
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <ul className="picker-list">
              {hits.map((entry) => {
                const chosen = normalizeSearch(entry.name) === currentKey;
                return (
                  <li key={entry.id}>
                    <button type="button" className={`picker-item${chosen ? " picker-item--chosen" : ""}`} onClick={() => onPick(entry)}>
                      <span className="picker-item-main">
                        <span className="picker-item-name">
                          {entry.name}
                          {findGuide(entry.name) && <span className="picker-guide-mark" title="Har teknikguide" aria-label="Har teknikguide">ⓘ</span>}
                        </span>
                        <span className="picker-item-meta">
                          {[entry.equipment, !group && GROUP_LABEL[entry.group]].filter(Boolean).join(" · ")}
                          {entry.custom && <span className="picker-own">Egen</span>}
                        </span>
                      </span>
                      {chosen && <span className="picker-check" aria-label="Vald">✓</span>}
                    </button>
                  </li>
                );
              })}
              {hits.length === 0 && (
                <li className="picker-empty">
                  Ingen övning matchar{query.trim() ? ` ”${query.trim()}”` : ""}{group ? ` i ${GROUP_LABEL[group]}` : ""}.
                  {otherHits > 0 && (
                    <button type="button" className="picker-empty-link" onClick={() => setGroup(null)}>
                      Visa {otherHits} {otherHits === 1 ? "träff" : "träffar"} i alla grupper
                    </button>
                  )}
                </li>
              )}
              <li>
                <button type="button" className="picker-new" onClick={startCreate}>
                  + Ny övning{query.trim() ? `: ”${query.trim()}”` : ""}
                </button>
              </li>
            </ul>
          </>
        )}
      </div>
    </div>
  );

  return createPortal(content, document.body);
}

// Form field that shows the chosen exercise and opens the picker
export function PickerTrigger({ name, onClick, placeholder = "Välj övning…" }) {
  return (
    <button type="button" className={`edit-input picker-trigger${name ? "" : " picker-trigger--empty"}`} onClick={onClick}>
      <span className="picker-trigger-text">{name || placeholder}</span>
      <span className="picker-trigger-caret" aria-hidden="true">▼</span>
    </button>
  );
}
