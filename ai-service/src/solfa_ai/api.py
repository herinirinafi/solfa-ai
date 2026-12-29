from __future__ import annotations

from pathlib import Path
import tempfile
from typing import Annotated
import wave

from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.responses import HTMLResponse
from pydantic import BaseModel, Field

from .music import transcribe
from .pitch import analyze_wav

MAX_AUDIO_SECONDS = 180
ALLOWED_EXTENSIONS = {".wav"}

app = FastAPI(
    title="SOLFA AI Service",
    version="0.1.0",
    description="Analyse une mélodie monophonique et retourne une transcription Tonic Sol-fa.",
)

DEMO_HTML = """<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>SOLFA AI — Démonstration</title><style>
:root{color-scheme:dark;font-family:Inter,system-ui,sans-serif}body{margin:0;min-height:100vh;background:#111827;color:#f9fafb}main{width:min(900px,calc(100% - 32px));margin:0 auto;padding:56px 0}.eyebrow{color:#a78bfa;font-weight:700;letter-spacing:.12em;text-transform:uppercase}h1{font-size:clamp(2rem,6vw,4rem);margin:12px 0}p{color:#cbd5e1;line-height:1.6}.card{margin-top:32px;padding:28px;border:1px solid #334155;border-radius:20px;background:#1e293b}input,button{font:inherit}input[type=file]{display:block;width:100%;padding:16px 0;color:#cbd5e1}button{border:0;border-radius:12px;padding:13px 20px;background:#8b5cf6;color:#fff;font-weight:700;cursor:pointer}button:disabled{opacity:.6;cursor:wait}pre{overflow:auto;padding:20px;border-radius:12px;background:#0f172a;color:#d8b4fe;white-space:pre-wrap}.error{color:#fca5a5}</style></head>
<body><main><div class="eyebrow">SOLFA AI · Jalon 4</div><h1>Transformer une mélodie en Tonic Sol-fa</h1>
<p>Chargez un fichier WAV vocal de 3 minutes maximum. Le service détecte les notes, propose la tonalité et le rythme, puis génère une transcription Sol-fa.</p>
<section class="card"><form id="analyze-form"><input id="audio" name="file" type="file" accept=".wav,audio/wav" required><button id="submit" type="submit">Analyser la mélodie</button></form><p id="message"></p><pre id="result" hidden></pre></section></main>
<script>const form=document.querySelector('#analyze-form'),button=document.querySelector('#submit'),message=document.querySelector('#message'),result=document.querySelector('#result');form.addEventListener('submit',async event=>{event.preventDefault();button.disabled=true;message.className='';message.textContent='Analyse en cours…';result.hidden=true;try{const response=await fetch('/v1/analyze',{method:'POST',body:new FormData(form)});const payload=await response.json();if(!response.ok)throw new Error(payload.detail||'Échec de l’analyse');result.textContent=JSON.stringify({tonalité:payload.key_signature,tempo:payload.tempo_bpm+' BPM',mesure:payload.time_signature,solfa:payload.solfa_text},null,2);result.hidden=false;message.textContent='Analyse terminée.'}catch(error){message.className='error';message.textContent=error.message}finally{button.disabled=false}});</script></body></html>"""


def run() -> None:
    import uvicorn

    uvicorn.run("solfa_ai.api:app", host="127.0.0.1", port=8001)


class HealthResponse(BaseModel):
    status: str = "ok"
    service: str = "solfa-ai"


class AnalyzeResponse(BaseModel):
    sample_rate: int
    duration_s: float
    frame_hop_s: float
    frames: list[dict]
    notes: list[dict]
    tonic: str
    tonic_midi: int
    key_signature: str
    key_confidence: float = Field(ge=0, le=1)
    tempo_bpm: int = Field(ge=1)
    time_signature: str
    events: list[dict]
    solfa_text: str


@app.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    return HealthResponse()


@app.get("/", response_class=HTMLResponse, include_in_schema=False)
def demo() -> str:
    return DEMO_HTML


def _validate_audio(file: UploadFile, path: Path) -> None:
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Format audio non supporté. Le Jalon 3 accepte WAV PCM.",
        )
    try:
        with wave.open(str(path), "rb") as wav:
            duration_s = wav.getnframes() / wav.getframerate()
    except (wave.Error, EOFError, ValueError) as exc:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Le fichier WAV est vide ou corrompu.") from exc
    if duration_s <= 0:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Le fichier audio est vide.")
    if duration_s > MAX_AUDIO_SECONDS:
        raise HTTPException(status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE, detail="La durée maximale est de 3 minutes.")


@app.post("/v1/analyze", response_model=AnalyzeResponse)
async def analyze(file: Annotated[UploadFile, File(...)]) -> AnalyzeResponse:
    suffix = Path(file.filename or "melody.wav").suffix.lower() or ".wav"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as temporary:
        path = Path(temporary.name)
        while chunk := await file.read(1024 * 1024):
            temporary.write(chunk)
    try:
        _validate_audio(file, path)
        try:
            pitch_result = analyze_wav(path)
            musical = transcribe(pitch_result)
        except (ValueError, wave.Error) as exc:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)) from exc
        payload = {**pitch_result.to_dict(), **musical.to_dict()}
        return AnalyzeResponse.model_validate(payload)
    finally:
        path.unlink(missing_ok=True)
        await file.close()
