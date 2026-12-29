"use client";

import { ApiProject } from "@/lib/api";

export default function MusicValidation({ project, tonic, setTonic, tempo, setTempo, onNext }: { project: ApiProject | null; tonic: string; setTonic: (value: string) => void; tempo: string; setTempo: (value: string) => void; onNext: () => void }) {
  const events = project?.events ?? [];
  const preview = events.slice(0, 12).map((event) => event.solfaDegree ?? "?").join(" ") || "Aucune note détectée";
  const confidence = events.length ? Math.round(events.reduce((sum, event) => sum + (event.confidence ?? 0), 0) / events.length * 100) : 0;
  return <div className="wide-screen">
    <div className="screen-intro left"><span className="step-kicker">ÉTAPE 4 SUR 5 · VÉRIFICATION</span><h1>Vérifiez les paramètres musicaux</h1><p>L’IA a terminé l’analyse. Confirmez les propositions avant de les transmettre à l’éditeur.</p></div>
    <div className="validation-layout"><div className="card validation-card"><div className="validation-head"><div><h2>Proposition de l’IA</h2><p>Confiance moyenne <b className="confidence">{confidence || 0}%</b></p></div><span className="ai-chip">Analyse terminée</span></div>
      <div className="field-grid"><label>Tonique<select value={tonic} onChange={(event) => setTonic(event.target.value)}><option>Do</option><option>Ré</option><option>Mi</option><option>Fa</option><option>Sol</option><option>La</option><option>C</option><option>D</option><option>E</option><option>F</option><option>G</option><option>A</option></select></label><label>Tonalité<select defaultValue={project?.keySignature ?? "major"}><option value="major">Majeur</option><option value="minor">Mineur</option></select></label><label>Tempo (BPM)<input value={tempo} onChange={(event) => setTempo(event.target.value)} type="number" min="40" max="200"/></label><label>Mesure<select defaultValue={project?.timeSignature ?? "4/4"}><option>4/4</option><option>3/4</option><option>6/8</option></select></label></div>
      <div className="detected-notes"><span>NOTES DÉTECTÉES</span><div className="solfa-preview">{preview}</div><small>{events.length} notes détectées · Tonalité proposée : {project?.keySignature ?? "à confirmer"}</small></div>
    </div><div className="confidence-panel"><h3>Fiabilité de l’analyse</h3><div className="confidence-line"><span>Notes</span><b>{confidence}%</b><div><i style={{ width: `${confidence}%` }}/></div></div><div className="confidence-line"><span>Tempo</span><b>{project?.tempoBpm ? "estimé" : "à vérifier"}</b><div><i style={{ width: project?.tempoBpm ? "90%" : "20%" }}/></div></div><p>Les événements analysés seront chargés dans l’éditeur après confirmation.</p></div></div>
    <div className="bottom-actions"><button className="ghost-button">Retour</button><button className="primary-button" onClick={onNext}>Générer la transcription</button></div>
  </div>;
}
