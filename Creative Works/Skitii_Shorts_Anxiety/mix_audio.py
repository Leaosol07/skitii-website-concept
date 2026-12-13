"""Final mix: ElevenLabs VO + ducked ambient bed + softened SFX."""
import wave

import numpy as np

SR = 44100
DUR = 60
N = SR * DUR
ROOT = r"D:\Skiti\Creative Works\Skitii_Shorts_Anxiety"

VO_START = 0.3  # the visual timeline was built around the VO line boundaries + 0.3s


def read_wav(path):
    with wave.open(path, "rb") as w:
        nch = w.getnchannels()
        data = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768.0
    if nch > 1:
        data = data.reshape(-1, nch).mean(axis=1)
    return data


def write_wav(path, stereo):
    pcm = np.clip(stereo, -1, 1)
    pcm = (pcm * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


# ---- bed -------------------------------------------------------------------
bed = read_wav(rf"{ROOT}\audio\ambient.wav")
bed = np.pad(bed, (0, max(0, N - len(bed))))[:N]
bed_st = np.stack([bed, bed], axis=1)

# ---- voiceover -------------------------------------------------------------
clip = read_wav(rf"{ROOT}\audio\vo_elevenlabs.wav")
f = int(0.012 * SR)
clip[:f] *= np.linspace(0, 1, f)
clip[-f:] *= np.linspace(1, 0, f)
vo = np.zeros(N)
i0 = int(VO_START * SR)
n = min(len(clip), N - i0)
vo[i0:i0 + n] += clip[:n]
vo *= 0.92 / max(np.max(np.abs(vo)), 1e-9)

# ---- ducking ---------------------------------------------------------------
env = np.abs(vo)
env = np.convolve(env, np.hanning(2205) / 1102.5, mode="same")
env = np.convolve(env, np.hanning(11025) / 5512.5, mode="same")
env = env / max(env.max(), 1e-9)
duck = 1.0 - 0.62 * env

bed_st *= (0.26 * duck)[:, None]
mix = bed_st + vo[:, None] * 0.95

# ---- sfx -------------------------------------------------------------------
sfx = read_wav(rf"{ROOT}\audio\sfx.wav")
sfx = np.pad(sfx, (0, max(0, N - len(sfx))))[:N]
mix += sfx[:, None] * 0.85

mix = np.tanh(mix * 1.1)
mix *= 0.9 / max(np.max(np.abs(mix)), 1e-9)
write_wav(rf"{ROOT}\audio\final_mix.wav", mix)
print("wrote final_mix.wav", mix.shape, "peak", round(float(np.max(np.abs(mix))), 3))
