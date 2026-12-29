"use client";

import { useEffect, useState } from "react";
import { ApiProject, solfaApi } from "@/lib/api";

export default function AnalysisLive({ projectId, onComplete }: { projectId: string | null; onComplete: (project: ApiProject) => void }) {
  const [progress, setProgress] = useState(10);
  const [status, setStatus] = useState("Préparation de l’analyse...");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    const poll = async () => {
      try {
        const job = await solfaApi.getAnalysis(projectId);
        if (!active || !job) return;
        setProgress(job.progress);
        if (job.status === "COMPLETED") {
          setStatus("Analyse terminée");
          onComplete(await solfaApi.getProject(projectId));
          return;
        }
        if (job.status === "FAILED") { setError("L’analyse n’a pas pu être terminée."); return; }
        setStatus(job.status === "PROCESSING" ? "Détection des notes et des paramètres musicaux..." : "Job en attente...");
      } catch { if (active) setError("Impossible de suivre le job d’analyse."); }
    };
    void poll();
    const timer = window.setInterval(poll, 1000);
    return () => { active = false; window.clearInterval(timer); };
  }, [projectId]);

  return <div className="centered-screen analysis-screen">
    <div className="analysis-orb"><span className="analysis-mark">AI</span></div>
    <span className="step-kicker">ÉTAPE 3 SUR 5</span>
    <h1>Analyse de votre mélodie</h1>
    <p>Le worker BullMQ transmet votre audio au service IA et enregistre les résultats dans le projet.</p>
    <div className="progress-track"><span style={{ width: `${Math.max(4, progress)}%` }}/></div>
    <div className="analysis-status"><span className="processing"><i/> {status}</span></div>
    {error ? <p className="analysis-error">{error}</p> : <p className="analysis-progress">{progress}% traité</p>}
  </div>;
}
