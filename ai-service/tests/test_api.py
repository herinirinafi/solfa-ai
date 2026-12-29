from io import BytesIO
import wave

from fastapi.testclient import TestClient

from solfa_ai.api import app


def wav_bytes(frequency_hz: float = 440, duration_s: float = 0.6) -> bytes:
    import math
    import struct

    sample_rate = 16000
    samples = [int(0.5 * 32767 * math.sin(2 * math.pi * frequency_hz * i / sample_rate)) for i in range(int(sample_rate * duration_s))]
    output = BytesIO()
    with wave.open(output, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(sample_rate)
        wav.writeframes(b"".join(struct.pack("<h", sample) for sample in samples))
    return output.getvalue()


client = TestClient(app)


def test_health() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_demo_page_is_available() -> None:
    response = client.get("/")
    assert response.status_code == 200
    assert "Transformer une mélodie" in response.text
    assert "/v1/analyze" in response.text


def test_analyze_wav_returns_music_payload() -> None:
    response = client.post("/v1/analyze", files={"file": ("melody.wav", wav_bytes(), "audio/wav")})
    assert response.status_code == 200
    body = response.json()
    assert body["sample_rate"] == 16000
    assert body["notes"]
    assert body["tempo_bpm"] > 0
    assert body["solfa_text"]


def test_analyze_rejects_non_wav() -> None:
    response = client.post("/v1/analyze", files={"file": ("melody.mp3", b"not audio", "audio/mpeg")})
    assert response.status_code == 415
