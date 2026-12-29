from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np

from .pitch import AnalysisResult, NoteEvent

NOTE_NAMES = ("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
SOLFA_BY_INTERVAL = {0: "d", 2: "r", 4: "m", 5: "f", 7: "s", 9: "l", 11: "t"}
MAJOR_PROFILE = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MINOR_PROFILE = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


@dataclass(frozen=True)
class KeyProposal:
    tonic: str
    tonic_midi: int
    mode: str
    confidence: float

    @property
    def label(self) -> str:
        return f"{self.tonic} {self.mode}"


@dataclass(frozen=True)
class SolfaEvent:
    measure: int
    beat: float
    solfa: str
    midi_note: int
    duration_beats: float
    confidence: float


@dataclass(frozen=True)
class MusicalAnalysis:
    key: KeyProposal
    tempo_bpm: int
    time_signature: str
    events: list[SolfaEvent]
    solfa_text: str

    def to_dict(self) -> dict:
        return {"tonic": self.key.tonic, "tonic_midi": self.key.tonic_midi, "key_signature": self.key.label, "key_confidence": round(self.key.confidence, 4), "tempo_bpm": self.tempo_bpm, "time_signature": self.time_signature, "events": [asdict(event) for event in self.events], "solfa_text": self.solfa_text}


def _correlation(profile: np.ndarray, histogram: np.ndarray, tonic: int) -> float:
    rotated = np.roll(profile, tonic)
    if np.std(histogram) == 0 or np.std(rotated) == 0:
        return 0.0
    return float(np.corrcoef(histogram, rotated)[0, 1])


def propose_key(notes: list[NoteEvent]) -> KeyProposal:
    if not notes:
        raise ValueError("Cannot propose a key without detected notes")
    histogram = np.zeros(12, dtype=np.float64)
    for note in notes:
        histogram[note.midi_note % 12] += max(note.duration_s, 0.01) * max(note.confidence, 0.1)
    candidates: list[tuple[float, int, str]] = []
    for tonic in range(12):
        candidates.extend([(_correlation(MAJOR_PROFILE, histogram, tonic), tonic, "major"), (_correlation(MINOR_PROFILE, histogram, tonic), tonic, "minor")])
    candidates.sort(reverse=True)
    best_score, tonic, mode = candidates[0]
    confidence = max(0.0, min(1.0, 0.5 + (best_score - candidates[1][0]) / 2))
    return KeyProposal(NOTE_NAMES[tonic], 60 + tonic, mode, confidence)


def _solfa_degree(midi_note: int, tonic_midi: int) -> str:
    interval = (midi_note - tonic_midi) % 12
    if interval in SOLFA_BY_INTERVAL:
        return SOLFA_BY_INTERVAL[interval]
    lower = max((value for value in SOLFA_BY_INTERVAL if value < interval), default=0)
    upper = min((value for value in SOLFA_BY_INTERVAL if value > interval), default=11)
    return f"{SOLFA_BY_INTERVAL[lower]}#" if interval - lower <= upper - interval else f"{SOLFA_BY_INTERVAL[upper]}b"


def _estimate_tempo(notes: list[NoteEvent]) -> int:
    durations = np.array([note.duration_s for note in notes if note.duration_s > 0.08], dtype=np.float64)
    if not len(durations):
        return 90
    bpm = 60 / float(np.median(durations))
    while bpm < 40:
        bpm *= 2
    while bpm > 200:
        bpm /= 2
    return int(round(bpm))


def _quantize_duration(duration_s: float, tempo_bpm: int) -> float:
    return max(0.25, round(duration_s * tempo_bpm / 60 * 4) / 4)


def transcribe(result: AnalysisResult, *, time_signature: str = "4/4") -> MusicalAnalysis:
    if not result.notes:
        raise ValueError("No pitched notes detected in the audio")
    key = propose_key(result.notes)
    tempo_bpm = _estimate_tempo(result.notes)
    beats_per_measure = int(time_signature.split("/")[0])
    events: list[SolfaEvent] = []
    current_beat = 0.0
    for note in result.notes:
        duration_beats = _quantize_duration(note.duration_s, tempo_bpm)
        events.append(SolfaEvent(int(current_beat // beats_per_measure) + 1, round(current_beat % beats_per_measure + 1, 3), _solfa_degree(note.midi_note, key.tonic_midi), note.midi_note, duration_beats, round(note.confidence, 4)))
        current_beat += duration_beats
    groups: list[str] = []
    previous_measure = events[0].measure
    for event in events:
        if event.measure != previous_measure:
            groups.append("||")
            previous_measure = event.measure
        groups.append(event.solfa)
        if event.duration_beats < 1:
            groups.append(".")
    if groups[-1] != "||":
        groups.append("||")
    return MusicalAnalysis(key, tempo_bpm, time_signature, events, " ".join(groups))
