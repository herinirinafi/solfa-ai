from pathlib import Path
import math
import struct
import wave

from solfa_ai.pitch import analyze_wav


def write_sine_wav(path: Path, frequency: float = 440.0, duration: float = 0.7, sample_rate: int = 16000) -> None:
    samples = [int(0.5 * 32767 * math.sin(2 * math.pi * frequency * i / sample_rate)) for i in range(int(duration * sample_rate))]
    with wave.open(str(path), "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(b"".join(struct.pack("<h", sample) for sample in samples))


def test_a440_is_detected_as_midi_69(tmp_path: Path) -> None:
    audio_path = tmp_path / "a440.wav"
    write_sine_wav(audio_path)
    result = analyze_wav(audio_path)
    voiced = [frame for frame in result.frames if frame.midi_note is not None]
    assert voiced
    assert abs(sum(frame.frequency_hz or 0 for frame in voiced) / len(voiced) - 440) < 3
    assert set(frame.midi_note for frame in voiced) == {69}
    assert result.notes[0].midi_note == 69
