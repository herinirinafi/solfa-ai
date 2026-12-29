from __future__ import annotations

from dataclasses import asdict, dataclass
import json
import math
from pathlib import Path
import wave

import numpy as np


@dataclass(frozen=True)
class PitchFrame:
    time_s: float
    frequency_hz: float | None
    midi_note: int | None
    confidence: float


@dataclass(frozen=True)
class NoteEvent:
    start_s: float
    end_s: float
    duration_s: float
    frequency_hz: float
    midi_note: int
    confidence: float


@dataclass(frozen=True)
class AnalysisResult:
    sample_rate: int
    duration_s: float
    frame_hop_s: float
    frames: list[PitchFrame]
    notes: list[NoteEvent]

    def to_dict(self) -> dict:
        return {
            "sample_rate": self.sample_rate,
            "duration_s": round(self.duration_s, 6),
            "frame_hop_s": round(self.frame_hop_s, 6),
            "frames": [asdict(frame) for frame in self.frames],
            "notes": [asdict(note) for note in self.notes],
        }


def _read_wav(path: str | Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as wav:
        channels = wav.getnchannels()
        sample_width = wav.getsampwidth()
        sample_rate = wav.getframerate()
        frame_count = wav.getnframes()
        raw = wav.readframes(frame_count)

    if sample_width == 1:
        values = np.frombuffer(raw, dtype=np.uint8).astype(np.float32)
        values = (values - 128.0) / 128.0
    elif sample_width == 2:
        values = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    elif sample_width == 3:
        packed = np.frombuffer(raw, dtype=np.uint8).reshape(-1, 3)
        integers = packed[:, 0].astype(np.int32) | (packed[:, 1].astype(np.int32) << 8) | (packed[:, 2].astype(np.int32) << 16)
        integers = np.where(integers & 0x800000, integers - 0x1000000, integers)
        values = integers.astype(np.float32) / 8388608.0
    elif sample_width == 4:
        values = np.frombuffer(raw, dtype="<i4").astype(np.float32) / 2147483648.0
    else:
        raise ValueError(f"Unsupported PCM width: {sample_width * 8} bits")

    if channels > 1:
        values = values.reshape(-1, channels).mean(axis=1)
    return values, sample_rate


def _frequency_to_midi(frequency_hz: float) -> int:
    return int(round(69 + 12 * math.log2(frequency_hz / 440.0)))


def _autocorrelation_pitch(frame: np.ndarray, sample_rate: int, min_hz: float, max_hz: float) -> tuple[float | None, float]:
    frame = frame - np.mean(frame)
    rms = float(np.sqrt(np.mean(frame * frame)))
    if rms < 0.008:
        return None, 0.0

    windowed = frame * np.hanning(len(frame))
    spectrum = np.fft.rfft(windowed, n=len(windowed) * 2)
    autocorrelation = np.fft.irfft(np.abs(spectrum) ** 2)[: len(frame)]
    zero_lag = float(autocorrelation[0])
    if zero_lag <= 1e-9:
        return None, 0.0

    min_lag = max(1, int(sample_rate / max_hz))
    max_lag = min(len(autocorrelation) - 1, int(sample_rate / min_hz))
    if min_lag >= max_lag:
        return None, 0.0

    candidate = autocorrelation[min_lag:max_lag + 1]
    lag = min_lag + int(np.argmax(candidate))
    peak = float(autocorrelation[lag] / zero_lag)
    if peak < 0.35:
        return None, max(0.0, min(1.0, peak))

    # Parabolic interpolation makes the result less sensitive to the frame grid.
    if 1 <= lag < len(autocorrelation) - 1:
        left, center, right = autocorrelation[lag - 1], autocorrelation[lag], autocorrelation[lag + 1]
        denominator = 2 * (left - 2 * center + right)
        correction = float((left - right) / denominator) if abs(denominator) > 1e-12 else 0.0
    else:
        correction = 0.0
    frequency = sample_rate / (lag + correction)
    return float(frequency), max(0.0, min(1.0, peak))


def analyze_wav(path: str | Path, *, frame_ms: float = 46.0, hop_ms: float = 23.0, min_hz: float = 65.0, max_hz: float = 1000.0) -> AnalysisResult:
    samples, sample_rate = _read_wav(path)
    frame_size = max(32, int(sample_rate * frame_ms / 1000))
    hop_size = max(1, int(sample_rate * hop_ms / 1000))
    if len(samples) < frame_size:
        samples = np.pad(samples, (0, frame_size - len(samples)))

    frames: list[PitchFrame] = []
    for start in range(0, max(1, len(samples) - frame_size + 1), hop_size):
        chunk = samples[start:start + frame_size]
        frequency, confidence = _autocorrelation_pitch(chunk, sample_rate, min_hz, max_hz)
        midi_note = _frequency_to_midi(frequency) if frequency else None
        frames.append(PitchFrame(start / sample_rate, frequency, midi_note, round(confidence, 4)))

    notes: list[NoteEvent] = []
    active: list[PitchFrame] = []
    for frame in frames + [PitchFrame(frames[-1].time_s + hop_ms / 1000, None, None, 0.0)]:
        if frame.midi_note is not None and (not active or frame.midi_note == active[-1].midi_note):
            active.append(frame)
            continue
        if active:
            start = active[0].time_s
            end = frame.time_s
            frequencies = [item.frequency_hz for item in active if item.frequency_hz is not None]
            notes.append(NoteEvent(start, end, max(0.0, end - start), float(np.median(frequencies)), active[0].midi_note or 0, float(np.mean([item.confidence for item in active]))))
            active = []
        if frame.midi_note is not None:
            active = [frame]

    return AnalysisResult(sample_rate, len(samples) / sample_rate, hop_size / sample_rate, frames, notes)


def analyze_to_json(path: str | Path) -> str:
    return json.dumps(analyze_wav(path).to_dict(), indent=2)
