"""Generate the 60s voiceover with edge-tts, one clip per script line,
then report durations so the timeline can be balanced."""
import asyncio
import json
import os
import subprocess
import wave

import edge_tts

VOICE = "en-US-AvaNeural"
BASE_RATE = 6  # percent faster than default, brisk but natural for Shorts
OUT = r"D:\Skiti\Creative Works\Skitii_Shorts_Anxiety\audio\vo"
os.makedirs(OUT, exist_ok=True)

LINES = [
    ("L1", "Anxiety affects up to one in four people with cancer. That's from the E S M O Clinical Practice Guideline.", 0.5, 7.7),
    ("L2", "And it can show up long before treatment starts: at diagnosis, before a scan, while waiting for results.", 8.4, 17.0),
    ("L3", "At Ski-tee, we make neuroadaptive music for cancer anxiety. Music that adapts to your body's stress signal, in real time.", 18.4, 26.8),
    ("L4", "Because you can't manage what you can't see.", 28.7, 31.8),
    ("L5", "Ski-tee is an investigational, non-pharmacological device intended to support anxiety management in patients undergoing cancer treatment. It is not a treatment for cancer.", 32.4, 42.6),
    ("L6", "Here's your takeaway: if you're living with cancer and anxiety is part of it, say it out loud at your next appointment.", 46.4, 52.6),
    ("L7", "Ask what support is available.", 52.8, 55.6),
    ("L8", "You deserve care for the whole of you, not just the disease.", 56.0, 59.8),
]


async def synth(text, path, rate):
    tts = edge_tts.Communicate(text, voice=VOICE, rate=f"{rate:+d}%")
    await tts.save(path)


def wav_duration(path):
    with wave.open(path, "rb") as w:
        return w.getnframes() / w.getframerate()


async def main():
    report = []
    for lid, text, start, end in LINES:
        mp3 = os.path.join(OUT, f"{lid}.mp3")
        wav = os.path.join(OUT, f"{lid}.wav")
        await synth(text, mp3, BASE_RATE)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", "44100", "-ac", "1", wav], check=True)
        dur = wav_duration(wav)
        window = end - start
        report.append({"id": lid, "dur": round(dur, 2), "window": round(window, 2), "fits": dur <= window, "start": start, "end": end})
    print(json.dumps(report, indent=1))
    print("total speech:", round(sum(r["dur"] for r in report), 2))


asyncio.run(main())
