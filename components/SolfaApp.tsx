"use client";

import { ChangeEvent, useEffect, useMemo, useState } from "react";
import { ApiProject, solfaApi } from "@/lib/api";
import AnalysisLive from "@/components/AnalysisLive";
import MusicValidation from "@/components/MusicValidation";
import TranscriptionEditor from "@/components/TranscriptionEditor";

type Screen = "dashboard" | "new" | "audio" | "analysis" | "validation" | "editor";
type Project = { id?: string; title: string; date: string; status: "Terminé" | "Brouillon"; duration: string; key: string };

const demoProjects: Project[] = [
  { title: "Amazing Grace", date: "Aujourd’hui, 10:42", status: "Terminé", duration: "01:18", key: "Sol majeur" },
  { title: "Chant du matin", date: "Hier, 16:08", status: "Brouillon", duration: "02:04", key: "Do majeur" },
  { title: "Mélodie sans titre", date: "12 juin 2024", status: "Terminé", duration: "00:46", key: "Fa majeur" },
];

const steps = ["Projet", "Audio", "Analyse IA", "Validation", "Éditeur"];

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const paths: Record<string, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    plus: <><path d="M12 5v14M5 12h14"/></>,
    folder: <path d="M3 7.5h6l2 2h10v8.8a1.7 1.7 0 0 1-1.7 1.7H4.7A1.7 1.7 0 0 1 3 18.3zM3 7.5V5.7A1.7 1.7 0 0 1 4.7 4h4l2 2H21"/>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 1.7-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5v.2h-2.4v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L8 17l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H6.7v-2.4h.2a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9L8 8.6l1.7-1.7.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.5v-.2h2.4v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1 1.7 1.7-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.5 1h.2V14h-.2a1.7 1.7 0 0 0-1.5 1z"/></>,
    help: <><circle cx="12" cy="12" r="9"/><path d="M9.8 9a2.3 2.3 0 1 1 3.7 1.8c-1 .7-1.5 1.1-1.5 2.4M12 16.5h.01"/></>,
    bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 8.5h18C21 16 18 16 18 9zM10 21h4"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    upload: <><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></>,
    mic: <><rect x="8" y="3" width="8" height="12" rx="4"/><path d="M5 12a7 7 0 0 0 14 0M12 19v3M8 22h8"/></>,
    play: <path d="m9 6 10 6-10 6z"/>,
    check: <path d="m5 12 4 4L19 6"/>,
    sparkle: <><path d="m12 3 1.5 5.5L19 10l-5.5 1.5L12 17l-1.5-5.5L5 10l5.5-1.5z"/><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7z"/></>,
    download: <><path d="M12 3v13M7 11l5 5 5-5M4 21h16"/></>,
    chevron: <path d="m8 10 4 4 4-4"/>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function SolfaApp() {
  const [screen, setScreen] = useState<Screen>("dashboard");
  const [title, setTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState("");
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [dashboardProjects, setDashboardProjects] = useState<Project[]>(demoProjects);
  const [apiError, setApiError] = useState("");
  const [recording, setRecording] = useState(false);
  const [tempo, setTempo] = useState("92");
  const [tonic, setTonic] = useState("Do");
  const [analysisProject, setAnalysisProject] = useState<ApiProject | null>(null);

  const stepIndex = Math.max(0, ["new", "audio", "analysis", "validation", "editor"].indexOf(screen));
  useEffect(() => { if (screen === "dashboard") solfaApi.listProjects().then((items) => setDashboardProjects(items.map(toProject))).catch(() => undefined); }, [screen]);
  const startProject = () => { setTitle(""); setSelectedFile(""); setAudioFile(null); setApiError(""); setScreen("new"); };
  const handleFile = (event: ChangeEvent<HTMLInputElement>) => { const file = event.target.files?.[0] ?? null; setAudioFile(file); setSelectedFile(file?.name ?? ""); };
  const createProject = async () => {
    try { const project = await solfaApi.createProject(title); setProjectId(project.id); setApiError(""); setScreen("audio"); }
    catch (error) { setApiError(error instanceof Error ? error.message : "Impossible de créer le projet"); }
  };
  const launchAnalysis = async () => {
    try { if (projectId && audioFile) await solfaApi.uploadAudio(projectId, audioFile); if (projectId) await solfaApi.startAnalysis(projectId); setApiError(""); setScreen("analysis"); }
    catch (error) { setApiError(error instanceof Error ? error.message : "Impossible de lancer l’analyse"); }
  };

  const completeAnalysis = (project: ApiProject) => { setAnalysisProject(project); setTonic(project.tonic ?? "Do"); setTempo(String(project.tempoBpm ?? 92)); setScreen("validation"); };
  const openProject = async (id?: unknown) => {
    const projects = typeof id === "string" ? [] : await solfaApi.listProjects();
    const clickedText = typeof id === "object" && id && "currentTarget" in id ? String((id as { currentTarget?: { textContent?: string } }).currentTarget?.textContent ?? "") : "";
    const selectedId = typeof id === "string" ? id : projects.find((project) => clickedText.includes(project.title))?.id ?? projects[0]?.id;
    if (selectedId) {
      const project = await solfaApi.getProject(selectedId);
      setProjectId(selectedId); setAnalysisProject(project); setTitle(project.title); setTonic(project.tonic ?? "Do"); setTempo(String(project.tempoBpm ?? 92));
    }
    setScreen("editor");
  };
  const confirmValidation = async () => {
    try {
      if (projectId) {
        await solfaApi.updateMusicSettings(projectId, { tonic, keySignature: analysisProject?.keySignature ?? "major", tempoBpm: Number(tempo), timeSignature: analysisProject?.timeSignature ?? "4/4" });
        setAnalysisProject(await solfaApi.getProject(projectId));
      }
      setScreen("editor");
    } catch (error) { setApiError(error instanceof Error ? error.message : "Impossible d’enregistrer les paramètres"); }
  };

  const screenContent = useMemo(() => {
    if (screen === "new") return <NewProject title={title} setTitle={setTitle} onNext={createProject} />;
    if (screen === "audio") return <AudioSource file={selectedFile} recording={recording} setRecording={setRecording} handleFile={handleFile} onNext={launchAnalysis} />;
    if (screen === "analysis") return <AnalysisLive projectId={projectId} onComplete={completeAnalysis} />;
    if (screen === "validation") return <MusicValidation project={analysisProject} tonic={tonic} setTonic={setTonic} tempo={tempo} setTempo={setTempo} onNext={confirmValidation} />;
    if (screen === "editor") return <TranscriptionEditor title={title || "Mélodie sans titre"} tonic={tonic} tempo={tempo} timeSignature={analysisProject?.timeSignature ?? "4/4"} events={analysisProject?.events ?? []} onBack={() => setScreen("validation")} />;
    return <Dashboard projects={dashboardProjects} onNew={startProject} onOpen={openProject} />;
  }, [screen, title, selectedFile, recording, tonic, tempo, dashboardProjects, projectId, analysisProject]);

  return <div className="app-shell">
    <aside className="sidebar">
      <button className="brand" onClick={() => setScreen("dashboard")}><span className="brand-mark">S</span><span>SOLFA<span className="brand-ai"> AI</span></span></button>
      <div className="workspace-label">ESPACE PERSONNEL</div>
      <nav>
        <button className={screen === "dashboard" ? "nav-item active" : "nav-item"} onClick={() => setScreen("dashboard")}><Icon name="grid"/>Tableau de bord</button>
        <button className="nav-item" onClick={() => setScreen("editor")}><Icon name="folder"/>Mes projets<span className="nav-count">3</span></button>
      </nav>
      <div className="sidebar-bottom"><button className="nav-item"><Icon name="settings"/>Paramètres</button><button className="nav-item"><Icon name="help"/>Centre d’aide</button><div className="profile"><div className="avatar">HM</div><div><strong>Heri Nirina</strong><span>Compte personnel</span></div><span className="profile-dots">•••</span></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="breadcrumb">SOLFA AI <span>/</span> {screen === "dashboard" ? "Tableau de bord" : "Nouveau projet"}</div><div className="top-actions"><button className="icon-button"><Icon name="help"/></button><button className="icon-button notification"><Icon name="bell"/><i/></button><div className="mini-avatar">HM</div></div></header>
      {screen !== "dashboard" && <div className="flow-steps"><div className="flow-title">NOUVELLE TRANSCRIPTION</div>{steps.map((step, index) => <div key={step} className={index <= stepIndex ? "flow-step done" : "flow-step"}><span>{index < stepIndex ? <Icon name="check" size={14}/> : index + 1}</span>{step}</div>)}</div>}
      <div className="content">{screenContent}</div>
    </main>
  </div>;
}

function toProject(project: ApiProject): Project { return { id: project.id, title: project.title, date: new Date(project.updatedAt).toLocaleDateString("fr-FR"), status: project.status === "COMPLETED" || project.status === "TRANSCRIBED" ? "Terminé" : "Brouillon", duration: project.sourceDurationMs ? `${Math.round(project.sourceDurationMs / 1000)}s` : "—", key: [project.tonic, project.keySignature].filter(Boolean).join(" ") || "À analyser" }; }

function Dashboard({ projects, onNew, onOpen }: { projects: Project[]; onNew: () => void; onOpen: (id?: unknown) => void }) {
  return <><div className="page-heading"><div><div className="eyebrow">MARDI 18 JUIN 2024</div><h1>Bonjour, Heri</h1><p>Transformons vos mélodies en musique lisible.</p></div><button className="primary-button" onClick={onNew}><Icon name="plus" size={18}/>Nouveau projet</button></div>
    <section className="stats-grid"><div className="stat-card"><span className="stat-icon purple"><Icon name="folder"/></span><div><strong>12</strong><span>Projets créés</span></div><em>+2 ce mois</em></div><div className="stat-card"><span className="stat-icon green"><Icon name="check"/></span><div><strong>8</strong><span>Transcriptions terminées</span></div><em>67% du total</em></div><div className="stat-card"><span className="stat-icon orange"><Icon name="play"/></span><div><strong>24<span className="unit">min</span></strong><span>Temps transcrit</span></div><em>+8 min ce mois</em></div></section>
    <div className="dashboard-grid"><section className="card projects-card"><div className="section-head"><div><h2>Projets récents</h2><p>Retrouvez vos dernières créations</p></div><button className="text-button" onClick={onOpen}>Voir tous <Icon name="arrow" size={15}/></button></div><div className="project-table"><div className="table-head"><span>NOM DU PROJET</span><span>DERNIÈRE MODIFICATION</span><span>STATUT</span><span>DURÉE</span><span/></div>{projects.map((project, i) => <button className="project-row" key={project.title} onClick={onOpen}><span className="project-name"><span className={`note-badge note-${i}`}><Icon name="play" size={14}/></span><span><strong>{project.title}</strong><small>{project.key}</small></span></span><span className="muted">{project.date}</span><span><b className={project.status === "Terminé" ? "status done-status" : "status draft-status"}><i/>{project.status}</b></span><span className="muted">{project.duration}</span><Icon name="chevron" size={16}/></button>)}</div></section><aside className="card quick-card"><div className="quick-orb"><Icon name="sparkle" size={20}/></div><h2>Prêt à capturer<br/>une idée ?</h2><p>Enregistrez une mélodie ou importez un fichier audio pour commencer.</p><button className="secondary-button" onClick={onNew}>Commencer une transcription <Icon name="arrow" size={16}/></button><div className="quick-note"><Icon name="check" size={15}/> Jusqu’à 3 minutes par projet</div><div className="quick-note"><Icon name="check" size={15}/> WAV, MP3 ou M4A</div></aside></div>
    <section className="activity-row"><div><span className="activity-dot purple-dot"/><span><strong>Analyse terminée</strong> pour <b>Amazing Grace</b></span><small>Il y a 4 minutes</small></div><div><span className="activity-dot green-dot"/><span><strong>Projet sauvegardé</strong> — Chant du matin</span><small>Hier à 16:08</small></div><div><span className="activity-dot orange-dot"/><span><strong>Bienvenue sur SOLFA AI</strong></span><small>12 juin 2024</small></div></section>
  </>;
}

function NewProject({ title, setTitle, onNext }: { title: string; setTitle: (v: string) => void; onNext: () => void }) { return <div className="centered-screen"><div className="screen-intro"><span className="step-kicker">ÉTAPE 1 SUR 5</span><h1>Donnez un nom à votre mélodie</h1><p>Un titre vous aidera à retrouver facilement votre transcription.</p></div><div className="form-card"><label htmlFor="title">Titre de la mélodie <span>Requis</span></label><input id="title" value={title} onChange={e => setTitle(e.target.value)} placeholder="Ex. Amazing Grace, Chant du matin..." autoFocus/><div className="input-hint">Vous pourrez le modifier plus tard.</div><div className="form-actions"><button className="ghost-button" onClick={() => {}}>Annuler</button><button className="primary-button" disabled={!title.trim()} onClick={onNext}>Continuer <Icon name="arrow" size={17}/></button></div></div></div>; }

function AudioSource({ file, recording, setRecording, handleFile, onNext }: { file: string; recording: boolean; setRecording: (v: boolean) => void; handleFile: (e: ChangeEvent<HTMLInputElement>) => void; onNext: () => void }) { return <div className="wide-screen"><div className="screen-intro left"><span className="step-kicker">ÉTAPE 2 SUR 5</span><h1>Ajoutez votre mélodie</h1><p>Enregistrez une nouvelle idée ou importez un fichier audio existant.</p></div><div className="source-grid"><div className={`source-card ${recording ? "recording-card" : ""}`}><div className="source-icon mic-icon"><Icon name="mic" size={26}/></div><h2>{recording ? "Enregistrement en cours..." : "Enregistrer avec le micro"}</h2><p>{recording ? "Chantez votre mélodie. Nous vous écoutons." : "Une seule voix mélodique, jusqu’à 3 minutes."}</p>{recording ? <><div className="recording-wave"><i/><i/><i/><i/><i/><i/><i/><i/><i/></div><button className="stop-button" onClick={() => setRecording(false)}>Arrêter l’enregistrement</button></> : <button className="secondary-button" onClick={() => setRecording(true)}>Démarrer l’enregistrement <Icon name="arrow" size={16}/></button>}</div><div className="or-divider"><span>ou</span></div><label className="source-card upload-card"><input type="file" accept=".wav,.mp3,.m4a,audio/wav,audio/mpeg,audio/mp4" onChange={handleFile}/><div className="source-icon upload-icon"><Icon name="upload" size={26}/></div><h2>{file || "Importer un fichier audio"}</h2><p>WAV, MP3 ou M4A · 3 minutes maximum</p><span className="outline-button">Parcourir les fichiers</span></label></div><div className="bottom-actions"><button className="ghost-button">Retour</button><button className="primary-button" disabled={!file && !recording} onClick={onNext}>Lancer l’analyse <Icon name="sparkle" size={17}/></button></div></div>; }

function Analysis({ onNext }: { onNext: () => void }) { return <div className="centered-screen analysis-screen"><div className="analysis-orb"><Icon name="sparkle" size={28}/></div><span className="step-kicker">ÉTAPE 3 SUR 5</span><h1>Analyse de votre mélodie</h1><p>Notre IA écoute chaque détail pour identifier les notes, les rythmes et la tonalité.</p><div className="progress-track"><span/></div><div className="analysis-status"><span><Icon name="check" size={15}/> Audio nettoyé</span><span><Icon name="check" size={15}/> Notes détectées</span><span className="processing"><i/> Paramètres musicaux...</span></div><button className="text-button analysis-link" onClick={onNext}>Voir la proposition <Icon name="arrow" size={15}/></button></div>; }

function Validation({ tonic, setTonic, tempo, setTempo, onNext }: { tonic: string; setTonic: (v: string) => void; tempo: string; setTempo: (v: string) => void; onNext: () => void }) { return <div className="wide-screen"><div className="screen-intro left"><span className="step-kicker">ÉTAPE 4 SUR 5 · VÉRIFICATION</span><h1>Vérifiez les paramètres musicaux</h1><p>L’IA a fait une proposition. Ajustez-la si nécessaire avant de générer votre transcription.</p></div><div className="validation-layout"><div className="card validation-card"><div className="validation-head"><div><h2>Proposition de l’IA</h2><p>Confiance globale <b className="confidence">94%</b></p></div><span className="ai-chip"><Icon name="sparkle" size={15}/> Analyse terminée</span></div><div className="field-grid"><label>Tonique<select value={tonic} onChange={e => setTonic(e.target.value)}><option>Do</option><option>Ré</option><option>Mi</option><option>Fa</option><option>Sol</option><option>La</option></select></label><label>Tonalité<select><option>majeur</option><option>mineur</option></select></label><label>Tempo (BPM)<input value={tempo} onChange={e => setTempo(e.target.value)} type="number"/></label><label>Mesure<select><option>4/4</option><option>3/4</option><option>6/8</option></select></label></div><div className="detected-notes"><span>NOTES DÉTECTÉES</span><div className="solfa-preview">d&nbsp; r&nbsp; m&nbsp; f&nbsp; <b>!</b>&nbsp; s&nbsp; l&nbsp; t&nbsp; d&nbsp; <b>||</b></div><small>24 notes · 6 mesures · 00:46</small></div></div><div className="confidence-panel"><h3>Fiabilité de l’analyse</h3><div className="confidence-line"><span>Notes</span><b>96%</b><div><i style={{width: "96%"}}/></div></div><div className="confidence-line"><span>Tempo</span><b>91%</b><div><i style={{width: "91%"}}/></div></div><div className="confidence-line"><span>Tonalité</span><b>94%</b><div><i style={{width: "94%"}}/></div></div><p><span>i</span> Vous pourrez encore corriger chaque note dans l’éditeur.</p></div></div><div className="bottom-actions"><button className="ghost-button">Retour</button><button className="primary-button" onClick={onNext}>Générer la transcription <Icon name="arrow" size={17}/></button></div></div>; }

function Editor({ title, tonic, tempo, onBack }: { title: string; tonic: string; tempo: string; onBack: () => void }) { return <div className="wide-screen editor-screen"><div className="editor-title"><div><span className="step-kicker">ÉTAPE 5 SUR 5 · ÉDITEUR</span><h1>{title}</h1><p>Corrigez les notes et ajoutez vos paroles si vous le souhaitez.</p></div><div className="editor-actions"><button className="outline-button"><Icon name="play" size={15}/> Écouter</button><button className="primary-button"><Icon name="download" size={16}/> Exporter en PDF</button></div></div><div className="editor-meta"><span><b>Tonique</b> {tonic}</span><span><b>Tonalité</b> majeur</span><span><b>Tempo</b> {tempo} BPM</span><span><b>Mesure</b> 4/4</span><span className="saved"><Icon name="check" size={14}/> Enregistré automatiquement</span></div><div className="editor-layout"><section className="card notation-card"><div className="notation-tools"><div><button className="tool active">Note</button><button className="tool">Silence</button><button className="tool">Prolongation</button></div><div><button className="tool">Annuler</button><button className="tool">Rétablir</button></div></div><div className="measure-label">MESURE 1</div><div className="notation-line"><span className="selected-note">d<small>1/4</small></span><span>r<small>1/4</small></span><span>m<small>1/4</small></span><span>f<small>1/4</small></span><b>!</b><span>s<small>1/4</small></span><span>l<small>1/4</small></span><span>t<small>1/4</small></span><span>d<small>1/4</small></span><b>||</b></div><div className="measure-label second">MESURE 2</div><div className="notation-line"><span>m<small>1/4</small></span><span>f<small>1/4</small></span><span>s<small>1/8</small></span><span>l<small>1/8</small></span><b>!</b><span>t<small>1/4</small></span><span>d<small>1/4</small></span><span>r<small>1/4</small></span><span>m<small>1/4</small></span><b>||</b></div><button className="add-measure">+ Ajouter une mesure</button><div className="lyrics-field"><label>PAROLES <em>Facultatif</em></label><textarea placeholder="Saisissez les paroles ici, une syllabe par note..."></textarea></div></section><aside className="card editor-side"><h3>Lecture synthétique</h3><div className="player"><button className="player-play"><Icon name="play" size={20}/></button><div className="player-bar"><i/><span/></div><span>00:00 / 00:46</span></div><label className="tempo-control">Tempo de lecture <b>100%</b><input type="range" min="50" max="150" defaultValue="100"/></label><hr/><h3>Actions rapides</h3><button className="side-action"><Icon name="download" size={17}/>Exporter en PDF<Icon name="arrow" size={15}/></button><button className="side-action" onClick={onBack}><Icon name="arrow" size={17}/>Revoir les paramètres</button></aside></div></div>; }
