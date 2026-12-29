from __future__ import annotations

import argparse
from pathlib import Path
import json

from .music import transcribe
from .pitch import analyze_wav


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract pitch frames and note events from a mono vocal WAV")
    parser.add_argument("audio", type=Path)
    parser.add_argument("--output", type=Path)
    parser.add_argument("--musical", action="store_true", help="Also propose key, tempo, meter and Sol-fa notation")
    args = parser.parse_args()
    pitch_result = analyze_wav(args.audio)
    payload = pitch_result.to_dict()
    if args.musical:
        payload["musical"] = transcribe(pitch_result).to_dict()
    result = json.dumps(payload, indent=2)
    if args.output:
        args.output.write_text(result + "\n", encoding="utf-8")
    else:
        print(result)


if __name__ == "__main__":
    main()
