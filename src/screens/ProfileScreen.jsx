import { useState } from "react";
import Modal from "../components/Modal.jsx";
import { runAiTest } from "../lib/ai.js";
import { useTheme } from "../lib/theme.js";
import { actions, allSaved, allTrips, useStore } from "../lib/store.js";

export default function ProfileScreen() {
  const s = useStore();
  const { theme, set: setTheme } = useTheme();
  const saved = allSaved(s), trips = allTrips(s);
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState("");
  const [results, setResults] = useState(null);

  const passed = results?.filter((r) => r.pass).length ?? 0;

  const savePlace = () => { actions.addSaved(name.trim()); setName(""); setShowAdd(false); };

  return (
    <div className="page">
      <div className="card">
        <div className="title big">{s.userName || "Commuter"}</div>
        <div>Role: Commuter • Location {s.consent ? "ON" : "OFF"}</div>
      </div>

      <label className="row between">
        <span>Location consent</span>
        <input type="checkbox" role="switch" checked={s.consent} onChange={(e) => actions.setConsent(e.target.checked)} />
      </label>

      <h4 className="h">Wika / Language</h4>
      <div className="chips">
        {[["en", "English"], ["tl", "Filipino"]].map(([k, label]) => (
          <button key={k} className={"chip" + (s.lang === k ? " on" : "")} onClick={() => actions.setLang(k)}>{label}</button>
        ))}
      </div>

      <h4 className="h">Tema / Theme</h4>
      <div className="chips">
        {[["system", "System"], ["light", "Light"], ["dark", "Dark"]].map(([k, label]) => (
          <button key={k} className={"chip" + (theme === k ? " on" : "")} onClick={() => setTheme(k)}>{label}</button>
        ))}
      </div>

      <h4 className="h">Mga Naka-save na Lugar / Saved Places</h4>
      <div className="chips wrap">
        {saved.map((p) => <span key={p.name} className="chip">{p.name}</span>)}
        <button className="link" onClick={() => setShowAdd(true)}>+ Add</button>
      </div>

      <h4 className="h">Trip History</h4>
      {trips.map((t) => (
        <div key={t.id} className="card row">
          <div className="grow">
            <div className="title">{t.dest}</div>
            <div className="muted small">₱{t.fare} • ~{t.minutes} min • {t.time}</div>
          </div>
          <span aria-label={`${t.rating} of 5 stars`}>{"★".repeat(t.rating) + "☆".repeat(5 - t.rating)}</span>
        </div>
      ))}

      <hr />
      <h4 className="h">AI Module — Accuracy Test (Chapter 3)</h4>
      <button className="btn" onClick={() => setResults(runAiTest())}>Run AI Accuracy Test</button>
      {results && (
        <div className="card">
          <div className="title">
            Intent accuracy: {passed}/{results.length} ({Math.round((passed * 100) / results.length)}%)
          </div>
          {results.map((r) => (
            <div key={r.q} className="small">{r.pass ? "✓" : "✗"} {r.q}</div>
          ))}
        </div>
      )}

      {showAdd && (
        <Modal title="Save Place" onClose={() => setShowAdd(false)}
               actions={<button className="link" onClick={savePlace} disabled={!name.trim()}>Save</button>}>
          <label className="field"><span>Pangalan ng lugar</span>
            <input value={name} onChange={(e) => setName(e.target.value)} autoFocus /></label>
        </Modal>
      )}
    </div>
  );
}
