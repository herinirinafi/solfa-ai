"use client";

import { ApiDetectedEvent } from "@/lib/api";

function durationLabel(duration: number) { return duration >= 1 ? `${duration}/4` : `1/${Math.round(4 / duration)}`; }

export default function TranscriptionEditor({ title, tonic, tempo, timeSignature, events, onBack }: { title: string; tonic: string; tempo: string; timeSignature: string; events: ApiDetectedEvent[]; onBack: () => void }) {
  const measures = events.reduce<Record<number, ApiDetectedEvent[]>>((groups, event) => { (groups[event.measure] ??= []).push(event); return groups; }, {});
  const entries = Object.entries(measures);
  return <div className="wide-screen editor-screen"><div className="editor-title"><div><span className="step-kicker">ÉTAPE 5 SUR 5 · ÉDITEUR</span><h1>{title}</h1><p>Les résultats du service IA sont maintenant éditables.</p></div><div className="editor-actions"><button className="outline-button">Écouter</button><button className="primary-button">Exporter en PDF</button></div></div>
    <div className="editor-meta"><span><b>Tonique</b> {tonic}</span><span><b>Tonalité</b> analyse IA</span><span><b>Tempo</b> {tempo} BPM</span><span><b>Mesure</b> {timeSignature}</span><span className="saved">Résultats enregistrés</span></div>
    <div className="editor-layout"><section className="card notation-card"><div className="notation-tools"><div><button className="tool active">Note</button><button className="tool">Silence</button><button className="tool">Prolongation</button></div><div><button className="tool">Annuler</button><button className="tool">Rétablir</button></div></div>
      {entries.length ? entries.map(([measure, measureEvents]) => <div key={measure}><div className="measure-label">MESURE {measure}</div><div className="notation-line">{measureEvents.map((event) => <span key={event.id}>{event.solfaDegree ?? "?"}<small>{durationLabel(event.durationBeats)}</small></span>)}<b>||</b></div></div>) : <div className="empty-notation">Aucun événement musical n’est encore disponible.</div>}
      <button className="add-measure">+ Ajouter une mesure</button><div className="lyrics-field"><label>PAROLES <em>Facultatif</em></label><textarea placeholder="Saisissez les paroles ici, une syllabe par note..."/></div></section><aside className="card editor-side"><h3>Lecture synthétique</h3><div className="player"><button className="player-play">Lire</button><div className="player-bar"><i/><span/></div><span>00:00</span></div><label className="tempo-control">Tempo de lecture <b>100%</b><input type="range" min="50" max="150" defaultValue="100"/></label><hr/><h3>Actions rapides</h3><button className="side-action">Exporter en PDF</button><button className="side-action" onClick={onBack}>Revoir les paramètres</button></aside></div>
  </div>;
}
