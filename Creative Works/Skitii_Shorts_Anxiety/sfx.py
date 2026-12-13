"""Synthesised sound design for the Skitii Shorts:
transition whooshes, UI ticks, ECG heartbeat and a closing chime."""
import wave

import numpy as np

SR = 44100
DUR = 60
N = SR * DUR
rng = np.random.default_rng(11)

out = np.zeros(N)


def bandpass(x, center, width):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    mask = np.exp(-0.5 * ((f - center) / width) ** 2)
    return np.fft.irfft(X * mask, n=len(x))


def add(sig, at, gain=1.0):
    i0 = int(at * SR)
    n = min(len(sig), N - i0)
    out[i0:i0 + n] += sig[:n] * gain


def whoosh(at, gain=0.10):
    dur = 1.1
    n = int(dur * SR)
    noise = rng.standard_normal(n)
    u = np.linspace(0, 1, n)
    layers = []
    for center, width, peak, spread in ((420, 220, 0.32, 0.22), (1100, 500, 0.50, 0.18), (2600, 900, 0.66, 0.16)):
        w = np.exp(-0.5 * ((u - peak) / spread) ** 2)
        layers.append(bandpass(noise, center, width) * w)
    sig = sum(layers) * np.sin(np.pi * u) ** 1.5
    sig /= max(np.max(np.abs(sig)), 1e-9)
    add(sig, at - dur / 2, gain)


def tick(at, f=1750, gain=0.05):
    n = int(0.09 * SR)
    tt = np.arange(n) / SR
    env = np.exp(-tt / 0.016)
    sig = np.sin(2 * np.pi * f * tt) * env + 0.4 * np.sin(2 * np.pi * (f * 0.4) * tt) * np.exp(-tt / 0.03)
    add(sig, at, gain)


def heartbeat(at, gain=0.07):
    def thump(dur, f0, f1, amp):
        n = int(dur * SR)
        tt = np.arange(n) / SR
        f = f0 + (f1 - f0) * (tt / dur)
        phase = 2 * np.pi * np.cumsum(f) / SR
        return np.sin(phase) * np.exp(-tt / 0.055) * amp
    add(thump(0.16, 62, 40, 1.0), at, gain)
    add(thump(0.14, 58, 38, 0.75), at + 0.30, gain)


def chime(at, f=1174.66, gain=0.05):
    n = int(2.4 * SR)
    tt = np.arange(n) / SR
    env = np.exp(-tt / 0.6) * (1 - np.exp(-tt / 0.01))
    sig = np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * f * 2.76 * tt) + 0.1 * np.sin(2 * np.pi * f * 5.4 * tt)
    add(sig * env, at, gain)


# scene transitions: intentionally none (unwanted whooshes on an earlier timeline)
# key reveals: intentionally none

# heartbeat under the ECG
for t in (0.9, 1.8, 2.7):
    heartbeat(t)

# soft chime as the end card appears
chime(50.9)

out *= 1.0  # absolute gains only - no renormalisation
pcm = (np.stack([out, out], axis=1) * 32767).astype(np.int16)
with wave.open(r"D:\Skiti\Creative Works\Skitii_Shorts_Anxiety\audio\sfx.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print("wrote sfx.wav, peak", round(float(np.max(np.abs(out))), 3))
