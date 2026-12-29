from solfa_ai.music import _solfa_degree, transcribe
from solfa_ai.pitch import AnalysisResult, NoteEvent


def make_result(*midi_notes: int) -> AnalysisResult:
    notes = [NoteEvent(index * 0.5, (index + 1) * 0.5, 0.5, 440 * 2 ** ((midi - 69) / 12), midi, 0.95) for index, midi in enumerate(midi_notes)]
    return AnalysisResult(16000, len(notes) * 0.5, 0.023, [], notes)


def test_c_major_scale_becomes_solfa_and_four_four_rhythm() -> None:
    result = transcribe(make_result(60, 62, 64, 65, 67, 69, 71, 72))
    assert result.key.tonic == "C"
    assert result.key.mode == "major"
    assert result.tempo_bpm == 120
    assert result.time_signature == "4/4"
    assert [event.solfa for event in result.events] == ["d", "r", "m", "f", "s", "l", "t", "d"]
    assert [event.measure for event in result.events] == [1, 1, 1, 1, 2, 2, 2, 2]
    assert result.solfa_text == "d r m f || s l t d ||"


def test_chromatic_note_gets_accidental() -> None:
    assert [_solfa_degree(note, 60) for note in (60, 61, 62)] == ["d", "d#", "r"]
