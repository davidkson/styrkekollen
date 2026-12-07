import { useEffect, useState } from "react";
import ExerciseFigure from "./ExerciseFigure";

function prefersReducedMotion() {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

// Technique sheet opened from the ⓘ button on an exercise card: looping
// animation, tempo and short tips. With reduced motion it starts paused on the
// guide's key position; pressing play still animates.
export default function ExerciseGuideSheet({ name, guide, onClose }) {
  const [reduced] = useState(prefersReducedMotion);
  const [playing, setPlaying] = useState(!reduced);
  const [started, setStarted] = useState(!reduced);

  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  function togglePlay() {
    setPlaying((p) => !p);
    setStarted(true);
  }

  return (
    <div className="session-sheet guide-sheet" role="dialog" aria-label={`Teknik: ${name}`}>
      <div className="guide-panel">
        <div className="guide-head">
          <span className="guide-title">{name}</span>
          <button type="button" className="guide-close" onClick={onClose} aria-label="Stäng">✕</button>
        </div>
        <ExerciseFigure guide={guide} playing={playing} still={!started} />
        <div className="guide-controls">
          <span className="guide-tempo">{guide.tempo}</span>
          <button
            type="button"
            className="guide-play"
            onClick={togglePlay}
            aria-label={playing ? "Pausa animationen" : "Spela animationen"}
          >
            {playing ? "▮▮ Paus" : "► Spela"}
          </button>
        </div>
        <ul className="guide-tips">
          {guide.tips.map((tip) => <li key={tip}>{tip}</li>)}
        </ul>
      </div>
    </div>
  );
}
